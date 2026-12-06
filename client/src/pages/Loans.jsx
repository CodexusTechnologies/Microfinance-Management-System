import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, FilePlus2 } from 'lucide-react';
import { useApi, PageHead, Badge, Loading } from '../components/ui';
import { money, date, FREQ } from '../format';

const TABS = [['', 'All'], ['SUBMITTED', 'Awaiting approval'], ['APPROVED', 'Ready to disburse'], ['ACTIVE', 'Active'], ['CLOSED', 'Closed'], ['REJECTED', 'Rejected']];

export default function Loans() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const qs = new URLSearchParams({ ...(status && { status }), ...(q && { q }) }).toString();
  const { data } = useApi('/loans' + (qs ? '?' + qs : ''), [qs]);

  return (
    <>
      <PageHead title="Loans" subtitle="Full lifecycle from application, appraisal and approval to disbursement, repayment and closure.">
        <Link className="btn primary" to="/loans/new"><FilePlus2 /> New application</Link>
      </PageHead>
      <div className="tabs">
        {TABS.map(([k, l]) => <button key={k} className={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{l}</button>)}
      </div>
      <div className="card table-card">
        <div className="toolbar">
          <div className="search"><Search /><input placeholder="Search loan number, client name or NIC" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <span className="muted small">{data ? `${data.length} loans` : ''}</span>
        </div>
        {!data ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Loan</th><th>Client</th><th>Product</th><th className="num">Amount</th><th>Terms</th><th className="num">Effective rate</th><th className="num">Outstanding</th><th>Risk</th><th>Status</th></tr></thead>
              <tbody>
                {data.map((l) => (
                  <tr key={l.id} style={{ cursor: 'pointer' }} onClick={() => nav('/loans/' + l.id)}>
                    <td><Link to={'/loans/' + l.id} className="strong">{l.loan_no}</Link><div className="muted small">{date(l.applied_on)} · {l.branch_name}</div></td>
                    <td>{l.first_name} {l.last_name}<div className="muted small">{l.nic}</div></td>
                    <td>{l.product_name}</td>
                    <td className="num">{money(l.amount, 0)}</td>
                    <td>{l.term} × {FREQ[l.frequency].toLowerCase()}<div className="muted small">{money(l.installment_amount)} each</div></td>
                    <td className="num">{l.effective_annual_rate}%</td>
                    <td className="num">{l.position ? <>{money(l.position.totalOutstanding, 0)}{l.position.daysPastDue > 0 && <div><Badge color="red">{l.position.daysPastDue} days late</Badge></div>}</> : ''}</td>
                    <td><Badge color={l.risk_score >= 75 ? 'green' : l.risk_score >= 60 ? 'teal' : l.risk_score >= 45 ? 'amber' : 'red'}>{l.risk_score}</Badge></td>
                    <td><Badge>{l.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
