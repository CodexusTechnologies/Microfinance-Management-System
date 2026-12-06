import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { Download } from 'lucide-react';
import { download } from '../api';
import { useApi, PageHead, Loading, Badge } from '../components/ui';
import { money, pct, BUCKET_LABEL } from '../format';

export default function Reports() {
  const officers = useApi('/reports/officers');
  const outreach = useApi('/reports/outreach');
  const par = useApi('/reports/par');
  if (!officers.data || !outreach.data || !par.data) return <Loading />;
  const o = outreach.data;

  return (
    <>
      <PageHead title="Reports and analytics" subtitle="Portfolio quality, staff productivity, provisioning and social outreach.">
        <button className="btn primary" onClick={() => download('/reports/crib-export', 'crib_submission.csv')}><Download /> CRIB submission file</button>
      </PageHead>

      <div className="grid g2">
        <div className="card table-card">
          <div className="toolbar"><b>Portfolio ageing and loan loss provisioning</b></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Bucket</th><th className="num">Loans</th><th className="num">Principal</th><th className="num">Rate</th><th className="num">Provision</th></tr></thead>
            <tbody>
              {par.data.buckets.map((b) => <tr key={b.bucket}><td>{BUCKET_LABEL[b.bucket]}</td><td className="num">{b.loans}</td><td className="num">{money(b.principal, 0)}</td><td className="num">{b.rate ?? 0}%</td><td className="num strong">{money(b.provision, 0)}</td></tr>)}
              <tr><td className="strong">Total</td><td /><td className="num strong">{money(par.data.buckets.reduce((s, b) => s + b.principal, 0), 0)}</td><td /><td className="num strong">{money(par.data.totalProvision, 0)}</td></tr>
            </tbody>
          </table></div>
        </div>
        <div className="card table-card">
          <div className="toolbar"><b>Credit officer productivity</b></div>
          <div className="table-wrap"><table>
            <thead><tr><th>Officer</th><th className="num">Borrowers</th><th className="num">Portfolio</th><th className="num">PAR30</th></tr></thead>
            <tbody>{officers.data.sort((a, b) => b.portfolio - a.portfolio).map((x) => <tr key={x.officer}><td className="strong">{x.officer}</td><td className="num">{x.borrowers}</td><td className="num">{money(x.portfolio, 0)}</td><td className="num"><Badge color={x.par30Pct < 3 ? 'green' : x.par30Pct < 8 ? 'amber' : 'red'}>{pct(x.par30Pct)}</Badge></td></tr>)}</tbody>
          </table></div>
        </div>
      </div>

      <div className="grid g2 mt">
        <div className="card">
          <h3>Outreach by district <small>Clients and women clients</small></h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={o.byDistrict}>
              <CartesianGrid stroke="#eef0f6" vertical={false} />
              <XAxis dataKey="district" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} width={30} />
              <Tooltip />
              <Legend />
              <Bar dataKey="clients" name="All clients" fill="#020181" radius={[5, 5, 0, 0]} />
              <Bar dataKey="women" name="Women" fill="#00a7c2" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3>Livelihoods financed <small>{o.samurdhi.n} of {o.samurdhi.total} clients are welfare beneficiaries</small></h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={o.byOccupation.slice(0, 10)} layout="vertical" margin={{ left: 40 }}>
              <CartesianGrid stroke="#eef0f6" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={120} />
              <Tooltip />
              <Bar dataKey="value" name="Clients" fill="#0b0a9e" radius={[0, 5, 5, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}
