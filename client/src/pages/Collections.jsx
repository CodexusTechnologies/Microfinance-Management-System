import { useEffect, useState } from 'react';
import { Printer, CheckCheck } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Field, Alert, Badge, Empty } from '../components/ui';
import { money, date } from '../format';

export default function Collections() {
  const centers = useApi('/admin/centers');
  const [center, setCenter] = useState('');
  const [day, setDay] = useState(new Date().toISOString().slice(0, 10));
  const sheet = useApi(center ? `/loans/collections/sheet?center_id=${center}&date=${day}` : null, [center, day]);
  const [amounts, setAmounts] = useState({});
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (centers.data?.length && !center) setCenter(String(centers.data[0].id));
  }, [centers.data, center]);

  useEffect(() => {
    if (sheet.data) setAmounts(Object.fromEntries(sheet.data.rows.map((r) => [r.id, r.due_today])));
  }, [sheet.data]);

  const total = Object.values(amounts).reduce((s, v) => s + (Number(v) || 0), 0);

  const post = async () => {
    try {
      const entries = Object.entries(amounts).map(([loan_id, amount]) => ({ loan_id, amount: Number(amount) }));
      const r = await api('/loans/collections/post', { method: 'POST', body: { entries, date: day, center_id: center } });
      setMsg({ type: 'ok', text: `${r.posted} payments posted with individual receipts. SMS receipts are queued.` });
      sheet.reload();
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  const s = sheet.data;
  return (
    <>
      <PageHead title="Center collection sheet" subtitle="Print before the meeting, collect at the center, then post every payment in one step.">
        <button className="btn" onClick={() => window.print()}><Printer /> Print sheet</button>
        <button className="btn primary" disabled={!s?.rows.length} onClick={post}><CheckCheck /> Post {money(total, 0)}</button>
      </PageHead>
      <div className="card mb no-print">
        <div className="form-grid">
          <Field label="Center">
            <select value={center} onChange={(e) => setCenter(e.target.value)}>
              {(centers.data || []).map((c) => <option key={c.id} value={c.id}>{c.name} · {c.branch_name} · {c.meeting_day}</option>)}
            </select>
          </Field>
          <Field label="Meeting date"><input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></Field>
          {s && <Field label="Credit officer"><input disabled value={s.center.officer_name || ''} /></Field>}
        </div>
      </div>
      {msg && <div className="mb"><Alert type={msg.type}>{msg.text}</Alert></div>}
      {s && (
        <div className="card table-card">
          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <b>{s.center.name}, {s.center.branch_name} branch · {date(s.date)}</b>
            <span>Total due <b>{money(s.total_due)}</b></span>
          </div>
          {!s.rows.length ? <Empty>No active loans at this center.</Empty> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Group</th><th>Member</th><th>Loan</th><th className="num">Installment</th><th className="num">Arrears</th><th className="num">Due today</th><th className="num" style={{ width: 150 }}>Collected</th><th>Signature</th></tr></thead>
              <tbody>
                {s.rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.group_name}</td>
                    <td className="strong">{r.first_name} {r.last_name}<div className="muted small">{r.client_no}</div></td>
                    <td>{r.loan_no}</td>
                    <td className="num">{money(r.installment_amount)}</td>
                    <td className="num">{r.arrears ? <Badge color="red">{money(r.arrears)}</Badge> : ''}</td>
                    <td className="num strong">{money(r.due_today)}</td>
                    <td className="num"><input type="number" style={{ textAlign: 'right' }} value={amounts[r.id] ?? ''} onChange={(e) => setAmounts({ ...amounts, [r.id]: e.target.value })} /></td>
                    <td style={{ borderBottom: '1px dashed #ccd' }}></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </div>
      )}
    </>
  );
}
