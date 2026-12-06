import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Wallet, Users, ShieldAlert, Gauge, PiggyBank, FileClock, HeartHandshake, TrendingUp } from 'lucide-react';
import { useApi, PageHead, Stat, Loading, Alert, Badge } from '../components/ui';
import { compact, money, pct, num, monthLabel, BUCKET_LABEL } from '../format';
import { useT } from '../i18n';
import { AuthContext } from '../App';

const COLORS = ['#020181', '#00a7c2', '#6c6cf5', '#01d9e6', '#9aa3c7', '#0f9d6b'];
const BUCKET_COLORS = { CURRENT: '#0f9d6b', '1_30': '#00a7c2', '31_60': '#c98200', '61_90': '#e46c1f', '91_180': '#d63447', '180_PLUS': '#8e1b2a' };

export default function Dashboard() {
  const t = useT();
  const { user } = useContext(AuthContext);
  const { data, error } = useApi('/reports/dashboard');
  if (error) return <Alert type="error">{error}</Alert>;
  if (!data) return <Loading />;
  const k = data.kpis;

  return (
    <>
      <PageHead title={`${t('welcome')}, ${user.full_name.split(' ')[0]}`} subtitle="Live view of portfolio quality, outreach and operations across your institution.">
        <Link className="btn" to="/collections">Today’s collections</Link>
        <Link className="btn primary" to="/loans/new">New loan application</Link>
      </PageHead>

      <div className="grid g4">
        <Stat hero icon={Wallet} label={t('grossPortfolio')} value={compact(k.grossPortfolio)} sub={`${num(k.activeLoans)} active loans, average ${compact(k.averageLoan)}`} />
        <Stat icon={Users} label={t('activeBorrowers')} value={num(k.activeBorrowers)} sub={`${num(k.activeClients)} registered clients, ${k.womenPct}% women`} />
        <Stat icon={ShieldAlert} label={t('par30')} value={pct(k.par30)} sub={`PAR1 ${pct(k.par1)} · PAR90 ${pct(k.par90)}`} />
        <Stat icon={Gauge} label={t('collectionEff')} value={pct(k.collectionEfficiency)} sub={`Arrears outstanding ${compact(k.arrearsAmount)}`} />
      </div>

      <div className="grid g4 mt">
        <Stat icon={PiggyBank} label="Client savings" value={compact(k.savingsBalance)} sub="Compulsory and voluntary deposits" />
        <Stat icon={FileClock} label="Loan pipeline" value={num(k.pipelineCount)} sub={`${compact(k.pipelineAmount)} awaiting decision or payout`} />
        <Stat icon={TrendingUp} label="Operational self sufficiency" value={pct(k.operationalSelfSufficiency)} sub={`Provision required ${compact(k.provisionRequired)}`} />
        <Stat icon={HeartHandshake} label="Open complaints" value={num(data.openComplaints)} sub="Customer protection register" />
      </div>

      <div className="grid g3 mt">
        <div className="card span2">
          <h3>Disbursements and collections <small>Last 12 months</small></h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data.trend} margin={{ left: 10, right: 10 }}>
              <defs>
                <linearGradient id="gD" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#020181" stopOpacity={0.35} /><stop offset="100%" stopColor="#020181" stopOpacity={0} /></linearGradient>
                <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00a7c2" stopOpacity={0.35} /><stop offset="100%" stopColor="#00a7c2" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid stroke="#eef0f6" vertical={false} />
              <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => (v / 1e6).toFixed(1) + 'm'} tick={{ fontSize: 12 }} width={44} />
              <Tooltip formatter={(v) => money(v, 0)} labelFormatter={monthLabel} />
              <Legend />
              <Area type="monotone" name="Disbursed" dataKey="disbursed" stroke="#020181" strokeWidth={2.5} fill="url(#gD)" />
              <Area type="monotone" name="Collected" dataKey="collected" stroke="#00a7c2" strokeWidth={2.5} fill="url(#gC)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3>Portfolio by product</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={data.byProduct} dataKey="value" nameKey="name" innerRadius={62} outerRadius={100} paddingAngle={2}>
                {data.byProduct.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => money(v, 0)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid g2 mt">
        <div className="card">
          <h3>Portfolio at risk ageing <small>Outstanding principal</small></h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.buckets}>
              <CartesianGrid stroke="#eef0f6" vertical={false} />
              <XAxis dataKey="bucket" tickFormatter={(b) => BUCKET_LABEL[b].replace(' days', 'd')} tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => (v / 1e6).toFixed(1) + 'm'} tick={{ fontSize: 12 }} width={44} />
              <Tooltip formatter={(v) => money(v, 0)} labelFormatter={(b) => BUCKET_LABEL[b]} />
              <Bar dataKey="amount" name="Principal" radius={[6, 6, 0, 0]}>
                {data.buckets.map((b) => <Cell key={b.bucket} fill={BUCKET_COLORS[b.bucket]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card table-card">
          <div className="toolbar"><b>Branch performance</b></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Branch</th><th className="num">Loans</th><th className="num">Portfolio</th><th className="num">PAR30</th><th>Health</th></tr></thead>
              <tbody>
                {data.byBranch.sort((a, b) => b.portfolio - a.portfolio).map((b) => (
                  <tr key={b.branch}>
                    <td className="strong">{b.branch}</td>
                    <td className="num">{b.loans}</td>
                    <td className="num">{money(b.portfolio, 0)}</td>
                    <td className="num">{pct(b.par30Pct)}</td>
                    <td><Badge color={b.par30Pct < 3 ? 'green' : b.par30Pct < 8 ? 'amber' : 'red'}>{b.par30Pct < 3 ? 'Healthy' : b.par30Pct < 8 ? 'Watch' : 'At risk'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
