const router = require('express').Router();
const { db } = require('../db');
const { allow } = require('../middleware/auth');
const { audit, wrap, HttpError } = require('../lib/helpers');
const { quote } = require('../lib/loanService');
const { buildSchedule, costOfCredit } = require('../lib/loanMath');

function withCompliance(p) {
  const mid = Math.round((p.min_amount + p.max_amount) / 2);
  const q = quote({ product: p, amount: mid, term: p.max_term });
  return { ...p, sample_amount: mid, sample_term: p.max_term, effective_annual_rate: q.effectiveAnnualRate, nominal_apr: q.nominalApr, rate_cap: q.rateCap, compliant: q.compliant };
}

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM loan_products ORDER BY active DESC, code').all().map(withCompliance));
});

const COLS = ['code', 'name', 'description', 'methodology', 'interest_method', 'annual_rate', 'frequency', 'min_amount', 'max_amount', 'min_term', 'max_term',
  'processing_fee_pct', 'insurance_fee_pct', 'late_fee', 'grace_days', 'compulsory_savings', 'requires_guarantor', 'active'];

function check(p) {
  for (const k of ['code', 'name', 'interest_method', 'annual_rate', 'frequency', 'min_amount', 'max_amount', 'min_term', 'max_term']) {
    if (p[k] === undefined || p[k] === '') throw new HttpError(400, `${k.replace(/_/g, ' ')} is required`);
  }
  const full = { processing_fee_pct: 0, insurance_fee_pct: 0, late_fee: 0, grace_days: 3, compulsory_savings: 0, requires_guarantor: 0, active: 1, methodology: 'GROUP', description: null, ...p };
  const q = quote({ product: full, amount: Number(full.max_amount), term: Number(full.max_term) });
  const q2 = quote({ product: full, amount: Number(full.min_amount), term: Number(full.min_term) });
  if (!q.compliant || !q2.compliant) throw new HttpError(400, `Product blocked: effective annual rate reaches ${Math.max(q.effectiveAnnualRate, q2.effectiveAnnualRate)}% which exceeds the regulatory cap of ${q.rateCap}%`);
  return full;
}

router.post('/', allow(), wrap((req, res) => {
  const p = check(req.body);
  const info = db.prepare(`INSERT INTO loan_products (${COLS.join(',')}) VALUES (${COLS.map(() => '?').join(',')})`).run(...COLS.map((c) => p[c]));
  audit(req, 'CREATE', 'loan_product', info.lastInsertRowid, p);
  res.status(201).json({ id: info.lastInsertRowid });
}));

router.put('/:id', allow(), wrap((req, res) => {
  const p = check(req.body);
  db.prepare(`UPDATE loan_products SET ${COLS.map((c) => `${c}=?`).join(',')} WHERE id=?`).run(...COLS.map((c) => p[c]), req.params.id);
  audit(req, 'UPDATE', 'loan_product', Number(req.params.id), p);
  res.json({ ok: true });
}));

/** Public loan calculator: schedule plus full cost of credit disclosure. */
router.post('/calculate', wrap((req, res) => {
  const { amount, term, annualRate, method, frequency, processingFeePct = 0, insuranceFeePct = 0, startDate } = req.body;
  const args = { amount: Number(amount), term: Number(term), annualRate: Number(annualRate), method, frequency };
  const sched = buildSchedule({ ...args, startDate: startDate || new Date().toISOString().slice(0, 10) });
  const cost = costOfCredit({ ...args, processingFeePct: Number(processingFeePct), insuranceFeePct: Number(insuranceFeePct) });
  const cap = Number(db.prepare("SELECT value FROM settings WHERE key='max_effective_rate'").get().value);
  res.json({ schedule: sched.rows, ...cost, rateCap: cap, compliant: cost.effectiveAnnualRate <= cap });
}));

module.exports = router;
