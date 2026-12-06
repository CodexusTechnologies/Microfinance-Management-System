const router = require('express').Router();
const { db } = require('../db');
const { allow } = require('../middleware/auth');
const { audit, wrap, nextNumber, branchScope, HttpError, today } = require('../lib/helpers');
const { round2 } = require('../lib/loanMath');

router.get('/', (req, res) => {
  const s = branchScope(req, 'c.branch_id');
  res.json(db.prepare(`
    SELECT a.*, c.first_name, c.last_name, c.client_no, b.name AS branch_name
    FROM savings_accounts a JOIN clients c ON c.id = a.client_id JOIN branches b ON b.id = c.branch_id
    WHERE 1=1 ${s.sql} ORDER BY a.id DESC`).all(...s.params));
});

router.get('/:id', wrap((req, res) => {
  const a = db.prepare('SELECT a.*, c.first_name, c.last_name, c.client_no FROM savings_accounts a JOIN clients c ON c.id = a.client_id WHERE a.id = ?').get(req.params.id);
  if (!a) throw new HttpError(404, 'Account not found');
  const txns = db.prepare('SELECT t.*, u.full_name AS user_name FROM savings_transactions t LEFT JOIN users u ON u.id = t.user_id WHERE account_id = ? ORDER BY t.id DESC').all(a.id);
  res.json({ ...a, transactions: txns });
}));

router.post('/', allow('MANAGER', 'OFFICER', 'CASHIER'), wrap((req, res) => {
  const { client_id, type = 'VOLUNTARY', annual_rate = 5 } = req.body;
  if (!db.prepare('SELECT id FROM clients WHERE id = ?').get(client_id)) throw new HttpError(400, 'Client not found');
  const no = nextNumber('savings_accounts', 'account_no', 'SV', 7);
  const info = db.prepare('INSERT INTO savings_accounts (account_no, client_id, type, annual_rate, opened_on) VALUES (?,?,?,?,?)').run(no, client_id, type, annual_rate, today());
  audit(req, 'CREATE', 'savings_account', info.lastInsertRowid, { account_no: no });
  res.status(201).json({ id: info.lastInsertRowid, account_no: no });
}));

const postTxn = db.transaction((acc, type, amount, reference, userId, date) => {
  const delta = type === 'WITHDRAWAL' ? -amount : amount;
  const bal = round2(acc.balance + delta);
  if (bal < 0) throw new HttpError(400, 'Insufficient balance');
  if (type === 'WITHDRAWAL' && acc.type === 'COMPULSORY') {
    const active = db.prepare("SELECT COUNT(*) c FROM loans WHERE client_id = ? AND status = 'ACTIVE'").get(acc.client_id).c;
    if (active > 0) throw new HttpError(400, 'Compulsory savings cannot be withdrawn while the client has an active loan');
  }
  db.prepare('UPDATE savings_accounts SET balance = ? WHERE id = ?').run(bal, acc.id);
  db.prepare('INSERT INTO savings_transactions (account_id, type, amount, balance_after, txn_date, reference, user_id) VALUES (?,?,?,?,?,?,?)').run(acc.id, type, amount, bal, date, reference || null, userId);
  return bal;
});

router.post('/:id/transactions', allow('MANAGER', 'CASHIER', 'OFFICER'), wrap((req, res) => {
  const acc = db.prepare('SELECT * FROM savings_accounts WHERE id = ?').get(req.params.id);
  if (!acc) throw new HttpError(404, 'Account not found');
  const amount = Number(req.body.amount);
  if (!(amount > 0)) throw new HttpError(400, 'Amount must be greater than zero');
  if (!['DEPOSIT', 'WITHDRAWAL'].includes(req.body.type)) throw new HttpError(400, 'Type must be DEPOSIT or WITHDRAWAL');
  const bal = postTxn(acc, req.body.type, amount, req.body.reference, req.user.id, req.body.date || today());
  audit(req, req.body.type, 'savings_account', acc.id, { amount });
  res.json({ balance: bal });
}));

module.exports = router;
