import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Pencil, FilePlus2, Phone, MapPin, IdCard } from 'lucide-react';
import { useApi, PageHead, Badge, Loading, Alert, Progress } from '../components/ui';
import { money, date, pct } from '../format';
import { ClientForm } from './Clients';

export default function ClientDetail() {
  const { id } = useParams();
  const { data: c, error, reload } = useApi('/clients/' + id, [id]);
  const [edit, setEdit] = useState(false);
  if (error) return <Alert type="error">{error}</Alert>;
  if (!c) return <Loading />;
  const disposable = c.monthly_income - c.monthly_expenses - c.external_debt_monthly;
  const dsr = c.monthly_income ? (c.external_debt_monthly / c.monthly_income) * 100 : 0;

  return (
    <>
      <PageHead title={`${c.first_name} ${c.last_name}`} subtitle={`${c.client_no} · ${c.branch_name} branch · ${c.center_name || 'Individual client'}${c.group_name ? ' · ' + c.group_name : ''}`}>
        <button className="btn" onClick={() => setEdit(true)}><Pencil /> Edit</button>
        <Link className="btn primary" to={`/loans/new?client=${c.id}`}><FilePlus2 /> New loan</Link>
      </PageHead>

      <div className="grid g3">
        <div className="card">
          <h3>Profile <Badge>{c.status}</Badge></h3>
          <dl className="kv">
            <dt><IdCard size={14} /> NIC</dt><dd>{c.nic}</dd>
            <dt>Date of birth</dt><dd>{date(c.dob)} ({c.age} years)</dd>
            <dt>Gender</dt><dd>{c.gender === 'F' ? 'Female' : 'Male'}</dd>
            <dt>Marital status</dt><dd>{c.marital_status}</dd>
            <dt><Phone size={14} /> Mobile</dt><dd>{c.phone}</dd>
            <dt><MapPin size={14} /> Address</dt><dd>{c.address}</dd>
            <dt>District</dt><dd>{c.district} · GN {c.gn_division}</dd>
            <dt>Language</dt><dd>{{ si: 'Sinhala', ta: 'Tamil', en: 'English' }[c.preferred_language]}</dd>
            <dt>KYC</dt><dd><Badge>{c.kyc_status}</Badge></dd>
          </dl>
        </div>
        <div className="card">
          <h3>Household cash flow</h3>
          <dl className="kv">
            <dt>Livelihood</dt><dd>{c.business_type}</dd>
            <dt>Monthly income</dt><dd>{money(c.monthly_income, 0)}</dd>
            <dt>Monthly expenses</dt><dd>{money(c.monthly_expenses, 0)}</dd>
            <dt>Other lenders</dt><dd>{money(c.external_debt_monthly, 0)} per month</dd>
            <dt>Disposable</dt><dd style={{ color: disposable < 0 ? 'var(--red)' : 'var(--green)' }}>{money(disposable, 0)}</dd>
            <dt>Household size</dt><dd>{c.household_size} ({c.dependents} dependents)</dd>
            <dt>Welfare</dt><dd>{c.samurdhi_beneficiary ? 'Samurdhi or Aswesuma beneficiary' : 'Not a beneficiary'}</dd>
          </dl>
          <div className="mt small muted">External debt service ratio {pct(dsr)}</div>
          <Progress value={dsr * 2} />
        </div>
        <div className="card">
          <h3>Credit bureau</h3>
          <dl className="kv">
            <dt>CRIB checked</dt><dd>{c.crib_checked_on ? date(c.crib_checked_on) : <Badge color="red">Not obtained</Badge>}</dd>
            <dt>Active facilities</dt><dd>{c.crib_active_facilities}</dd>
            <dt>Internal loans</dt><dd>{c.loans.filter((l) => l.status === 'ACTIVE').length} active, {c.loans.length} total</dd>
            <dt>Savings</dt><dd>{money(c.savings.reduce((s, a) => s + a.balance, 0))}</dd>
            <dt>Complaints</dt><dd>{c.complaints.length}</dd>
          </dl>
          {c.crib_active_facilities >= 3 && <div className="mt"><Alert type="warn">Client has three or more facilities with other lenders. Assess carefully for over indebtedness.</Alert></div>}
        </div>
      </div>

      <div className="card table-card mt">
        <div className="toolbar"><b>Loan history</b></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Loan</th><th>Product</th><th className="num">Amount</th><th className="num">Outstanding</th><th>Progress</th><th>Days past due</th><th>Status</th></tr></thead>
          <tbody>
            {c.loans.map((l) => (
              <tr key={l.id}>
                <td><Link to={'/loans/' + l.id} className="strong">{l.loan_no}</Link><div className="muted small">Applied {date(l.applied_on)}</div></td>
                <td>{l.product_name}</td>
                <td className="num">{money(l.amount, 0)}</td>
                <td className="num">{l.position ? money(l.position.totalOutstanding) : ''}</td>
                <td style={{ width: 160 }}>{l.position && <><Progress value={(l.position.installmentsPaid / l.position.installmentsTotal) * 100} /><span className="small muted">{l.position.installmentsPaid} of {l.position.installmentsTotal}</span></>}</td>
                <td>{l.position ? (l.position.daysPastDue ? <Badge color="red">{l.position.daysPastDue} days</Badge> : <Badge color="green">On time</Badge>) : ''}</td>
                <td><Badge>{l.status}</Badge></td>
              </tr>
            ))}
            {!c.loans.length && <tr><td colSpan={7} className="empty">No loans yet.</td></tr>}
          </tbody>
        </table></div>
      </div>
      {edit && <ClientForm initial={c} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); reload(); }} />}
    </>
  );
}
