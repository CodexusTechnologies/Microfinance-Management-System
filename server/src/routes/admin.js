const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { db, getSettings } = require('../db');
const { allow } = require('../middleware/auth');
const { audit, wrap, nextNumber, branchScope, HttpError } = require('../lib/helpers');

/* Branches */
router.get('/branches', (req, res) => {
  res.json(db.prepare(`
    SELECT b.*,
      (SELECT COUNT(*) FROM clients c WHERE c.branch_id = b.id) AS clients,
      (SELECT COUNT(*) FROM centers c WHERE c.branch_id = b.id) AS centers,
      (SELECT COUNT(*) FROM loans l WHERE l.branch_id = b.id AND l.status = 'ACTIVE') AS active_loans,
      (SELECT COUNT(*) FROM users u WHERE u.branch_id = b.id) AS staff
    FROM branches b ORDER BY b.code`).all());
});

router.post('/branches', allow(), wrap((req, res) => {
  const b = req.body;
  if (!b.name || !b.district || !b.province) throw new HttpError(400, 'Name, district and province are required');
  const code = b.code || nextNumber('branches', 'code', 'BR', 3);
  const info = db.prepare('INSERT INTO branches (code, name, district, province, address, phone, opened_on) VALUES (?,?,?,?,?,?,?)')
    .run(code, b.name, b.district, b.province, b.address || null, b.phone || null, b.opened_on || null);
  audit(req, 'CREATE', 'branch', info.lastInsertRowid, b);
  res.status(201).json({ id: info.lastInsertRowid, code });
}));

router.put('/branches/:id', allow(), wrap((req, res) => {
  const b = req.body;
  db.prepare('UPDATE branches SET name=?, district=?, province=?, address=?, phone=?, active=? WHERE id=?')
    .run(b.name, b.district, b.province, b.address || null, b.phone || null, b.active ? 1 : 0, req.params.id);
  audit(req, 'UPDATE', 'branch', Number(req.params.id), b);
  res.json({ ok: true });
}));

/* Centers and groups */
router.get('/centers', (req, res) => {
  const s = branchScope(req, 'c.branch_id');
  res.json(db.prepare(`
    SELECT c.*, b.name AS branch_name, u.full_name AS officer_name,
      (SELECT COUNT(*) FROM clients x WHERE x.center_id = c.id) AS members,
      (SELECT COUNT(*) FROM groups_ g WHERE g.center_id = c.id) AS groups_count
    FROM centers c JOIN branches b ON b.id = c.branch_id LEFT JOIN users u ON u.id = c.officer_id
    WHERE 1=1 ${s.sql} ORDER BY c.code`).all(...s.params));
});

router.post('/centers', allow('MANAGER'), wrap((req, res) => {
  const c = req.body;
  if (!c.name || !c.branch_id) throw new HttpError(400, 'Name and branch are required');
  const code = nextNumber('centers', 'code', 'CT', 4);
  const info = db.prepare('INSERT INTO centers (branch_id, code, name, village, gn_division, meeting_day, meeting_time, officer_id) VALUES (?,?,?,?,?,?,?,?)')
    .run(c.branch_id, code, c.name, c.village || null, c.gn_division || null, c.meeting_day || null, c.meeting_time || null, c.officer_id || null);
  audit(req, 'CREATE', 'center', info.lastInsertRowid, c);
  res.status(201).json({ id: info.lastInsertRowid, code });
}));

router.get('/groups', (req, res) => {
  const where = req.query.center_id ? 'WHERE g.center_id = ?' : '';
  const params = req.query.center_id ? [req.query.center_id] : [];
  res.json(db.prepare(`
    SELECT g.*, c.name AS center_name, (SELECT COUNT(*) FROM clients x WHERE x.group_id = g.id) AS members
    FROM groups_ g JOIN centers c ON c.id = g.center_id ${where} ORDER BY g.id`).all(...params));
});

router.post('/groups', allow('MANAGER', 'OFFICER'), wrap((req, res) => {
  const g = req.body;
  if (!g.name || !g.center_id) throw new HttpError(400, 'Name and center are required');
  const info = db.prepare('INSERT INTO groups_ (center_id, name, formed_on) VALUES (?,?,?)').run(g.center_id, g.name, g.formed_on || null);
  audit(req, 'CREATE', 'group', info.lastInsertRowid, g);
  res.status(201).json({ id: info.lastInsertRowid });
}));

/* Users */
router.get('/users', allow('MANAGER', 'AUDITOR'), (req, res) => {
  res.json(db.prepare('SELECT u.id, u.username, u.full_name, u.email, u.phone, u.role, u.branch_id, u.active, u.last_login, b.name AS branch_name FROM users u LEFT JOIN branches b ON b.id = u.branch_id ORDER BY u.role, u.full_name').all());
});

router.post('/users', allow(), wrap((req, res) => {
  const u = req.body;
  if (!u.username || !u.full_name || !u.role || !u.password) throw new HttpError(400, 'Username, name, role and password are required');
  if (u.password.length < 8) throw new HttpError(400, 'Password must have at least 8 characters');
  const info = db.prepare('INSERT INTO users (username, full_name, email, phone, role, branch_id, password_hash) VALUES (?,?,?,?,?,?,?)')
    .run(u.username, u.full_name, u.email || null, u.phone || null, u.role, u.branch_id || null, bcrypt.hashSync(u.password, 10));
  audit(req, 'CREATE', 'user', info.lastInsertRowid, { username: u.username, role: u.role });
  res.status(201).json({ id: info.lastInsertRowid });
}));

router.put('/users/:id', allow(), wrap((req, res) => {
  const u = req.body;
  db.prepare('UPDATE users SET full_name=?, email=?, phone=?, role=?, branch_id=?, active=? WHERE id=?')
    .run(u.full_name, u.email || null, u.phone || null, u.role, u.branch_id || null, u.active ? 1 : 0, req.params.id);
  if (u.password) db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(u.password, 10), req.params.id);
  audit(req, 'UPDATE', 'user', Number(req.params.id), { role: u.role, active: u.active });
  res.json({ ok: true });
}));

/* Settings */
router.get('/settings', (req, res) => res.json(getSettings()));

router.put('/settings', allow(), wrap((req, res) => {
  const up = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  db.transaction(() => { for (const [k, v] of Object.entries(req.body || {})) up.run(k, String(v)); })();
  audit(req, 'UPDATE', 'settings', null, req.body);
  res.json(getSettings());
}));

/* Audit trail */
router.get('/audit', allow('AUDITOR', 'MANAGER'), (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 200, 1000);
  res.json(db.prepare('SELECT a.*, u.full_name AS user_name, u.role FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT ?').all(limit));
});

/* SMS outbox */
router.get('/notifications', (req, res) => {
  res.json(db.prepare('SELECT n.*, c.first_name, c.last_name, c.phone FROM notifications n LEFT JOIN clients c ON c.id = n.client_id ORDER BY n.id DESC LIMIT 200').all());
});

module.exports = router;
