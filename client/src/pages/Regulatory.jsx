import { Printer, ShieldCheck } from 'lucide-react';
import { useApi, PageHead, Loading, Badge, Alert } from '../components/ui';
import { money, pct, date } from '../format';

export default function Regulatory() {
  const { data: r } = useApi('/reports/regulatory');
  if (!r) return <Loading />;
  const p = r.portfolio;
  return (
    <>
      <PageHead title="Regulatory return" subtitle="Summary prepared for the Microfinance and Credit Regulatory Authority of Sri Lanka.">
        <button className="btn" onClick={() => window.print()}><Printer /> Print or save as PDF</button>
      </PageHead>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: 20 }}>{r.institution}</h2>
            <div className="muted">Licence {r.licence} · Reporting date {date(r.reportingDate)}</div>
            <div className="muted small">Submitted to: {r.regulator}</div>
          </div>
          {r.pricing.breaches === 0 ? <span className="badge b-green" style={{ fontSize: 13, padding: '8px 12px' }}><ShieldCheck size={15} /> No pricing breaches</span> : <Badge color="red">{r.pricing.breaches} breaches</Badge>}
        </div>
      </div>

      <div className="grid g3 mt">
        <div className="card">
          <h3>Section A: Loan portfolio</h3>
          <dl className="kv">
            <dt>Gross loan portfolio</dt><dd>{money(p.grossLoanPortfolio)}</dd>
            <dt>Active loans</dt><dd>{p.numberOfActiveLoans}</dd>
            <dt>Borrowers</dt><dd>{p.numberOfBorrowers}</dd>
            <dt>Women borrowers</dt><dd>{p.womenBorrowers} ({pct(p.numberOfBorrowers ? (p.womenBorrowers / p.numberOfBorrowers) * 100 : 0)})</dd>
            <dt>PAR over 30 days</dt><dd>{pct(p.par30)}</dd>
            <dt>Non performing (90+)</dt><dd>{money(p.nonPerformingLoans90)}</dd>
            <dt>Provisions required</dt><dd>{money(p.provisionsRequired)}</dd>
          </dl>
        </div>
        <div className="card">
          <h3>Section B: Pricing</h3>
          <dl className="kv">
            <dt>Regulatory cap</dt><dd>{r.pricing.regulatoryCap}% effective per annum</dd>
            <dt>Highest charged</dt><dd>{r.pricing.highestEffectiveRate}%</dd>
            <dt>Average charged</dt><dd>{r.pricing.averageEffectiveRate}%</dd>
            <dt>Loans above cap</dt><dd>{r.pricing.breaches}</dd>
          </dl>
          <div className="mt"><Alert type="info">Every rate is the effective annual rate inclusive of processing and insurance fees, calculated from actual cash flows.</Alert></div>
        </div>
        <div className="card">
          <h3>Section C: Savings</h3>
          <dl className="kv">
            <dt>Compulsory savings</dt><dd>{money(r.deposits.compulsorySavings)}</dd>
            <dt>Voluntary savings</dt><dd>{money(r.deposits.voluntarySavings)}</dd>
          </dl>
        </div>
      </div>

      <div className="card table-card mt">
        <div className="toolbar"><b>Section D: Customer protection and complaints</b></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Category</th><th className="num">Received</th><th className="num">Resolved</th><th className="num">Outstanding</th></tr></thead>
          <tbody>{r.consumerProtection.complaints.map((c) => <tr key={c.category}><td>{c.category.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (x) => x.toUpperCase())}</td><td className="num">{c.n}</td><td className="num">{c.resolved}</td><td className="num">{c.n - c.resolved}</td></tr>)}</tbody>
        </table></div>
      </div>
    </>
  );
}
