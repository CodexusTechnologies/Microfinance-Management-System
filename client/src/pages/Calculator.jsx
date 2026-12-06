import { useEffect, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import { api } from '../api';
import { PageHead, Field, Alert, Stat } from '../components/ui';
import { money, date } from '../format';

export default function CalculatorPage() {
  const [f, setF] = useState({ amount: 100000, term: 52, annualRate: 20, method: 'FLAT', frequency: 'WEEKLY', processingFeePct: 2, insuranceFeePct: 0.5 });
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    const h = setTimeout(() => {
      api('/products/calculate', { method: 'POST', body: f }).then((x) => { setR(x); setErr(''); }).catch((e) => setErr(e.message));
    }, 200);
    return () => clearTimeout(h);
  }, [f]);

  return (
    <>
      <PageHead title="Loan calculator and cost of credit disclosure" subtitle="Shows clients the real price of a loan. Flat rates look cheap; the effective annual rate tells the truth." />
      <div className="grid g3">
        <div className="card">
          <h3>Loan terms</h3>
          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <Field label="Amount (Rs.)"><input type="number" value={f.amount} onChange={set('amount')} /></Field>
            <Field label="Installments"><input type="number" value={f.term} onChange={set('term')} /></Field>
            <Field label="Nominal rate (%)"><input type="number" value={f.annualRate} onChange={set('annualRate')} /></Field>
            <Field label="Method"><select value={f.method} onChange={set('method')}><option value="FLAT">Flat</option><option value="REDUCING">Reducing balance</option></select></Field>
            <Field label="Frequency"><select value={f.frequency} onChange={set('frequency')}><option value="WEEKLY">Weekly</option><option value="BIWEEKLY">Fortnightly</option><option value="MONTHLY">Monthly</option></select></Field>
            <Field label="Processing fee (%)"><input type="number" value={f.processingFeePct} onChange={set('processingFeePct')} /></Field>
            <Field label="Insurance (%)"><input type="number" value={f.insuranceFeePct} onChange={set('insuranceFeePct')} /></Field>
          </div>
          {err && <div className="mt"><Alert type="error">{err}</Alert></div>}
        </div>
        <div className="span2">
          {r && (
            <>
              <div className="grid g4">
                <Stat hero label="Installment" value={money(r.installment)} sub={`${f.term} installments`} />
                <Stat label="Total interest" value={money(r.totalInterest, 0)} sub={`Fees ${money(r.fees, 0)}`} />
                <Stat label="Nominal APR" value={r.nominalApr + '%'} sub="Annualised, not compounded" />
                <Stat label="Effective annual rate" value={r.effectiveAnnualRate + '%'} sub={`Cap ${r.rateCap}%`} />
              </div>
              <div className="mt">
                {r.compliant
                  ? <Alert type="ok">This loan is within the regulatory cap. The client receives {money(r.netDisbursed)} and repays {money(Number(f.amount) + r.totalInterest)}.</Alert>
                  : <Alert type="error">A {f.annualRate}% {f.method.toLowerCase()} rate with these fees is really {r.effectiveAnnualRate}% per year. That is above the {r.rateCap}% cap, so Codexus MMS will not allow it.</Alert>}
              </div>
              <div className="card mt">
                <h3>Balance and interest over time</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={r.schedule}>
                    <CartesianGrid stroke="#eef0f6" vertical={false} />
                    <XAxis dataKey="seq" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} width={60} />
                    <Tooltip formatter={(v) => money(v)} />
                    <Legend />
                    <Line dataKey="balance" name="Balance" stroke="#020181" strokeWidth={2.5} dot={false} />
                    <Line dataKey="interest" name="Interest part" stroke="#00a7c2" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      </div>
      {r && (
        <div className="card table-card mt">
          <div className="toolbar"><b>Repayment schedule</b></div>
          <div style={{ maxHeight: 420, overflowY: 'auto' }}>
            <div className="table-wrap"><table>
              <thead><tr><th>#</th><th>Due date</th><th className="num">Principal</th><th className="num">Interest</th><th className="num">Installment</th><th className="num">Balance</th></tr></thead>
              <tbody>{r.schedule.map((x) => <tr key={x.seq}><td>{x.seq}</td><td>{date(x.due_date)}</td><td className="num">{money(x.principal)}</td><td className="num">{money(x.interest)}</td><td className="num strong">{money(x.total)}</td><td className="num">{money(x.balance)}</td></tr>)}</tbody>
            </table></div>
          </div>
        </div>
      )}
    </>
  );
}
