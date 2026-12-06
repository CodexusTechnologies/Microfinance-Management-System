/**
 * Codexus MMS loan engine.
 * Handles flat and reducing balance schedules, weekly, fortnightly and monthly
 * frequencies, and computes the true Effective Annual Rate (EAR) from the
 * actual cash flows, including upfront fees. The EAR is what regulators in
 * Sri Lanka use when they set a maximum rate "inclusive of all other charges".
 */

const PERIODS_PER_YEAR = { WEEKLY: 52, BIWEEKLY: 26, MONTHLY: 12 };

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fmtDate(d) {
  return d.toISOString().slice(0, 10);
}

function addDays(s, n) {
  const d = parseDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fmtDate(d);
}

function addMonths(s, n) {
  const d = parseDate(s);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return fmtDate(d);
}

function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}

function nextDueDate(start, frequency, k) {
  if (frequency === 'WEEKLY') return addDays(start, 7 * k);
  if (frequency === 'BIWEEKLY') return addDays(start, 14 * k);
  return addMonths(start, k);
}

/**
 * Build a repayment schedule.
 * @param {object} p amount, term (number of installments), annualRate (percent),
 *                   method FLAT or REDUCING, frequency, startDate (disbursement date)
 */
function buildSchedule({ amount, term, annualRate, method, frequency, startDate }) {
  const ppy = PERIODS_PER_YEAR[frequency];
  if (!ppy) throw new Error('Unsupported frequency ' + frequency);
  if (!(amount > 0) || !(term > 0)) throw new Error('Amount and term must be positive');
  const r = annualRate / 100 / ppy;
  const rows = [];
  let balance = amount;

  if (method === 'FLAT') {
    const totalInterest = round2(amount * r * term);
    const pBase = round2(amount / term);
    const iBase = round2(totalInterest / term);
    let pAcc = 0;
    let iAcc = 0;
    for (let k = 1; k <= term; k++) {
      const last = k === term;
      const principal = last ? round2(amount - pAcc) : pBase;
      const interest = last ? round2(totalInterest - iAcc) : iBase;
      pAcc = round2(pAcc + principal);
      iAcc = round2(iAcc + interest);
      balance = round2(balance - principal);
      rows.push({ seq: k, due_date: nextDueDate(startDate, frequency, k), principal, interest, total: round2(principal + interest), balance });
    }
  } else if (method === 'REDUCING') {
    const emi = r === 0 ? amount / term : (amount * r) / (1 - Math.pow(1 + r, -term));
    const emiR = round2(emi);
    for (let k = 1; k <= term; k++) {
      const interest = round2(balance * r);
      let principal = round2(emiR - interest);
      if (k === term) principal = round2(balance);
      balance = round2(balance - principal);
      rows.push({ seq: k, due_date: nextDueDate(startDate, frequency, k), principal, interest, total: round2(principal + interest), balance });
    }
  } else {
    throw new Error('Unsupported interest method ' + method);
  }

  const totalInterest = round2(rows.reduce((s, x) => s + x.interest, 0));
  return {
    rows,
    installment: rows[0].total,
    totalInterest,
    totalPayable: round2(amount + totalInterest),
  };
}

/** Internal rate of return per period using Newton with bisection fallback. */
function periodicIRR(netDisbursed, payments) {
  const npv = (rate) => payments.reduce((s, p, i) => s + p / Math.pow(1 + rate, i + 1), 0) - netDisbursed;
  let lo = 0;
  let hi = 1;
  while (npv(hi) > 0 && hi < 100) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npv(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * True cost of credit. Returns the nominal APR and the Effective Annual Rate
 * (compounded) computed from what the borrower actually receives in hand
 * versus what they pay back.
 */
function costOfCredit({ amount, term, annualRate, method, frequency, processingFeePct = 0, insuranceFeePct = 0 }) {
  const sched = buildSchedule({ amount, term, annualRate, method, frequency, startDate: '2026-01-01' });
  const fees = round2(amount * (processingFeePct + insuranceFeePct) / 100);
  const net = amount - fees;
  const ppy = PERIODS_PER_YEAR[frequency];
  const irr = periodicIRR(net, sched.rows.map((x) => x.total));
  const apr = irr * ppy * 100;
  const ear = (Math.pow(1 + irr, ppy) - 1) * 100;
  return {
    installment: sched.installment,
    totalInterest: sched.totalInterest,
    fees,
    netDisbursed: round2(net),
    totalCost: round2(sched.totalInterest + fees),
    nominalApr: round2(apr),
    effectiveAnnualRate: round2(ear),
  };
}

/** Convert an installment into a monthly equivalent for affordability checks. */
function monthlyEquivalent(installment, frequency) {
  return round2((installment * PERIODS_PER_YEAR[frequency]) / 12);
}

/**
 * Over indebtedness and affordability appraisal, aligned with responsible
 * lending principles (Client Protection Principles, MCRA conduct rules).
 */
function appraise({ client, installment, frequency, activeLoansInternal, limits }) {
  const income = Number(client.monthly_income) || 0;
  const expenses = Number(client.monthly_expenses) || 0;
  const external = Number(client.external_debt_monthly) || 0;
  const newMonthly = monthlyEquivalent(installment, frequency);
  const dsr = income > 0 ? ((external + newMonthly) / income) * 100 : 100;
  const disposable = income - expenses - external - newMonthly;
  const lenders = (Number(client.crib_active_facilities) || 0) + activeLoansInternal;

  const flags = [];
  if (dsr > limits.maxDsr) flags.push(`Debt service ratio ${dsr.toFixed(1)}% exceeds policy limit of ${limits.maxDsr}%`);
  if (disposable < 0) flags.push('Household has negative disposable income after this installment');
  if (lenders >= limits.maxLenders) flags.push(`Client already has ${lenders} active credit facilities (limit ${limits.maxLenders})`);
  if (activeLoansInternal >= limits.maxActiveInternal) flags.push(`Client already has ${activeLoansInternal} active loan(s) with this institution (limit ${limits.maxActiveInternal})`);
  if (!client.crib_checked_on) flags.push('CRIB report not yet obtained');
  if (client.kyc_status !== 'VERIFIED') flags.push('KYC not verified');

  let score = 100;
  score -= Math.max(0, dsr - 20) * 1.2;
  score -= Math.max(0, lenders - 1) * 8;
  if (disposable < 0) score -= 25;
  if (!client.crib_checked_on) score -= 10;
  if (client.kyc_status !== 'VERIFIED') score -= 10;
  score = Math.max(0, Math.min(100, Math.round(score)));

  const grade = score >= 75 ? 'A' : score >= 60 ? 'B' : score >= 45 ? 'C' : 'D';
  const recommendation = flags.some((f) => /exceeds|negative|limit/.test(f)) ? 'DECLINE OR REDUCE' : score >= 60 ? 'APPROVE' : 'REVIEW';

  return {
    monthlyIncome: income,
    monthlyExpenses: expenses,
    externalDebtMonthly: external,
    newInstallmentMonthly: newMonthly,
    debtServiceRatio: round2(dsr),
    disposableIncome: round2(disposable),
    totalActiveFacilities: lenders,
    score,
    grade,
    recommendation,
    flags,
  };
}

/** Portfolio at risk bucket for a given number of days past due. */
function parBucket(dpd) {
  if (dpd <= 0) return 'CURRENT';
  if (dpd <= 30) return '1_30';
  if (dpd <= 60) return '31_60';
  if (dpd <= 90) return '61_90';
  if (dpd <= 180) return '91_180';
  return '180_PLUS';
}

module.exports = {
  PERIODS_PER_YEAR,
  round2,
  addDays,
  addMonths,
  daysBetween,
  buildSchedule,
  costOfCredit,
  monthlyEquivalent,
  appraise,
  parBucket,
};
