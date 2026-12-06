import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Loading, Modal, Field, Alert, Badge } from '../components/ui';
import { ROLE, datetime } from '../format';

const PERMS = [
  ['Register clients and applications', 'MANAGER OFFICER'],
  ['Approve or reject loans', 'MANAGER'],
  ['Disburse loans', 'MANAGER CASHIER'],
  ['Receive payments', 'MANAGER CASHIER OFFICER'],
  ['View audit trail', 'MANAGER AUDITOR'],
  ['Configure products, users and settings', ''],
];

export default function UsersPage() {
  const { data, reload } = useApi('/admin/users');
  const branches = useApi('/admin/branches');
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');
  const save = async () => {
    try {
      if (f.id) await api('/admin/users/' + f.id, { method: 'PUT', body: f });
      else await api('/admin/users', { method: 'POST', body: f });
      setF(null); reload();
    } catch (e) { setErr(e.message); }
  };
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Users and roles" subtitle="Role based access with branch level data scoping and segregation of duties.">
        <button className="btn primary" onClick={() => { setErr(''); setF({ role: 'OFFICER', active: 1 }); }}><UserPlus /> New user</button>
      </PageHead>
      <div className="grid g3">
        <div className="card table-card span2">
          <table>
            <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Branch</th><th>Last sign in</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td className="strong">{u.full_name}<div className="muted small">{u.email}</div></td>
                  <td>{u.username}</td>
                  <td><Badge color="blue">{ROLE[u.role]}</Badge></td>
                  <td>{u.branch_name || 'Head Office'}</td>
                  <td className="small">{u.last_login ? datetime(u.last_login) : 'Never'}</td>
                  <td><Badge>{u.active ? 'ACTIVE' : 'INACTIVE'}</Badge></td>
                  <td><button className="btn sm" onClick={() => { setErr(''); setF(u); }}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Permission matrix</h3>
          <table>
            <thead><tr><th>Action</th>{['MANAGER', 'OFFICER', 'CASHIER', 'AUDITOR'].map((r) => <th key={r} className="small">{ROLE[r].split(' ').pop()}</th>)}</tr></thead>
            <tbody>{PERMS.map(([a, roles]) => <tr key={a}><td className="small">{a}</td>{['MANAGER', 'OFFICER', 'CASHIER', 'AUDITOR'].map((r) => <td key={r}>{roles.includes(r) ? '✓' : ''}</td>)}</tr>)}</tbody>
          </table>
          <p className="small muted mt">Administrators hold every permission. The maker of a loan can never approve it, and the approver can never disburse it.</p>
        </div>
      </div>
      {f && (
        <Modal title={f.id ? 'Edit user' : 'New user'} onClose={() => setF(null)} footer={<button className="btn primary" onClick={save}>Save</button>}>
          {err && <div className="mb"><Alert type="error">{err}</Alert></div>}
          <div className="form-grid">
            <Field label="Full name"><input value={f.full_name || ''} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field>
            <Field label="Username"><input value={f.username || ''} disabled={!!f.id} onChange={(e) => setF({ ...f, username: e.target.value })} /></Field>
            <Field label="Email"><input value={f.email || ''} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Role"><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Branch"><select value={f.branch_id || ''} onChange={(e) => setF({ ...f, branch_id: e.target.value })}><option value="">Head Office</option>{(branches.data || []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
            <Field label={f.id ? 'New password (optional)' : 'Password'}><input type="password" value={f.password || ''} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
            <Field label="Status"><select value={f.active ? 1 : 0} onChange={(e) => setF({ ...f, active: Number(e.target.value) })}><option value={1}>Active</option><option value={0}>Disabled</option></select></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
