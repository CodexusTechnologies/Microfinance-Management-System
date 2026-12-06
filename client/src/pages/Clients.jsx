import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, UserPlus, BadgeCheck } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Badge, Modal, Field, Alert, Loading } from '../components/ui';
import { money, DISTRICTS } from '../format';
import { AuthContext } from '../App';
import { useT } from '../i18n';

export function ClientForm({ initial, onClose, onSaved }) {
  const { user } = useContext(AuthContext);
  const branches = useApi('/admin/branches');
  const [f, setF] = useState(initial || { branch_id: user.branch_id || '', preferred_language: 'si', kyc_status: 'PENDING', samurdhi_beneficiary: 0 });
  const centers = useApi(f.branch_id ? `/admin/centers?branch_id=${f.branch_id}` : null, [f.branch_id]);
  const groups = useApi(f.center_id ? `/admin/groups?center_id=${f.center_id}` : null, [f.center_id]);
  const [nic, setNic] = useState(null);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value });

  useEffect(() => {
    if (!f.nic || f.nic.length < 10 || initial) { setNic(null); return; }
    api('/clients/nic/' + encodeURIComponent(f.nic)).then(setNic).catch(() => {});
  }, [f.nic, initial]);

  const save = async () => {
    setError('');
    try {
      const r = initial ? await api('/clients/' + initial.id, { method: 'PUT', body: f }) : await api('/clients', { method: 'POST', body: f });
      onSaved(r);
    } catch (e) { setError(e.message); }
  };

  return (
    <Modal title={initial ? 'Edit client' : 'Register new client'} onClose={onClose} width={940}
      footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Save client</button></>}>
      {error && <div className="mb"><Alert type="error">{error}</Alert></div>}
      <div className="form-grid">
        <Field label="National Identity Card number" hint="Old 9 digit with V or X, or new 12 digit">
          <input value={f.nic || ''} onChange={set('nic')} disabled={!!initial} placeholder="e.g. 198756401234" />
        </Field>
        <div className="field full" style={{ gridColumn: 'span 2' }}>
          <label>&nbsp;</label>
          {nic && nic.valid && !nic.existingClient && <Alert type="ok">Valid {nic.format.toLowerCase()} format NIC. Date of birth {nic.dob}, age {nic.age}, {nic.gender === 'F' ? 'female' : 'male'}. These are filled automatically.</Alert>}
          {nic && nic.valid && nic.existingClient && <Alert type="warn">This NIC already belongs to {nic.existingClient.first_name} {nic.existingClient.last_name} ({nic.existingClient.client_no}). Duplicate registration is blocked.</Alert>}
          {nic && !nic.valid && <Alert type="error">{nic.error}</Alert>}
        </div>
        <Field label="First name"><input value={f.first_name || ''} onChange={set('first_name')} /></Field>
        <Field label="Last name"><input value={f.last_name || ''} onChange={set('last_name')} /></Field>
        <Field label="Name with initials"><input value={f.name_with_initials || ''} onChange={set('name_with_initials')} /></Field>
        <Field label="Mobile number"><input value={f.phone || ''} onChange={set('phone')} placeholder="07XXXXXXXX" /></Field>
        <Field label="Marital status">
          <select value={f.marital_status || ''} onChange={set('marital_status')}><option value="">Select</option>{['Single', 'Married', 'Widowed', 'Separated'].map((x) => <option key={x}>{x}</option>)}</select>
        </Field>
        <Field label="Preferred language" hint="Used for agreements and SMS">
          <select value={f.preferred_language} onChange={set('preferred_language')}><option value="si">Sinhala</option><option value="ta">Tamil</option><option value="en">English</option></select>
        </Field>
        <Field label="Address" full><input value={f.address || ''} onChange={set('address')} /></Field>
        <Field label="District"><select value={f.district || ''} onChange={set('district')}><option value="">Select</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></Field>
        <Field label="Divisional Secretariat"><input value={f.ds_division || ''} onChange={set('ds_division')} /></Field>
        <Field label="Grama Niladhari division"><input value={f.gn_division || ''} onChange={set('gn_division')} /></Field>
        <Field label="Branch">
          <select value={f.branch_id || ''} onChange={(e) => setF({ ...f, branch_id: e.target.value, center_id: '', group_id: '' })}>
            <option value="">Select</option>{(branches.data || []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <Field label="Center">
          <select value={f.center_id || ''} onChange={(e) => setF({ ...f, center_id: e.target.value, group_id: '' })}>
            <option value="">Individual client</option>{(centers.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Group">
          <select value={f.group_id || ''} onChange={set('group_id')}><option value="">None</option>{(groups.data || []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        </Field>
        <Field label="Business or livelihood"><input value={f.business_type || ''} onChange={set('business_type')} placeholder="e.g. Tailoring" /></Field>
        <Field label="Monthly household income (Rs.)"><input type="number" value={f.monthly_income || ''} onChange={set('monthly_income')} /></Field>
        <Field label="Monthly household expenses (Rs.)"><input type="number" value={f.monthly_expenses || ''} onChange={set('monthly_expenses')} /></Field>
        <Field label="Other lenders monthly repayment (Rs.)" hint="From CRIB report and client declaration"><input type="number" value={f.external_debt_monthly || ''} onChange={set('external_debt_monthly')} /></Field>
        <Field label="Active facilities in CRIB"><input type="number" value={f.crib_active_facilities ?? ''} onChange={set('crib_active_facilities')} /></Field>
        <Field label="CRIB report date"><input type="date" value={f.crib_checked_on || ''} onChange={set('crib_checked_on')} /></Field>
        <Field label="Household size"><input type="number" value={f.household_size || ''} onChange={set('household_size')} /></Field>
        <Field label="KYC status"><select value={f.kyc_status} onChange={set('kyc_status')}><option>PENDING</option><option>VERIFIED</option><option>REJECTED</option></select></Field>
        <Field label="Samurdhi or Aswesuma beneficiary">
          <select value={f.samurdhi_beneficiary ? 1 : 0} onChange={(e) => setF({ ...f, samurdhi_beneficiary: Number(e.target.value) })}><option value={0}>No</option><option value={1}>Yes</option></select>
        </Field>
      </div>
    </Modal>
  );
}

export default function Clients() {
  const t = useT();
  const [q, setQ] = useState('');
  const [show, setShow] = useState(false);
  const nav = useNavigate();
  const { data, reload } = useApi('/clients' + (q ? `?q=${encodeURIComponent(q)}` : ''), [q]);

  return (
    <>
      <PageHead title={t('clients')} subtitle="Every borrower and saver, with NIC verified identity, household cash flow and credit bureau status.">
        <button className="btn primary" onClick={() => setShow(true)}><UserPlus /> Register client</button>
      </PageHead>
      <div className="card table-card">
        <div className="toolbar">
          <div className="search"><Search /><input placeholder="Search by name, NIC, client number or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <span className="muted small">{data ? `${data.length} clients` : ''}</span>
        </div>
        {!data ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Client</th><th>NIC</th><th>Branch and center</th><th>Livelihood</th><th className="num">Monthly income</th><th>KYC</th><th>Loans</th><th>Status</th></tr></thead>
              <tbody>
                {data.map((c) => (
                  <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => nav('/clients/' + c.id)}>
                    <td><Link to={'/clients/' + c.id} className="strong">{c.first_name} {c.last_name}</Link><div className="muted small">{c.client_no} · {c.gender === 'F' ? 'Female' : 'Male'} · {c.phone}</div></td>
                    <td>{c.nic}</td>
                    <td>{c.branch_name}<div className="muted small">{c.center_name || 'Individual'}{c.group_name ? ' · ' + c.group_name : ''}</div></td>
                    <td>{c.business_type}</td>
                    <td className="num">{money(c.monthly_income, 0)}</td>
                    <td>{c.kyc_status === 'VERIFIED' ? <span className="badge b-green"><BadgeCheck size={13} /> Verified</span> : <Badge>{c.kyc_status}</Badge>}</td>
                    <td>{c.active_loans ? <Badge color="blue">{c.active_loans} active</Badge> : <span className="muted">None</span>}</td>
                    <td><Badge>{c.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {show && <ClientForm onClose={() => setShow(false)} onSaved={(r) => { setShow(false); reload(); if (r.id) nav('/clients/' + r.id); }} />}
    </>
  );
}
