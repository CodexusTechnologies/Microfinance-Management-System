import { useContext, useState } from 'react';
import { Plus, MapPin, Clock } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Modal, Field, Alert, Loading, Badge } from '../components/ui';
import { AuthContext } from '../App';
import { date } from '../format';

export default function Centers() {
  const { user } = useContext(AuthContext);
  const { data, reload } = useApi('/admin/centers');
  const branches = useApi('/admin/branches');
  const users = useApi('/admin/users');
  const [sel, setSel] = useState(null);
  const groups = useApi(sel ? `/admin/groups?center_id=${sel}` : null, [sel]);
  const members = useApi(sel ? `/clients?center_id=${sel}` : null, [sel]);
  const [show, setShow] = useState(null);
  const [f, setF] = useState({});
  const [err, setErr] = useState('');

  const save = async () => {
    try {
      if (show === 'center') await api('/admin/centers', { method: 'POST', body: f });
      else await api('/admin/groups', { method: 'POST', body: { ...f, center_id: sel } });
      setShow(null); setF({}); reload(); groups.reload();
    } catch (e) { setErr(e.message); }
  };

  return (
    <>
      <PageHead title="Centers and groups" subtitle="Village level centers meet weekly with their credit officer. Members form joint liability groups of five.">
        <button className="btn primary" onClick={() => { setF({ branch_id: user.branch_id || '' }); setShow('center'); }}><Plus /> New center</button>
      </PageHead>
      {!data ? <Loading /> : (
        <div className="grid g3">
          {data.map((c) => (
            <div key={c.id} className="card" style={{ cursor: 'pointer', outline: sel === c.id ? '2px solid var(--navy)' : 'none' }} onClick={() => setSel(c.id)}>
              <h3>{c.name} <Badge color="blue">{c.code}</Badge></h3>
              <div className="muted small" style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <span><MapPin size={13} /> {c.village}, {c.branch_name}</span>
                <span><Clock size={13} /> {c.meeting_day} {c.meeting_time}</span>
              </div>
              <div className="grid g3 mt" style={{ gap: 8 }}>
                <div><div className="muted small">Members</div><b style={{ fontSize: 18 }}>{c.members}</b></div>
                <div><div className="muted small">Groups</div><b style={{ fontSize: 18 }}>{c.groups_count}</b></div>
                <div><div className="muted small">Officer</div><b className="small">{c.officer_name}</b></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {sel && (
        <div className="grid g2 mt">
          <div className="card table-card">
            <div className="toolbar" style={{ justifyContent: 'space-between' }}><b>Groups</b><button className="btn sm" onClick={() => { setF({}); setShow('group'); }}><Plus /> Add group</button></div>
            <div className="table-wrap"><table><thead><tr><th>Group</th><th className="num">Members</th><th>Formed</th></tr></thead>
              <tbody>{(groups.data || []).map((g) => <tr key={g.id}><td className="strong">{g.name}</td><td className="num">{g.members}</td><td>{date(g.formed_on)}</td></tr>)}</tbody></table></div>
          </div>
          <div className="card table-card">
            <div className="toolbar"><b>Members</b></div>
            <div className="table-wrap"><table><thead><tr><th>Name</th><th>Group</th><th>Loans</th></tr></thead>
              <tbody>{(members.data || []).map((m) => <tr key={m.id}><td>{m.first_name} {m.last_name}<div className="muted small">{m.nic}</div></td><td>{m.group_name}</td><td>{m.active_loans ? <Badge color="blue">Active</Badge> : ''}</td></tr>)}</tbody></table></div>
          </div>
        </div>
      )}

      {show && (
        <Modal title={show === 'center' ? 'New center' : 'New group'} onClose={() => setShow(null)} footer={<button className="btn primary" onClick={save}>Save</button>}>
          {err && <Alert type="error">{err}</Alert>}
          <div className="form-grid">
            <Field label="Name"><input value={f.name || ''} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            {show === 'center' && <>
              <Field label="Branch"><select value={f.branch_id || ''} onChange={(e) => setF({ ...f, branch_id: e.target.value })}><option value="">Select</option>{(branches.data || []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
              <Field label="Village"><input value={f.village || ''} onChange={(e) => setF({ ...f, village: e.target.value })} /></Field>
              <Field label="GN division"><input value={f.gn_division || ''} onChange={(e) => setF({ ...f, gn_division: e.target.value })} /></Field>
              <Field label="Meeting day"><select value={f.meeting_day || ''} onChange={(e) => setF({ ...f, meeting_day: e.target.value })}><option value="">Select</option>{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => <option key={d}>{d}</option>)}</select></Field>
              <Field label="Meeting time"><input type="time" value={f.meeting_time || ''} onChange={(e) => setF({ ...f, meeting_time: e.target.value })} /></Field>
              <Field label="Credit officer"><select value={f.officer_id || ''} onChange={(e) => setF({ ...f, officer_id: e.target.value })}><option value="">Select</option>{(users.data || []).filter((u) => u.role === 'OFFICER').map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.branch_name})</option>)}</select></Field>
            </>}
            {show === 'group' && <Field label="Formed on"><input type="date" value={f.formed_on || ''} onChange={(e) => setF({ ...f, formed_on: e.target.value })} /></Field>}
          </div>
        </Modal>
      )}
    </>
  );
}
