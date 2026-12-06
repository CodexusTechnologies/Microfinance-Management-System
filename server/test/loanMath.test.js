const test = require('node:test');
const assert = require('node:assert');
const { buildSchedule, costOfCredit, appraise, parBucket, addMonths } = require('../src/lib/loanMath');

test('flat schedule sums exactly to principal plus interest', () => {
  const s = buildSchedule({ amount: 100000, term: 52, annualRate: 15, method: 'FLAT', frequency: 'WEEKLY', startDate: '2026-01-05' });
  const p = s.rows.reduce((a, r) => a + r.principal, 0);
  assert.strictEqual(Math.round(p * 100) / 100, 100000);
  assert.strictEqual(s.totalInterest, 15000);
  assert.strictEqual(s.rows[0].due_date, '2026-01-12');
  assert.strictEqual(s.rows[51].balance, 0);
});

test('reducing balance EMI matches the standard annuity formula', () => {
  const s = buildSchedule({ amount: 120000, term: 12, annualRate: 24, method: 'REDUCING', frequency: 'MONTHLY', startDate: '2026-01-31' });
  assert.strictEqual(s.installment, 11347.15);
  assert.strictEqual(s.rows[0].due_date, '2026-02-28');
  assert.strictEqual(s.rows[11].balance, 0);
});

test('effective annual rate of a reducing loan without fees equals compounded nominal rate', () => {
  const c = costOfCredit({ amount: 100000, term: 12, annualRate: 24, method: 'REDUCING', frequency: 'MONTHLY' });
  assert.ok(Math.abs(c.nominalApr - 24) < 0.05);
  assert.ok(Math.abs(c.effectiveAnnualRate - 26.82) < 0.05);
});

test('flat rates are exposed as much higher effective rates', () => {
  const c = costOfCredit({ amount: 100000, term: 52, annualRate: 20, method: 'FLAT', frequency: 'WEEKLY', processingFeePct: 2 });
  assert.ok(c.effectiveAnnualRate > 35, 'a 20% flat weekly loan breaches a 35% cap');
});

test('appraisal flags over indebtedness', () => {
  const a = appraise({
    client: { monthly_income: 50000, monthly_expenses: 30000, external_debt_monthly: 15000, crib_active_facilities: 3, crib_checked_on: '2026-01-01', kyc_status: 'VERIFIED' },
    installment: 3000, frequency: 'WEEKLY', activeLoansInternal: 0, limits: { maxDsr: 40, maxLenders: 3, maxActiveInternal: 1 },
  });
  assert.strictEqual(a.recommendation, 'DECLINE OR REDUCE');
  assert.ok(a.flags.length >= 2);
});

test('PAR buckets and month end date handling', () => {
  assert.strictEqual(parBucket(0), 'CURRENT');
  assert.strictEqual(parBucket(31), '31_60');
  assert.strictEqual(parBucket(200), '180_PLUS');
  assert.strictEqual(addMonths('2026-01-31', 1), '2026-02-28');
});
