const { db, getSetting } = require('../db');
const { buildSchedule, costOfCredit, appraise, round2, daysBetween, parBucket } = require('./loanMath');
const { nextNumber, HttpError, today } = require('./helpers');

function limits() {
  return {
    maxDsr: Number(getSetting('max_debt_service_ratio')),
    maxLenders: Number(getSetting('max_concurrent_lenders')),
    maxActiveInternal: Number(getSetting('max_active_loans_per_client')),
    maxRate: Number(getSetting('max_effective_rate')),
  };
}

function activeInternalLoans(clientId, excludeLoanId = 0) {
  return db.prepare("SELECT COUNT(*) c FROM loans WHERE client_id = ? AND status IN ('APPROVED','ACTIVE') AND id != ?").get(clientId, excludeLoanId).c;
}

/** Quote a loan: schedule preview, cost of credit and regulatory compliance. */
function quote({ product, amount, term }) {
  const cost = costOfCredit({
    amount,
    term,
    annualRate: product.annual_rate,
    method: product.interest_method,
    frequency: product.frequency,
    processingFeePct: product.processing_fee_pct,
    insuranceFeePct: product.insurance_fee_pct,
  });
  const cap = limits().maxRate;
  return { ...cost, rateCap: cap, compliant: cost.effectiveAnnualRate <= cap };
}

function createApplication({ client, product, amount, term, purpose, guarantor_name, guarantor_nic, user }) {
  if (amount < product.min_amount || amount > product.max_amount) throw new HttpError(400, `Amount must be between ${product.min_amount} and ${product.max_amount}`);
  if (term < product.min_term || term > product.max_term) throw new HttpError(400, `Term must be between ${product.min_term} and ${product.max_term} installments`);
  if (client.status !== 'ACTIVE') throw new HttpError(400, 'Client is not active');
  if (product.requires_guarantor && !guarantor_nic) throw new HttpError(400, 'This product requires a guarantor');

  const q = quote({ product, amount, term });
  if (!q.compliant) throw new HttpError(400, `Effective annual rate ${q.effectiveAnnualRate}% exceeds the regulatory cap of ${q.rateCap}%`);

  const ap = appraise({ client, installment: q.installment, frequency: product.frequency, activeLoansInternal: activeInternalLoans(client.id), limits: limits() });
  const year = today().slice(0, 4);
  const loanNo = nextNumber('loans', 'loan_no', `LN${year}`, 6);
  const info = db
    .prepare(
      `INSERT INTO loans (loan_no, client_id, product_id, branch_id, officer_id, purpose, amount, term, annual_rate, interest_method, frequency,
        processing_fee, insurance_fee, installment_amount, total_interest, effective_annual_rate, guarantor_name, guarantor_nic,
        appraisal_json, risk_score, status, applied_on, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'SUBMITTED', ?, ?)`
    )
    .run(
      loanNo, client.id, product.id, client.branch_id, user.id, purpose || null, amount, term, product.annual_rate, product.interest_method, product.frequency,
      round2((amount * product.processing_fee_pct) / 100), round2((amount * product.insurance_fee_pct) / 100),
      q.installment, q.totalInterest, q.effectiveAnnualRate, guarantor_name || null, guarantor_nic || null,
      JSON.stringify(ap), ap.score, today(), user.id
    );
  return { id: info.lastInsertRowid, loan_no: loanNo, quote: q, appraisal: ap };
}

function approve(loan, user, decision, reason) {
  if (loan.status !== 'SUBMITTED') throw new HttpError(400, 'Only submitted applications can be decided');
  if (loan.created_by === user.id && user.role !== 'ADMIN') throw new HttpError(400, 'Maker checker control: you cannot approve an application you created');
  if (decision === 'APPROVE') {
    db.prepare("UPDATE loans SET status='APPROVED', approved_on=?, approved_by=? WHERE id=?").run(today(), user.id, loan.id);
  } else {
    db.prepare("UPDATE loans SET status='REJECTED', approved_on=?, approved_by=?, rejection_reason=? WHERE id=?").run(today(), user.id, reason || 'Not specified', loan.id);
  }
}

const disburseTx = db.transaction((loan, user, date) => {
  const sched = buildSchedule({ amount: loan.amount, term: loan.term, annualRate: loan.annual_rate, method: loan.interest_method, frequency: loan.frequency, startDate: date });
  const ins = db.prepare('INSERT INTO installments (loan_id, seq, due_date, principal_due, interest_due) VALUES (?,?,?,?,?)');
  for (const r of sched.rows) ins.run(loan.id, r.seq, r.due_date, r.principal, r.interest);
  db.prepare("UPDATE loans SET status='ACTIVE', disbursed_on=?, disbursed_by=?, first_due_on=?, maturity_on=? WHERE id=?").run(
    date, user.id, sched.rows[0].due_date, sched.rows[sched.rows.length - 1].due_date, loan.id
  );
  // Open a compulsory savings account if the product requires it
  const product = db.prepare('SELECT * FROM loan_products WHERE id=?').get(loan.product_id);
  if (product.compulsory_savings > 0) {
    const has = db.prepare("SELECT id FROM savings_accounts WHERE client_id=? AND type='COMPULSORY'").get(loan.client_id);
    if (!has) {
      db.prepare("INSERT INTO savings_accounts (account_no, client_id, type, annual_rate, opened_on) VALUES (?, ?, 'COMPULSORY', 5, ?)").run(
        nextNumber('savings_accounts', 'account_no', 'SV', 7), loan.client_id, date
      );
    }
  }
  const client = db.prepare('SELECT * FROM clients WHERE id=?').get(loan.client_id);
  queueSms(client, 'DISBURSED', { loan_no: loan.loan_no, amount: loan.amount, first_due: sched.rows[0].due_date, installment: sched.installment });
});

function disburse(loan, user, date) {
  if (loan.status !== 'APPROVED') throw new HttpError(400, 'Only approved loans can be disbursed');
  if (loan.approved_by === user.id && user.role !== 'ADMIN') throw new HttpError(400, 'Segregation of duties: the approver cannot also disburse');
  disburseTx(loan, user, date || today());
}

/**
 * Allocate a payment. Order follows common Sri Lankan MFI practice:
 * penalty first, then interest, then principal, oldest installment first.
 */
const repayTx = db.transaction((loan, amount, opts) => {
  let remaining = round2(amount);
  const rows = db.prepare("SELECT * FROM installments WHERE loan_id=? AND status != 'PAID' ORDER BY seq").all(loan.id);
  let pen = 0;
  let int = 0;
  let pri = 0;
  const upd = db.prepare('UPDATE installments SET penalty_paid=?, interest_paid=?, principal_paid=?, status=?, paid_on=? WHERE id=?');
  for (const r of rows) {
    if (remaining <= 0) break;
    const pDue = round2(r.penalty_due - r.penalty_paid);
    const iDue = round2(r.interest_due - r.interest_paid);
    const prDue = round2(r.principal_due - r.principal_paid);
    const a = Math.min(remaining, pDue); remaining = round2(remaining - a);
    const b = Math.min(remaining, iDue); remaining = round2(remaining - b);
    const c = Math.min(remaining, prDue); remaining = round2(remaining - c);
    pen += a; int += b; pri += c;
    const np = round2(r.penalty_paid + a);
    const ni = round2(r.interest_paid + b);
    const npr = round2(r.principal_paid + c);
    const full = np >= r.penalty_due && ni >= r.interest_due && npr >= r.principal_due;
    upd.run(np, ni, npr, full ? 'PAID' : (a + b + c > 0 ? 'PARTIAL' : r.status), full ? opts.date : r.paid_on, r.id);
  }
  if (remaining > 0.009) throw new HttpError(400, `Payment exceeds the outstanding balance by ${remaining.toFixed(2)}`);
  const receipt = nextNumber('repayments', 'receipt_no', 'RC' + opts.date.slice(0, 4), 7);
  const info = db.prepare(
    'INSERT INTO repayments (receipt_no, loan_id, amount, principal, interest, penalty, channel, reference, paid_on, collected_by) VALUES (?,?,?,?,?,?,?,?,?,?)'
  ).run(receipt, loan.id, round2(amount), round2(pri), round2(int), round2(pen), opts.channel || 'CASH', opts.reference || null, opts.date, opts.userId);
  const left = db.prepare("SELECT COUNT(*) c FROM installments WHERE loan_id=? AND status != 'PAID'").get(loan.id).c;
  if (left === 0) {
    db.prepare("UPDATE loans SET status='CLOSED', closed_on=? WHERE id=?").run(opts.date, loan.id);
  }
  return { id: info.lastInsertRowid, receipt_no: receipt, principal: round2(pri), interest: round2(int), penalty: round2(pen), closed: left === 0 };
});

function repay(loan, amount, opts) {
  if (loan.status !== 'ACTIVE') throw new HttpError(400, 'Repayments can only be posted to active loans');
  if (!(amount > 0)) throw new HttpError(400, 'Amount must be greater than zero');
  return repayTx(loan, amount, opts);
}

/** Live position of a loan as at a date. */
function loanPosition(loanId, asOf = today()) {
  const rows = db.prepare('SELECT * FROM installments WHERE loan_id=? ORDER BY seq').all(loanId);
  let principalOutstanding = 0;
  let interestOutstanding = 0;
  let arrears = 0;
  let oldestOverdue = null;
  let nextDue = null;
  let paid = 0;
  for (const r of rows) {
    const pOut = r.principal_due - r.principal_paid;
    const iOut = r.interest_due - r.interest_paid;
    const penOut = r.penalty_due - r.penalty_paid;
    principalOutstanding += pOut;
    interestOutstanding += iOut;
    paid += r.principal_paid + r.interest_paid + r.penalty_paid;
    if (r.status !== 'PAID') {
      if (r.due_date < asOf) {
        arrears += pOut + iOut + penOut;
        if (!oldestOverdue) oldestOverdue = r.due_date;
      } else if (!nextDue) {
        nextDue = { seq: r.seq, due_date: r.due_date, amount: round2(pOut + iOut + penOut) };
      }
    }
  }
  const dpd = oldestOverdue ? daysBetween(oldestOverdue, asOf) : 0;
  return {
    principalOutstanding: round2(principalOutstanding),
    interestOutstanding: round2(interestOutstanding),
    totalOutstanding: round2(principalOutstanding + interestOutstanding),
    arrears: round2(arrears),
    daysPastDue: dpd,
    parBucket: parBucket(dpd),
    nextDue,
    totalPaid: round2(paid),
    installmentsPaid: rows.filter((r) => r.status === 'PAID').length,
    installmentsTotal: rows.length,
  };
}

/** End of day: apply late fees to installments overdue beyond the grace period. */
function runEndOfDay(asOf = today()) {
  const rows = db.prepare(`
    SELECT i.id, i.due_date, p.late_fee, p.grace_days FROM installments i
    JOIN loans l ON l.id = i.loan_id JOIN loan_products p ON p.id = l.product_id
    WHERE l.status='ACTIVE' AND i.status != 'PAID' AND i.penalty_due = 0 AND p.late_fee > 0`).all();
  const upd = db.prepare('UPDATE installments SET penalty_due=? WHERE id=?');
  let applied = 0;
  db.transaction(() => {
    for (const r of rows) {
      if (daysBetween(r.due_date, asOf) > r.grace_days) {
        upd.run(r.late_fee, r.id);
        applied += 1;
      }
    }
  })();
  return { asOf, lateFeesApplied: applied };
}

const SMS_TEMPLATES = {
  DISBURSED: {
    en: (d) => `Your loan ${d.loan_no} of LKR ${d.amount} is disbursed. First installment LKR ${d.installment} due on ${d.first_due}.`,
    si: (d) => `ඔබගේ ණය ${d.loan_no} රු. ${d.amount} නිකුත් කරන ලදී. පළමු වාරිකය රු. ${d.installment} ${d.first_due} දින ගෙවිය යුතුය.`,
    ta: (d) => `உங்கள் கடன் ${d.loan_no} ரூ. ${d.amount} வழங்கப்பட்டது. முதல் தவணை ரூ. ${d.installment} ${d.first_due} அன்று செலுத்த வேண்டும்.`,
  },
  RECEIPT: {
    en: (d) => `Payment of LKR ${d.amount} received for loan ${d.loan_no}. Receipt ${d.receipt}. Thank you.`,
    si: (d) => `ණය ${d.loan_no} සඳහා රු. ${d.amount} ලැබුණි. රිසිට්පත ${d.receipt}. ස්තූතියි.`,
    ta: (d) => `கடன் ${d.loan_no} க்கு ரூ. ${d.amount} பெறப்பட்டது. ரசீது ${d.receipt}. நன்றி.`,
  },
};

function prettyDate(s) {
  return new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function queueSms(client, template, data) {
  if (getSetting('sms_enabled') !== '1' || !client) return;
  const lang = ['en', 'si', 'ta'].includes(client.preferred_language) ? client.preferred_language : 'en';
  const msg = SMS_TEMPLATES[template][lang]({ ...data, first_due: data.first_due ? prettyDate(data.first_due) : undefined, amount: Number(data.amount).toLocaleString('en-LK', { minimumFractionDigits: 2 }), installment: data.installment ? Number(data.installment).toLocaleString('en-LK', { minimumFractionDigits: 2 }) : undefined });
  db.prepare("INSERT INTO notifications (client_id, channel, language, message, status) VALUES (?, 'SMS', ?, ?, 'QUEUED')").run(client.id, lang, msg);
}

module.exports = { limits, quote, createApplication, approve, disburse, repay, loanPosition, runEndOfDay, queueSms, activeInternalLoans };
