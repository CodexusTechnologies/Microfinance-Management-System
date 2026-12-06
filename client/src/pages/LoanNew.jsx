import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send, ShieldCheck, ShieldX } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Field, Alert, Badge } from '../components/ui';
import { money, FREQ } from '../format';

export default function LoanNew() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const clients = useApi('/clients');
  const products = useApi('/products');
  const [f, setF] = useState({ client_id: params.get('client') || '', product_id: '', amount: '', term: '', purpose: '' });
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const product = (products.data || []).find((p) => String(p.id) === String(f.product_id));
  const client = (clients.data || []).find((c) => String(c.id) === String(f.client_id));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (product && !f.amount) setF((x) => ({ ...x, amount: product.min_amount * 2, term: product.max_term }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.product_id]);

  useEffect(() => {
    setPreview(null);
    if (!f.client_id || !f.product_id || !f.amount || !f.term) return;
    const h = setTimeout(() => {
      api('/loans/preview', { method: 'POST', body: f }).then(setPreview).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(h);
  }, [f.client_id, f.product_id, f.amount, f.term]);

  const submit = async () => {
    setError('');
    try {
      const r = await api('/loans', { method: 'POST', body: f });
      nav('/loans/' + r.id);
    } catch (e) { setError(e.message); }
  };

  const ap = preview?.appraisal;
  const q = preview?.quote;
  const scoreColor = ap ? (ap.score >= 75 ? 'var(--green)' : ap.score >= 60 ? 'var(--teal)' : ap.score >= 45 ? 'var(--amber)' : 'var(--red)') : '#ccc';

  return (
    <>
      <PageHead title="New loan application" subtitle="Affordability, over indebtedness and pricing compliance are checked live as you type." />
      <div className="grid g3">
        <div className="card span2">
          <h3>Application details</h3>
          {error && <div className="mb"><Alert type="error">{error}</Alert></div>}
          <div className="form-grid">
            <Field label="Client" full>
              <select value={f.client_id} onChange={set('client_id')}>
                <option value="">Select a client</option>
                {(clients.data || []).map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name} · {c.nic} · {c.branch_name}</option>)}
              </select>
            </Field>
            <Field label="Loan product" full>
              <select value={f.product_id} onChange={(e) => setF({ ...f, product_id: e.target.value, amount: '', term: '' })}>
                <option value="">Select a product</option>
                {(products.data || []).filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.name} · {p.interest_method.toLowerCase()} {p.annual_rate}% · {FREQ[p.frequency]}</option>)}
              </select>
            </Field>
            <Field label="Amount (Rs.)" hint={product ? `Between ${money(product.min_amount, 0)} and ${money(product.max_amount, 0)}` : ''}>
              <input type="number" value={f.amount} onChange={set('amount')} />
            </Field>
            <Field label="Number of installments" hint={product ? `${product.min_term} to ${product.max_term} ${FREQ[product.frequency].toLowerCase()} installments` : ''}>
              <input type="number" value={f.term} onChange={set('term')} />
            </Field>
            <Field label="Purpose"><input value={f.purpose} onChange={set('purpose')} placeholder="e.g. Buy a sewing machine" /></Field>
            {product?.requires_guarantor ? (
              <>
                <Field label="Guarantor name"><input value={f.guarantor_name || ''} onChange={set('guarantor_name')} /></Field>
                <Field label="Guarantor NIC"><input value={f.guarantor_nic || ''} onChange={set('guarantor_nic')} /></Field>
              </>
            ) : null}
          </div>
          {q && (
            <div className="grid g4 mt">
              <div className="card"><div className="muted small">Installment</div><div className="strong" style={{ fontSize: 20 }}>{money(q.installment)}</div></div>
              <div className="card"><div className="muted small">Total interest</div><div className="strong" style={{ fontSize: 20 }}>{money(q.totalInterest, 0)}</div></div>
              <div className="card"><div className="muted small">Fees deducted</div><div className="strong" style={{ fontSize: 20 }}>{money(q.fees, 0)}</div></div>
              <div className="card"><div className="muted small">Effective annual rate</div><div className="strong" style={{ fontSize: 20, color: q.compliant ? 'var(--green)' : 'var(--red)' }}>{q.effectiveAnnualRate}%</div></div>
            </div>
          )}
          {q && (
            <div className="mt">
              {q.compliant
                ? <Alert type="ok"><b>Pricing compliant.</b> Effective annual rate of {q.effectiveAnnualRate}% including all fees is within the regulatory cap of {q.rateCap}%. Client receives {money(q.netDisbursed)} in hand.</Alert>
                : <Alert type="error"><b>Pricing blocked.</b> Effective annual rate of {q.effectiveAnnualRate}% exceeds the regulatory cap of {q.rateCap}%. Increase the term or choose another product.</Alert>}
            </div>
          )}
          <div className="actions mt" style={{ justifyContent: 'flex-end' }}>
            <button className="btn primary" disabled={!q || !q.compliant} onClick={submit}><Send /> Submit for approval</button>
          </div>
        </div>

        <div className="card">
          <h3>Responsible lending appraisal</h3>
          {!ap ? <p className="muted">Select a client, product, amount and term to see the appraisal.</p> : (
            <>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                <div className="score" style={{ background: scoreColor + '22', color: scoreColor, border: `4px solid ${scoreColor}` }}>{ap.score}</div>
                <div>
                  <div className="muted small">Risk grade</div>
                  <div style={{ fontSize: 26, fontWeight: 800 }}>{ap.grade}</div>
                  <Badge>{ap.recommendation}</Badge>
                </div>
              </div>
              <dl className="kv mt">
                <dt>Monthly income</dt><dd>{money(ap.monthlyIncome, 0)}</dd>
                <dt>Living expenses</dt><dd>{money(ap.monthlyExpenses, 0)}</dd>
                <dt>Other lenders</dt><dd>{money(ap.externalDebtMonthly, 0)}</dd>
                <dt>This loan (monthly)</dt><dd>{money(ap.newInstallmentMonthly, 0)}</dd>
                <dt>Debt service ratio</dt><dd style={{ color: ap.debtServiceRatio > 40 ? 'var(--red)' : 'inherit' }}>{ap.debtServiceRatio}%</dd>
                <dt>Disposable after loan</dt><dd style={{ color: ap.disposableIncome < 0 ? 'var(--red)' : 'var(--green)' }}>{money(ap.disposableIncome, 0)}</dd>
                <dt>Active facilities</dt><dd>{ap.totalActiveFacilities}</dd>
              </dl>
              <div className="mt">
                {ap.flags.length ? (
                  <Alert type="warn"><b>Points for the credit committee</b><ul className="flag-list">{ap.flags.map((x) => <li key={x}>{x}</li>)}</ul></Alert>
                ) : <Alert type="ok">No over indebtedness flags raised.</Alert>}
              </div>
              {client && <p className="small muted mt">{client.first_name} prefers {{ si: 'Sinhala', ta: 'Tamil', en: 'English' }[client.preferred_language]}. The loan agreement and SMS alerts will be issued in this language.</p>}
            </>
          )}
          {q && <div className="mt small muted" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{q.compliant ? <ShieldCheck size={15} color="var(--green)" /> : <ShieldX size={15} color="var(--red)" />} Nominal APR {q.nominalApr}% · Total cost of credit {money(q.totalCost, 0)}</div>}
        </div>
      </div>
    </>
  );
}
