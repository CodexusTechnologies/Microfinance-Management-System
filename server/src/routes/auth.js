const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { db } = require('../db');
const { authenticate } = require('../middleware/auth');
const { audit, wrap } = require('../lib/helpers');

const attempts = new Map();

router.post('/login', wrap((req, res) => {
  const { username, password } = req.body || {};
  const key = String(username || '').toLowerCase();
  const a = attempts.get(key) || { n: 0, until: 0 };
  if (a.until > Date.now()) return res.status(429).json({ error: 'Too many failed attempts. Try again in a few minutes.' });

  const user = db.prepare('SELECT u.*, b.name AS branch_name FROM users u LEFT JOIN branches b ON b.id = u.branch_id WHERE lower(username) = ?').get(key);
  if (!user || !user.active || !bcrypt.compareSync(password || '', user.password_hash)) {
    a.n += 1;
    if (a.n >= 5) { a.until = Date.now() + 5 * 60 * 1000; a.n = 0; }
    attempts.set(key, a);
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  attempts.delete(key);
  db.prepare("UPDATE users SET last_login = datetime('now') WHERE id = ?").run(user.id);
  const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiry });
  req.user = user;
  audit(req, 'LOGIN', 'user', user.id);
  const { password_hash, ...safe } = user;
  res.json({ token, user: safe });
}));

router.get('/me', authenticate, (req, res) => {
  const u = db.prepare('SELECT u.id, u.username, u.full_name, u.email, u.role, u.branch_id, u.language, b.name AS branch_name FROM users u LEFT JOIN branches b ON b.id = u.branch_id WHERE u.id = ?').get(req.user.id);
  res.json(u);
});

router.post('/change-password', authenticate, wrap((req, res) => {
  const { current, next } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(current || '', u.password_hash)) return res.status(400).json({ error: 'Current password is incorrect' });
  if (!next || next.length < 8) return res.status(400).json({ error: 'New password must have at least 8 characters' });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(next, 10), u.id);
  audit(req, 'CHANGE_PASSWORD', 'user', u.id);
  res.json({ ok: true });
}));

module.exports = router;
