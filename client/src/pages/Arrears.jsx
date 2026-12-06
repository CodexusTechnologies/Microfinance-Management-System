import { Link } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { useApi, PageHead, Badge, Loading, Stat, Alert } from '../components/ui';
import { money, BUCKET_LABEL, compact } from '../format';

const ACTION = (dpd) => (dpd <= 7 ? 'Friendly reminder SMS and call' : dpd <= 30 ? 'Officer home visit with group leader' : dpd <= 90 ? 'Branch manager visit and restructure review' : 'Recovery committee and legal assessment');

export default function Arrears() {
  const { data } = useApi('/reports/arrears');
  const par = useApi('/reports/par');
  if (!data || !par.data) return <Loading />;
  const total = data.reduce((s, r) => s + r.arrears, 0);

  return (
    <>
      <PageHead title="Arrears and recovery" subtitle="Every late loan, ranked by days past due, with the next recovery step under the fair collection code." />
      <div className="grid g6 mb">
        {par.data.buckets.map((b) => (
          <Stat key={b.bucket} hero={b.bucket === 'CURRENT'} label={BUCKET_LABEL[b.bucket]} value={compact(b.principal)} sub={`${b.loans} loans · provision ${compact(b.provision)}`} />
        ))}
      </div>
      <Alert type="info">Recovery staff must follow the conduct rules of the Microfinance and Credit Regulatory Authority Act: no harassment or intimidation, no visits at unreasonable hours, and no pressure on group members to pay for others. Every contact should be recorded.</Alert>
      <div className="card table-card mt">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}><b>{data.length} loans in arrears</b><span>Total arrears <b>{money(total)}</b> · Provision required <b>{money(par.data.totalProvision)}</b></span></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Client</th><th>Loan</th><th>Branch and officer</th><th className="num">Outstanding</th><th className="num">Arrears</th><th>Days past due</th><th>Next step</th></tr></thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id}>
                <td className="strong">{r.first_name} {r.last_name}<div className="muted small"><Phone size={11} /> {r.phone}</div></td>
                <td><Link to={'/loans/' + r.id}>{r.loan_no}</Link><div className="muted small">{r.product_name}</div></td>
                <td>{r.branch_name}<div className="muted small">{r.officer_name}</div></td>
                <td className="num">{money(r.principal_out, 0)}</td>
                <td className="num strong">{money(r.arrears)}</td>
                <td><Badge color={r.dpd <= 30 ? 'amber' : 'red'}>{r.dpd} days</Badge></td>
                <td className="small">{ACTION(r.dpd)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </>
  );
}
