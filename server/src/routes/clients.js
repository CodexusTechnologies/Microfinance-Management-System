const router = require('express').Router();
const { db } = require('../db');
const { allow } = require('../middleware/auth');
const { audit, wrap, nextNumber, branchScope, HttpError, today } = require('../lib/helpers');
const { parseNIC, ageOn } = require('../lib/nic');
const { loanPosition } = require('../lib/loanService');

router.get('/nic/:nic', (req, res) => {
  const r = parseNIC(req.params.nic);
  if (r.valid) {
    r.age = ageOn(r.dob, today());
    const existing = db.prepare('SELECT id, client_no, first_name, last_name FROM clients WHERE nic = ?').get(r.nic);
    r.existingClient = existing || null;
  }
  res.json(r);
});

router.get('/', (req, res) => {
  const s = branchScope(req, 'c.branch_id');
  const q = req.query.q ? `%${req.query.q}%` : null;
  const where = q ? ' AND (c.first_name LIKE ? OR c.last_name LIKE ? OR c.nic LIKE ? OR c.client_no LIKE ? OR c.phone LIKE ?)' : '';
  const params = q ? [q, q, q, q, q] : [];
  if (req.query.center_id) { params.push(req.query.center_id); }
  const rows = db.prepare(`
    SELECT c.*, b.name AS branch_name, ct.name AS center_name, g.name AS group_name,
      (SELECT COUNT(*) FROM loans l WHERE l.client_id = c.id AND l.status = 'ACTIVE') AS active_loans
    FROM clients c JOIN branches b ON b.id = c.branch_id
    LEFT JOIN centers ct ON ct.id = c.center_id LEFT JOIN groups_ g ON g.id = c.group_id
    WHERE 1=1 ${s.sql} ${where} ${req.query.center_id ? ' AND c.center_id = ?' : ''}
    ORDER BY c.id DESC LIMIT 500`).all(...s.params, ...params);
  res.json(rows);
});

router.get('/:id', wrap((req, res) => {
  const c = db.prepare(`
    SELECT c.*, b.name AS branch_name, ct.name AS center_name, g.name AS group_name
    FROM clients c JOIN branches b ON b.id = c.branch_id
    LEFT JOIN centers ct ON ct.id = c.center_id LEFT JOIN groups_ g ON g.id = c.group_id WHERE c.id = ?`).get(req.params.id);
  if (!c) throw new HttpError(404, 'Client not found');
  const loans = db.prepare('SELECT l.*, p.name AS product_name FROM loans l JOIN loan_products p ON p.id = l.product_id WHERE l.client_id = ? ORDER BY l.id DESC').all(c.id)
    .map((l) => ({ ...l, position: l.status === 'ACTIVE' || l.status === 'CLOSED' ? loanPosition(l.id) : null }));
  const savings = db.prepare('SELECT * FROM savings_accounts WHERE client_id = ?').all(c.id);
  const complaints = db.prepare('SELECT * FROM complaints WHERE client_id = ? ORDER BY id DESC').all(c.id);
  const nic = parseNIC(c.nic);
  res.json({ ...c, age: nic.valid ? ageOn(nic.dob, today()) : null, loans, savings, complaints });
}));

function validate(body) {
  const required = ['first_name', 'last_name', 'nic', 'branch_id'];
  for (const k of required) if (!body[k]) throw new HttpError(400, `${k.replace('_', ' ')} is required`);
  const nic = parseNIC(body.nic);
  if (!nic.valid) throw new HttpError(400, nic.error);
  if (body.phone && !/^(\+94|0)?7\d{8}$/.test(String(body.phone).replace(/\s/g, ''))) throw new HttpError(400, 'Mobile number must be a valid Sri Lankan number such as 0771234567');
  const age = ageOn(nic.dob, today());
  if (age < 18) throw new HttpError(400, 'Client must be at least 18 years old');
  return nic;
}

const FIELDS = ['branch_id', 'center_id', 'group_id', 'first_name', 'last_name', 'name_with_initials', 'marital_status', 'phone', 'address', 'district', 'ds_division', 'gn_division',
  'preferred_language', 'occupation', 'business_type', 'monthly_income', 'monthly_expenses', 'household_size', 'dependents', 'samurdhi_beneficiary', 'external_debt_monthly',
  'crib_active_facilities', 'crib_checked_on', 'kyc_status'];

router.post('/', allow('MANAGER', 'OFFICER'), wrap((req, res) => {
  const b = req.body;
  const nic = validate(b);
  if (db.prepare('SELECT id FROM clients WHERE nic = ?').get(nic.nic)) throw new HttpError(409, 'A client with this NIC already exists');
  const clientNo = nextNumber('clients', 'client_no', 'CL', 6);
  const DEFAULTS = { monthly_income: 0, monthly_expenses: 0, external_debt_monthly: 0, crib_active_facilities: 0, samurdhi_beneficiary: 0, preferred_language: 'si', kyc_status: 'PENDING' };
  const row = { client_no: clientNo, nic: nic.nic, dob: nic.dob, gender: nic.gender, created_by: req.user.id };
  for (const f of FIELDS) row[f] = b[f] === '' || b[f] === undefined || b[f] === null ? (DEFAULTS[f] ?? null) : b[f];
  const cols = Object.keys(row);
  const info = db.prepare(`INSERT INTO clients (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...cols.map((c) => row[c]));
  audit(req, 'CREATE', 'client', info.lastInsertRowid, { client_no: clientNo, nic: nic.nic });
  res.status(201).json({ id: info.lastInsertRowid, client_no: clientNo });
}));

router.put('/:id', allow('MANAGER', 'OFFICER'), wrap((req, res) => {
  const b = req.body;
  const cur = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!cur) throw new HttpError(404, 'Client not found');
  const merged = { ...cur, ...b, nic: cur.nic };
  validate(merged);
  db.prepare(`UPDATE clients SET ${FIELDS.map((f) => `${f} = ?`).join(', ')}, status = ? WHERE id = ?`)
    .run(...FIELDS.map((f) => (merged[f] === '' ? null : merged[f])), merged.status, cur.id);
  audit(req, 'UPDATE', 'client', cur.id, b);
  res.json({ ok: true });
}));

module.exports = router;
