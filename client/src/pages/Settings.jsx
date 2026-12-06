import { useEffect, useState } from 'react';
import { Save, PlayCircle } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Loading, Field, Alert } from '../components/ui';

const GROUPS = [
  ['Institution', [['org_name', 'Institution name'], ['licence_no', 'Licence number'], ['regulator', 'Regulator'], ['currency', 'Currency']]],
  ['Responsible lending policy', [['max_effective_rate', 'Maximum effective annual rate (%)', 'All products and loans are blocked above this rate'], ['max_debt_service_ratio', 'Maximum debt service ratio (%)', 'Share of income that may go to all loan repayments'], ['max_concurrent_lenders', 'Maximum concurrent lenders', 'Including facilities reported by CRIB'], ['max_active_loans_per_client', 'Active loans per client with us']]],
  ['Loan loss provisioning (%)', [['provision_1_30', '1 to 30 days past due'], ['provision_31_90', '31 to 90 days past due'], ['provision_91_180', '91 to 180 days past due'], ['provision_180_plus', 'Over 180 days past due'], ['operating_expense_ratio', 'Operating expense ratio (%)', 'Used for operational self sufficiency']]],
  ['Notifications', [['sms_enabled', 'SMS enabled (1 or 0)'], ['sms_provider', 'SMS gateway']]],
];

export default function SettingsPage() {
  const { data } = useApi('/admin/settings');
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { if (data) setF(data); }, [data]);
  if (!f) return <Loading />;

  const save = async () => {
    try { await api('/admin/settings', { method: 'PUT', body: f }); setMsg({ type: 'ok', text: 'Settings saved and recorded in the audit trail.' }); } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };
  const eod = async () => {
    try { const r = await api('/loans/eod/run', { method: 'POST', body: {} }); setMsg({ type: 'ok', text: `End of day completed for ${r.asOf}. ${r.lateFeesApplied} late fees applied.` }); } catch (e) { setMsg({ type: 'error', text: e.message }); }
  };

  return (
    <>
      <PageHead title="Settings" subtitle="Institution profile, lending policy limits and provisioning rules.">
        <button className="btn" onClick={eod}><PlayCircle /> Run end of day</button>
        <button className="btn primary" onClick={save}><Save /> Save settings</button>
      </PageHead>
      {msg && <div className="mb"><Alert type={msg.type}>{msg.text}</Alert></div>}
      <div className="grid g2">
        {GROUPS.map(([title, fields]) => (
          <div className="card" key={title}>
            <h3>{title}</h3>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              {fields.map(([k, label, hint]) => (
                <Field key={k} label={label} hint={hint}><input value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
