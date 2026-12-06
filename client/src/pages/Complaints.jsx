import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Badge, Loading, Modal, Field, Alert, Stat } from '../components/ui';
import { date } from '../format';

const CATS = ['HARASSMENT', 'DISCLOSURE', 'RECOVERY_CONDUCT', 'OVERCHARGING', 'SERVICE', 'DATA_PRIVACY', 'OTHER'];

export default function Complaints() {
  const { data, reload } = useApi('/complaints');
  const clients = useApi('/clients');
  const [f, setF] = useState(null);
  const [upd, setUpd] = useState(null);
  const [err, setErr] = useState('');

  const create = async () => {
    try { await api('/complaints', { method: 'POST', body: f }); setF(null); reload(); } catch (e) { setErr(e.message); }
  };
  const update = async () => {
    try { await api('/complaints/' + upd.id, { method: 'PUT', body: upd }); setUpd(null); reload(); } catch (e) { setErr(e.message); }
  };

  if (!data) return <Loading />;
  const open = data.filter((c) => c.status !== 'RESOLVED');
  const resolved = data.filter((c) => c.status === 'RESOLVED');
  const avg = resolved.length ? (resolved.reduce((s, c) => s + c.age_days, 0) / resolved.length).toFixed(1) : '0';

  return (
    <>
      <PageHead title="Complaints register" subtitle="A formal grievance process for every client, as required under the new microfinance law.">
        <button className="btn primary" onClick={() => { setErr(''); setF({ category: 'SERVICE', channel: 'WALK_IN' }); }}><Plus /> Log complaint</button>
      </PageHead>
      <div className="grid g4 mb">
        <Stat hero label="Open complaints" value={open.length} sub="Awaiting resolution" />
        <Stat label="High priority" value={open.filter((c) => c.priority === 'HIGH').length} sub="Harassment and recovery conduct" />
        <Stat label="Resolved" value={resolved.length} sub="All time" />
        <Stat label="Average resolution" value={`${avg} days`} sub="From receipt to closure" />
      </div>
      <div className="card table-card">
        <div className="table-wrap"><table>
          <thead><tr><th>Reference</th><th>Client</th><th>Category</th><th>Description</th><th>Priority</th><th>Age</th><th>Status</th><th /></tr></thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id}>
                <td className="strong">{c.ref_no}<div className="muted small">{date(c.received_on)} · {c.channel.replace('_', ' ').toLowerCase()}</div></td>
                <td>{c.first_name} {c.last_name}<div className="muted small">{c.branch_name}</div></td>
                <td><Badge color="blue">{c.category}</Badge></td>
                <td style={{ maxWidth: 360 }} className="small">{c.description}{c.resolution && <div className="muted">Outcome: {c.resolution}</div>}</td>
                <td><Badge>{c.priority}</Badge></td>
                <td>{c.age_days} days</td>
                <td><Badge>{c.status}</Badge></td>
                <td><button className="btn sm" onClick={() => { setErr(''); setUpd(c); }}>Update</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
      {f && (
        <Modal title="Log a complaint" onClose={() => setF(null)} footer={<button className="btn primary" onClick={create}>Save</button>}>
          {err && <div className="mb"><Alert type="error">{err}</Alert></div>}
          <div className="form-grid">
            <Field label="Client" full><select value={f.client_id || ''} onChange={(e) => setF({ ...f, client_id: e.target.value })}><option value="">Select</option>{(clients.data || []).map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name} · {c.nic}</option>)}</select></Field>
            <Field label="Category"><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATS.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}</select></Field>
            <Field label="Channel"><select value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })}>{['WALK_IN', 'HOTLINE', 'CENTER_MEETING', 'LETTER', 'EMAIL'].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Priority"><select value={f.priority || ''} onChange={(e) => setF({ ...f, priority: e.target.value })}><option value="">Automatic</option><option>LOW</option><option>MEDIUM</option><option>HIGH</option></select></Field>
            <Field label="Description" full><textarea rows={4} value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      {upd && (
        <Modal title={`Update ${upd.ref_no}`} onClose={() => setUpd(null)} footer={<button className="btn primary" onClick={update}>Save</button>}>
          {err && <div className="mb"><Alert type="error">{err}</Alert></div>}
          <div className="form-grid">
            <Field label="Status"><select value={upd.status} onChange={(e) => setUpd({ ...upd, status: e.target.value })}>{['OPEN', 'INVESTIGATING', 'ESCALATED', 'RESOLVED'].map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Resolution" full><textarea rows={4} value={upd.resolution || ''} onChange={(e) => setUpd({ ...upd, resolution: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
