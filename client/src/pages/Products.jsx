import { useState } from 'react';
import { Plus, ShieldCheck, ShieldX, Pencil } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Badge, Loading, Modal, Field, Alert } from '../components/ui';
import { money, FREQ } from '../format';

const EMPTY = { code: '', name: '', description: '', methodology: 'GROUP', interest_method: 'REDUCING', annual_rate: 24, frequency: 'WEEKLY', min_amount: 20000, max_amount: 200000, min_term: 26, max_term: 52, processing_fee_pct: 1, insurance_fee_pct: 0.5, late_fee: 100, grace_days: 3, compulsory_savings: 0, requires_guarantor: 0, active: 1 };

export default function Products() {
  const { data, reload } = useApi('/products');
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');

  const save = async () => {
    setErr('');
    try {
      if (f.id) await api('/products/' + f.id, { method: 'PUT', body: f });
      else await api('/products', { method: 'POST', body: f });
      setF(null); reload();
    } catch (e) { setErr(e.message); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <PageHead title="Loan products" subtitle="Configure pricing, terms and fees. A product can never be saved if its effective annual rate breaches the regulatory cap.">
        <button className="btn primary" onClick={() => { setErr(''); setF(EMPTY); }}><Plus /> New product</button>
      </PageHead>
      {!data ? <Loading /> : (
        <div className="grid g3">
          {data.map((p) => (
            <div key={p.id} className="card">
              <h3>{p.name} <Badge color="blue">{p.code}</Badge></h3>
              <p className="muted small" style={{ minHeight: 36 }}>{p.description}</p>
              <dl className="kv">
                <dt>Methodology</dt><dd>{p.methodology === 'GROUP' ? 'Group lending' : 'Individual lending'}</dd>
                <dt>Interest</dt><dd>{p.annual_rate}% {p.interest_method === 'FLAT' ? 'flat' : 'reducing balance'}</dd>
                <dt>Repayment</dt><dd>{FREQ[p.frequency]}, {p.min_term} to {p.max_term} installments</dd>
                <dt>Amount</dt><dd>{money(p.min_amount, 0)} to {money(p.max_amount, 0)}</dd>
                <dt>Fees</dt><dd>{p.processing_fee_pct}% processing, {p.insurance_fee_pct}% insurance</dd>
                <dt>Late fee</dt><dd>{money(p.late_fee, 0)} after {p.grace_days} days grace</dd>
              </dl>
              <div className="mt" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {p.compliant
                  ? <span className="badge b-green"><ShieldCheck size={13} /> Effective {p.effective_annual_rate}% within {p.rate_cap}% cap</span>
                  : <span className="badge b-red"><ShieldX size={13} /> Effective {p.effective_annual_rate}% breaches cap</span>}
                <button className="btn sm" onClick={() => { setErr(''); setF(p); }}><Pencil /> Edit</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {f && (
        <Modal title={f.id ? 'Edit product' : 'New loan product'} onClose={() => setF(null)} width={900} footer={<button className="btn primary" onClick={save}>Save product</button>}>
          {err && <div className="mb"><Alert type="error">{err}</Alert></div>}
          <div className="form-grid">
            <Field label="Code"><input value={f.code} onChange={set('code')} /></Field>
            <Field label="Name"><input value={f.name} onChange={set('name')} /></Field>
            <Field label="Methodology"><select value={f.methodology} onChange={set('methodology')}><option value="GROUP">Group</option><option value="INDIVIDUAL">Individual</option></select></Field>
            <Field label="Description" full><input value={f.description || ''} onChange={set('description')} /></Field>
            <Field label="Interest method"><select value={f.interest_method} onChange={set('interest_method')}><option value="REDUCING">Reducing balance</option><option value="FLAT">Flat</option></select></Field>
            <Field label="Annual nominal rate (%)"><input type="number" value={f.annual_rate} onChange={set('annual_rate')} /></Field>
            <Field label="Frequency"><select value={f.frequency} onChange={set('frequency')}><option value="WEEKLY">Weekly</option><option value="BIWEEKLY">Fortnightly</option><option value="MONTHLY">Monthly</option></select></Field>
            <Field label="Minimum amount"><input type="number" value={f.min_amount} onChange={set('min_amount')} /></Field>
            <Field label="Maximum amount"><input type="number" value={f.max_amount} onChange={set('max_amount')} /></Field>
            <Field label="Compulsory savings per installment"><input type="number" value={f.compulsory_savings} onChange={set('compulsory_savings')} /></Field>
            <Field label="Minimum installments"><input type="number" value={f.min_term} onChange={set('min_term')} /></Field>
            <Field label="Maximum installments"><input type="number" value={f.max_term} onChange={set('max_term')} /></Field>
            <Field label="Grace days before late fee"><input type="number" value={f.grace_days} onChange={set('grace_days')} /></Field>
            <Field label="Processing fee (%)"><input type="number" value={f.processing_fee_pct} onChange={set('processing_fee_pct')} /></Field>
            <Field label="Insurance premium (%)"><input type="number" value={f.insurance_fee_pct} onChange={set('insurance_fee_pct')} /></Field>
            <Field label="Late fee (Rs.)"><input type="number" value={f.late_fee} onChange={set('late_fee')} /></Field>
            <Field label="Guarantor required"><select value={f.requires_guarantor ? 1 : 0} onChange={(e) => setF({ ...f, requires_guarantor: Number(e.target.value) })}><option value={0}>No</option><option value={1}>Yes</option></select></Field>
            <Field label="Status"><select value={f.active ? 1 : 0} onChange={(e) => setF({ ...f, active: Number(e.target.value) })}><option value={1}>Active</option><option value={0}>Inactive</option></select></Field>
          </div>
          <p className="small muted mt">On save, the engine tests the shortest and the longest term with all fees and rejects the product if either breaches the effective rate cap set in Settings.</p>
        </Modal>
      )}
    </>
  );
}
