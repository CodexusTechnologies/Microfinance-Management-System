const router = require('express').Router();
const { db } = require('../db');
const { allow } = require('../middleware/auth');
const { audit, wrap, branchScope, HttpError, today } = require('../lib/helpers');
const svc = require('../lib/loanService');
const { appraise } = require('../lib/loanMath');

function getLoan(id) {
  const l = db.prepare('SELECT * FROM loans WHERE id = ?').get(id);
  if (!l) throw new HttpError(404, 'Loan not found');
  return l;
}

router.get('/', (req, res) => {
  const s = branchScope(req, 'l.branch_id');
  const params = [...s.params];
  let extra = '';
  if (req.query.status) { extra += ' AND l.status = ?'; params.push(req.query.status); }
  if (req.query.q) { extra += ' AND (l.loan_no LIKE ? OR c.first_name LIKE ? OR c.last_name LIKE ? OR c.nic LIKE ?)'; const q = `%${req.query.q}%`; params.push(q, q, q, q); }
  const rows = db.prepare(`
    SELECT l.*, c.first_name, c.last_name, c.nic, c.client_no, p.name AS product_name, b.name AS branch_name, u.full_name AS officer_name
    FROM loans l JOIN clients c ON c.id = l.client_id JOIN loan_products p ON p.id = l.product_id
    JOIN branches b ON b.id = l.branch_id LEFT JOIN users u ON u.id = l.officer_id
    WHERE 1=1 ${s.sql} ${extra} ORDER BY l.id DESC LIMIT 500`).all(...params);
  res.json(rows.map((l) => (l.status === 'ACTIVE' ? { ...l, position: svc.loanPosition(l.id) } : l)));
});

router.get('/:id', wrap((req, res) => {
  const l = db.prepare(`
    SELECT l.*, c.first_name, c.last_name, c.nic, c.client_no, c.phone, c.preferred_language, p.name AS product_name, p.code AS product_code,
      b.name AS branch_name, u.full_name AS officer_name, a.full_name AS approver_name, d.full_name AS disburser_name
    FROM loans l JOIN clients c ON c.id = l.client_id JOIN loan_products p ON p.id = l.product_id JOIN branches b ON b.id = l.branch_id
    LEFT JOIN users u ON u.id = l.officer_id LEFT JOIN users a ON a.id = l.approved_by LEFT JOIN users d ON d.id = l.disbursed_by
    WHERE l.id = ?`).get(req.params.id);
  if (!l) throw new HttpError(404, 'Loan not found');
  const installments = db.prepare('SELECT * FROM installments WHERE loan_id = ? ORDER BY seq').all(l.id);
  const repayments = db.prepare('SELECT r.*, u.full_name AS collector FROM repayments r LEFT JOIN users u ON u.id = r.collected_by WHERE loan_id = ? ORDER BY r.id DESC').all(l.id);
  const position = installments.length ? svc.loanPosition(l.id) : null;
  res.json({ ...l, appraisal: l.appraisal_json ? JSON.parse(l.appraisal_json) : null, installments, repayments, position });
}));

/** Live appraisal preview while the officer fills in the application form. */
router.post('/preview', wrap((req, res) => {
  const { client_id, product_id, amount, term } = req.body;
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(client_id);
  const product = db.prepare('SELECT * FROM loan_products WHERE id = ?').get(product_id);
  if (!client || !product) throw new HttpError(400, 'Select a client and a product');
  const q = svc.quote({ product, amount: Number(amount), term: Number(term) });
  const ap = appraise({ client, installment: q.installment, frequency: product.frequency, activeLoansInternal: svc.activeInternalLoans(client.id), limits: svc.limits() });
  res.json({ quote: q, appraisal: ap });
}));

router.post('/', allow('MANAGER', 'OFFICER'), wrap((req, res) => {
  const b = req.body;
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(b.client_id);
  const product = db.prepare('SELECT * FROM loan_products WHERE id = ? AND active = 1').get(b.product_id);
  if (!client) throw new HttpError(400, 'Client not found');
  if (!product) throw new HttpError(400, 'Loan product not found or inactive');
  const out = svc.createApplication({ client, product, amount: Number(b.amount), term: Number(b.term), purpose: b.purpose, guarantor_name: b.guarantor_name, guarantor_nic: b.guarantor_nic, user: req.user });
  audit(req, 'CREATE', 'loan', out.id, { loan_no: out.loan_no, amount: b.amount });
  res.status(201).json(out);
}));

router.post('/:id/decision', allow('MANAGER'), wrap((req, res) => {
  const loan = getLoan(req.params.id);
  svc.approve(loan, req.user, req.body.decision, req.body.reason);
  audit(req, req.body.decision === 'APPROVE' ? 'APPROVE' : 'REJECT', 'loan', loan.id, req.body);
  res.json({ ok: true });
}));

router.post('/:id/disburse', allow('MANAGER', 'CASHIER'), wrap((req, res) => {
  const loan = getLoan(req.params.id);
  svc.disburse(loan, req.user, req.body.date);
  audit(req, 'DISBURSE', 'loan', loan.id, { amount: loan.amount });
  res.json({ ok: true });
}));

router.post('/:id/repay', allow('MANAGER', 'CASHIER', 'OFFICER'), wrap((req, res) => {
  const loan = getLoan(req.params.id);
  const out = svc.repay(loan, Number(req.body.amount), { channel: req.body.channel, reference: req.body.reference, date: req.body.date || today(), userId: req.user.id });
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(loan.client_id);
  svc.queueSms(client, 'RECEIPT', { amount: Number(req.body.amount).toFixed(2), loan_no: loan.loan_no, receipt: out.receipt_no });
  audit(req, 'REPAYMENT', 'loan', loan.id, { amount: req.body.amount, receipt: out.receipt_no });
  res.json(out);
}));

router.post('/:id/write-off', allow(), wrap((req, res) => {
  const loan = getLoan(req.params.id);
  if (loan.status !== 'ACTIVE') throw new HttpError(400, 'Only active loans can be written off');
  db.prepare("UPDATE loans SET status='WRITTEN_OFF', closed_on=? WHERE id=?").run(today(), loan.id);
  audit(req, 'WRITE_OFF', 'loan', loan.id, { reason: req.body.reason });
  res.json({ ok: true });
}));

/** Center meeting collection sheet: everything due at a center on a date. */
router.get('/collections/sheet', wrap((req, res) => {
  const { center_id } = req.query;
  const date = req.query.date || today();
  if (!center_id) throw new HttpError(400, 'Select a center');
  const loans = db.prepare(`
    SELECT l.id, l.loan_no, l.installment_amount, c.first_name, c.last_name, c.client_no, g.name AS group_name
    FROM loans l JOIN clients c ON c.id = l.client_id LEFT JOIN groups_ g ON g.id = c.group_id
    WHERE l.status = 'ACTIVE' AND c.center_id = ? ORDER BY g.name, c.first_name`).all(center_id);
  const rows = loans.map((l) => {
    const due = db.prepare(`SELECT COALESCE(SUM(principal_due + interest_due + penalty_due - principal_paid - interest_paid - penalty_paid), 0) AS v
      FROM installments WHERE loan_id = ? AND status != 'PAID' AND due_date <= ?`).get(l.id, date).v;
    const pos = svc.loanPosition(l.id, date);
    return { ...l, due_today: Math.round(due * 100) / 100, arrears: pos.arrears, days_past_due: pos.daysPastDue, outstanding: pos.totalOutstanding };
  });
  const center = db.prepare('SELECT c.*, u.full_name AS officer_name, b.name AS branch_name FROM centers c JOIN branches b ON b.id=c.branch_id LEFT JOIN users u ON u.id = c.officer_id WHERE c.id = ?').get(center_id);
  res.json({ center, date, rows, total_due: Math.round(rows.reduce((s, r) => s + r.due_today, 0) * 100) / 100 });
}));

router.post('/collections/post', allow('MANAGER', 'CASHIER', 'OFFICER'), wrap((req, res) => {
  const { entries = [], date } = req.body;
  const d = date || today();
  const results = [];
  for (const e of entries) {
    if (!(Number(e.amount) > 0)) continue;
    const loan = getLoan(e.loan_id);
    const out = svc.repay(loan, Number(e.amount), { channel: 'CENTER', reference: e.reference || 'Center meeting', date: d, userId: req.user.id });
    results.push({ loan_id: loan.id, loan_no: loan.loan_no, ...out });
  }
  audit(req, 'COLLECTION_SHEET', 'center', Number(req.body.center_id) || null, { count: results.length, date: d });
  res.json({ posted: results.length, results });
}));

router.post('/eod/run', allow(), wrap((req, res) => {
  const out = svc.runEndOfDay(req.body.date || today());
  audit(req, 'END_OF_DAY', 'system', null, out);
  res.json(out);
}));

module.exports = router;
