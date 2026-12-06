import { useState } from 'react';
import { Plus, Phone, MapPin } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Loading, Modal, Field, Alert, Badge } from '../components/ui';
import { DISTRICTS, PROVINCES, date } from '../format';

export default function Branches() {
  const { data, reload } = useApi('/admin/branches');
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');
  const save = async () => {
    try { await api('/admin/branches', { method: 'POST', body: f }); setF(null); reload(); } catch (e) { setErr(e.message); }
  };
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Branches" subtitle="Your branch network across the island. Staff see only the data of their own branch.">
        <button className="btn primary" onClick={() => setF({})}><Plus /> New branch</button>
      </PageHead>
      <div className="grid g3">
        {data.map((b) => (
          <div key={b.id} className="card">
            <h3>{b.name} <Badge color="blue">{b.code}</Badge></h3>
            <div className="muted small"><MapPin size={12} /> {b.address}, {b.district} District, {b.province} Province</div>
            <div className="muted small"><Phone size={12} /> {b.phone} · opened {date(b.opened_on)}</div>
            <div className="grid g4 mt" style={{ gap: 8 }}>
              <div><div className="muted small">Clients</div><b style={{ fontSize: 18 }}>{b.clients}</b></div>
              <div><div className="muted small">Centers</div><b style={{ fontSize: 18 }}>{b.centers}</b></div>
              <div><div className="muted small">Loans</div><b style={{ fontSize: 18 }}>{b.active_loans}</b></div>
              <div><div className="muted small">Staff</div><b style={{ fontSize: 18 }}>{b.staff}</b></div>
            </div>
          </div>
        ))}
      </div>
      {f && (
        <Modal title="New branch" onClose={() => setF(null)} footer={<button className="btn primary" onClick={save}>Save</button>}>
          {err && <div className="mb"><Alert type="error">{err}</Alert></div>}
          <div className="form-grid">
            <Field label="Branch name"><input value={f.name || ''} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="District"><select value={f.district || ''} onChange={(e) => setF({ ...f, district: e.target.value })}><option value="">Select</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select></Field>
            <Field label="Province"><select value={f.province || ''} onChange={(e) => setF({ ...f, province: e.target.value })}><option value="">Select</option>{PROVINCES.map((d) => <option key={d}>{d}</option>)}</select></Field>
            <Field label="Address" full><input value={f.address || ''} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
            <Field label="Phone"><input value={f.phone || ''} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="Opened on"><input type="date" value={f.opened_on || ''} onChange={(e) => setF({ ...f, opened_on: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
