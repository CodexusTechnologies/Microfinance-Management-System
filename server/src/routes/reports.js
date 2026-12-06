const router = require('express').Router();
const { db, getSettings } = require('../db');
const { wrap, branchScope, today } = require('../lib/helpers');
const { daysBetween, parBucket, round2 } = require('../lib/loanMath');

/** One row per active loan with outstanding principal and days past due. */
function portfolio(req, asOf = today()) {
  const s = branchScope(req, 'l.branch_id');
  const rows = db.prepare(`
    SELECT l.id, l.loan_no, l.amount, l.branch_id, l.product_id, l.officer_id, l.disbursed_on, l.client_id,
      c.first_name, c.last_name, c.client_no, c.phone, c.gender, c.district, c.nic, b.name AS branch_name, p.name AS product_name, u.full_name AS officer_name,
      (SELECT SUM(principal_due - principal_paid) FROM installments i WHERE i.loan_id = l.id) AS principal_out,
      (SELECT SUM(interest_due - interest_paid) FROM installments i WHERE i.loan_id = l.id) AS interest_out,
      (SELECT SUM(principal_due + interest_due + penalty_due - principal_paid - interest_paid - penalty_paid) FROM installments i WHERE i.loan_id = l.id AND i.status != 'PAID' AND i.due_date < ?) AS arrears,
      (SELECT MIN(due_date) FROM installments i WHERE i.loan_id = l.id AND i.status != 'PAID' AND i.due_date < ?) AS oldest_due
    FROM loans l JOIN clients c ON c.id = l.client_id JOIN branches b ON b.id = l.branch_id
    JOIN loan_products p ON p.id = l.product_id LEFT JOIN users u ON u.id = l.officer_id
    WHERE l.status = 'ACTIVE' ${s.sql}`).all(asOf, asOf, ...s.params);
  return rows.map((r) => {
    const dpd = r.oldest_due ? daysBetween(r.oldest_due, asOf) : 0;
    return { ...r, principal_out: round2(r.principal_out || 0), interest_out: round2(r.interest_out || 0), arrears: round2(r.arrears || 0), dpd, bucket: parBucket(dpd) };
  });
}

function monthsBack(n, asOf) {
  const out = [];
  const [y, m] = asOf.split('-').map(Number);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    out.push(d.toISOString().slice(0, 7));
  }
  return out;
}

router.get('/dashboard', wrap((req, res) => {
  const asOf = today();
  const p = portfolio(req, asOf);
  const s = branchScope(req, 'l.branch_id');
  const sc = branchScope(req, 'c.branch_id');
  const gross = round2(p.reduce((a, r) => a + r.principal_out, 0));
  const par = (min) => round2(p.filter((r) => r.dpd > min).reduce((a, r) => a + r.principal_out, 0));
  const clients = db.prepare(`SELECT COUNT(*) n, SUM(gender='F') f FROM clients c WHERE status='ACTIVE' ${sc.sql}`).get(...sc.params);
  const borrowers = new Set(p.map((r) => r.client_id)).size;
  const savings = db.prepare(`SELECT COALESCE(SUM(a.balance),0) v FROM savings_accounts a JOIN clients c ON c.id=a.client_id WHERE 1=1 ${sc.sql}`).get(...sc.params).v;
  const pending = db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(amount),0) v FROM loans l WHERE status IN ('SUBMITTED','APPROVED') ${s.sql}`).get(...s.params);

  // Collection efficiency for the current month: collected versus due
  const month = asOf.slice(0, 7);
  const dueMonth = db.prepare(`SELECT COALESCE(SUM(principal_due + interest_due),0) v FROM installments i JOIN loans l ON l.id=i.loan_id WHERE substr(i.due_date,1,7)=? AND i.due_date <= ? ${s.sql}`).get(month, asOf, ...s.params).v;
  const paidOnDue = db.prepare(`SELECT COALESCE(SUM(principal_paid + interest_paid),0) v FROM installments i JOIN loans l ON l.id=i.loan_id WHERE substr(i.due_date,1,7)=? AND i.due_date <= ? ${s.sql}`).get(month, asOf, ...s.params).v;

  const months = monthsBack(12, asOf);
  const trend = months.map((m) => ({
    month: m,
    disbursed: db.prepare(`SELECT COALESCE(SUM(amount),0) v FROM loans l WHERE substr(disbursed_on,1,7)=? ${s.sql}`).get(m, ...s.params).v,
    collected: db.prepare(`SELECT COALESCE(SUM(r.amount),0) v FROM repayments r JOIN loans l ON l.id=r.loan_id WHERE substr(r.paid_on,1,7)=? AND r.reversed=0 ${s.sql}`).get(m, ...s.params).v,
  }));

  const buckets = ['CURRENT', '1_30', '31_60', '61_90', '91_180', '180_PLUS'].map((b) => ({
    bucket: b,
    loans: p.filter((r) => r.bucket === b).length,
    amount: round2(p.filter((r) => r.bucket === b).reduce((a, r) => a + r.principal_out, 0)),
  }));

  const byBranch = {};
  for (const r of p) {
    byBranch[r.branch_name] = byBranch[r.branch_name] || { branch: r.branch_name, portfolio: 0, par30: 0, loans: 0 };
    byBranch[r.branch_name].portfolio += r.principal_out;
    byBranch[r.branch_name].loans += 1;
    if (r.dpd > 30) byBranch[r.branch_name].par30 += r.principal_out;
  }

  const byProduct = {};
  for (const r of p) byProduct[r.product_name] = round2((byProduct[r.product_name] || 0) + r.principal_out);

  // Income for operational self sufficiency (trailing 12 months)
  const from = months[0] + '-01';
  const income = db.prepare(`SELECT COALESCE(SUM(r.interest + r.penalty),0) v FROM repayments r JOIN loans l ON l.id=r.loan_id WHERE r.paid_on >= ? ${s.sql}`).get(from, ...s.params).v
    + db.prepare(`SELECT COALESCE(SUM(processing_fee),0) v FROM loans l WHERE disbursed_on >= ? ${s.sql}`).get(from, ...s.params).v;
  const opex = (gross * Number(getSettings().operating_expense_ratio || 10)) / 100;
  const provisions = provisionTotal(p);

  res.json({
    asOf,
    kpis: {
      grossPortfolio: gross,
      activeLoans: p.length,
      activeBorrowers: borrowers,
      activeClients: clients.n,
      womenPct: clients.n ? round2((clients.f / clients.n) * 100) : 0,
      par1: gross ? round2((par(0) / gross) * 100) : 0,
      par30: gross ? round2((par(30) / gross) * 100) : 0,
      par90: gross ? round2((par(90) / gross) * 100) : 0,
      arrearsAmount: round2(p.reduce((a, r) => a + r.arrears, 0)),
      collectionEfficiency: dueMonth ? round2((paidOnDue / dueMonth) * 100) : 100,
      savingsBalance: round2(savings),
      pipelineCount: pending.n,
      pipelineAmount: pending.v,
      averageLoan: p.length ? round2(p.reduce((a, r) => a + r.amount, 0) / p.length) : 0,
      operationalSelfSufficiency: round2((income / (opex + provisions.total)) * 100),
      provisionRequired: provisions.total,
    },
    trend,
    buckets,
    byBranch: Object.values(byBranch).map((b) => ({ ...b, portfolio: round2(b.portfolio), par30: round2(b.par30), par30Pct: b.portfolio ? round2((b.par30 / b.portfolio) * 100) : 0 })),
    byProduct: Object.entries(byProduct).map(([name, value]) => ({ name, value })),
    openComplaints: db.prepare("SELECT COUNT(*) n FROM complaints WHERE status != 'RESOLVED'").get().n,
  });
}));

function provisionTotal(p) {
  const st = getSettings();
  const rate = (dpd) => (dpd <= 0 ? 0 : dpd <= 30 ? +st.provision_1_30 : dpd <= 90 ? +st.provision_31_90 : dpd <= 180 ? +st.provision_91_180 : +st.provision_180_plus);
  const rows = p.map((r) => ({ ...r, provision_rate: rate(r.dpd), provision: round2((r.principal_out * rate(r.dpd)) / 100) }));
  return { rows, total: round2(rows.reduce((a, r) => a + r.provision, 0)) };
}

router.get('/arrears', wrap((req, res) => {
  const p = portfolio(req).filter((r) => r.dpd > 0).sort((a, b) => b.dpd - a.dpd);
  res.json(p);
}));

router.get('/par', wrap((req, res) => {
  const p = portfolio(req);
  const prov = provisionTotal(p);
  const groups = {};
  for (const r of prov.rows) {
    const g = (groups[r.bucket] = groups[r.bucket] || { bucket: r.bucket, loans: 0, principal: 0, provision: 0, rate: r.provision_rate });
    g.loans += 1;
    g.principal = round2(g.principal + r.principal_out);
    g.provision = round2(g.provision + r.provision);
  }
  const order = ['CURRENT', '1_30', '31_60', '61_90', '91_180', '180_PLUS'];
  res.json({ asOf: today(), buckets: order.map((b) => groups[b] || { bucket: b, loans: 0, principal: 0, provision: 0 }), totalProvision: prov.total });
}));

router.get('/officers', wrap((req, res) => {
  const p = portfolio(req);
  const m = {};
  for (const r of p) {
    const k = r.officer_name || 'Unassigned';
    m[k] = m[k] || { officer: k, loans: 0, portfolio: 0, par30: 0, borrowers: new Set() };
    m[k].loans += 1;
    m[k].portfolio += r.principal_out;
    if (r.dpd > 30) m[k].par30 += r.principal_out;
    m[k].borrowers.add(r.client_id);
  }
  res.json(Object.values(m).map((o) => ({ officer: o.officer, loans: o.loans, borrowers: o.borrowers.size, portfolio: round2(o.portfolio), par30Pct: o.portfolio ? round2((o.par30 / o.portfolio) * 100) : 0 })));
}));

router.get('/outreach', wrap((req, res) => {
  const sc = branchScope(req, 'c.branch_id');
  res.json({
    byDistrict: db.prepare(`SELECT district, COUNT(*) clients, SUM(gender='F') women FROM clients c WHERE 1=1 ${sc.sql} GROUP BY district ORDER BY clients DESC`).all(...sc.params),
    byOccupation: db.prepare(`SELECT business_type AS name, COUNT(*) value FROM clients c WHERE business_type IS NOT NULL ${sc.sql} GROUP BY business_type ORDER BY value DESC`).all(...sc.params),
    samurdhi: db.prepare(`SELECT SUM(samurdhi_beneficiary) n, COUNT(*) total FROM clients c WHERE 1=1 ${sc.sql}`).get(...sc.params),
  });
}));

/** Regulatory return summary for the Microfinance and Credit Regulatory Authority. */
router.get('/regulatory', wrap((req, res) => {
  const st = getSettings();
  const p = portfolio(req);
  const gross = round2(p.reduce((a, r) => a + r.principal_out, 0));
  const prov = provisionTotal(p);
  const rates = db.prepare("SELECT MAX(effective_annual_rate) mx, AVG(effective_annual_rate) av FROM loans WHERE status IN ('ACTIVE','CLOSED')").get();
  const complaints = db.prepare('SELECT category, COUNT(*) n, SUM(status = \'RESOLVED\') resolved FROM complaints GROUP BY category').all();
  res.json({
    institution: st.org_name,
    licence: st.licence_no,
    regulator: st.regulator,
    reportingDate: today(),
    portfolio: {
      grossLoanPortfolio: gross,
      numberOfActiveLoans: p.length,
      numberOfBorrowers: new Set(p.map((r) => r.client_id)).size,
      womenBorrowers: new Set(p.filter((r) => r.gender === 'F').map((r) => r.client_id)).size,
      par30: gross ? round2((p.filter((r) => r.dpd > 30).reduce((a, r) => a + r.principal_out, 0) / gross) * 100) : 0,
      nonPerformingLoans90: round2(p.filter((r) => r.dpd > 90).reduce((a, r) => a + r.principal_out, 0)),
      provisionsRequired: prov.total,
    },
    pricing: {
      regulatoryCap: Number(st.max_effective_rate),
      highestEffectiveRate: round2(rates.mx || 0),
      averageEffectiveRate: round2(rates.av || 0),
      breaches: db.prepare('SELECT COUNT(*) n FROM loans WHERE effective_annual_rate > ?').get(Number(st.max_effective_rate)).n,
    },
    consumerProtection: { complaints },
    deposits: { compulsorySavings: db.prepare("SELECT COALESCE(SUM(balance),0) v FROM savings_accounts WHERE type='COMPULSORY'").get().v, voluntarySavings: db.prepare("SELECT COALESCE(SUM(balance),0) v FROM savings_accounts WHERE type!='COMPULSORY'").get().v },
  });
}));

/** Credit bureau style export (CSV) of all active facilities. */
router.get('/crib-export', wrap((req, res) => {
  const p = portfolio(req);
  const header = ['REPORTING_DATE', 'NIC', 'CLIENT_NO', 'NAME', 'FACILITY_NO', 'BRANCH', 'GRANTED_AMOUNT', 'DISBURSED_ON', 'OUTSTANDING', 'ARREARS', 'DAYS_PAST_DUE', 'STATUS'];
  const lines = [header.join(',')];
  for (const r of p) {
    lines.push([today(), r.nic, r.client_no, `"${r.first_name} ${r.last_name}"`, r.loan_no, `"${r.branch_name}"`, r.amount, r.disbursed_on, r.principal_out, r.arrears, r.dpd, r.dpd > 90 ? 'NPL' : r.dpd > 0 ? 'ARREARS' : 'REGULAR'].join(','));
  }
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="crib_submission_${today()}.csv"`);
  res.send(lines.join('\n'));
}));

module.exports = router;
module.exports.portfolio = portfolio;
