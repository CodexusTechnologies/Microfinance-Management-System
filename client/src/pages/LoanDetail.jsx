import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Banknote, HandCoins, Printer } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Badge, Loading, Alert, Modal, Field, Progress, Stat } from '../components/ui';
import { money, date, FREQ } from '../format';

export default function LoanDetail() {
  const { id } = useParams();
  const { data: l, error, reload } = useApi('/loans/' + id, [id]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState(null);
  const [tab, setTab] = useState('schedule');

  if (error) return <Alert type="error">{error}</Alert>;
  if (!l) return <Loading />;

  const act = async (path, body, okText) => {
    setMsg(null);
    try {
      const r = await api(`/loans/${l.id}/${path}`, { method: 'POST', body });
      setModal(null);
      setMsg({ type: 'ok', text: typeof okText === 'function' ? okText(r) : okText });
      reload();
    } catch (e) { setMsg({ type: 'error', text: e.message }); setModal(null); }
  };
  const p = l.position;
  const ap = l.appraisal;

  return (
    <>
      <PageHead title={`Loan ${l.loan_no}`} subtitle={<><Link to={'/clients/' + l.client_id}>{l.first_name} {l.last_name}</Link> · {l.nic} · {l.product_name} · {l.branch_name} branch</>}>
        <Badge>{l.status}</Badge>
        {l.status === 'SUBMITTED' && <>
          <button className="btn" onClick={() => setModal('reject')}><XCircle /> Reject</button>
          <button className="btn primary" onClick={() => act('decision', { decision: 'APPROVE' }, 'Loan approved. It is now ready for disbursement.')}><CheckCircle2 /> Approve</button>
        </>}
        {l.status === 'APPROVED' && <button className="btn primary" onClick={() => act('disburse', {}, 'Loan disbursed and repayment schedule generated. SMS queued to the client.')}><Banknote /> Disburse</button>}
        {l.status === 'ACTIVE' && <button className="btn primary" onClick={() => { setForm({ amount: p?.nextDue?.amount || l.installment_amount, channel: 'CASH' }); setModal('repay'); }}><HandCoins /> Receive payment</button>}
        <button className="btn" onClick={() => window.print()}><Printer /> Print</button>
      </PageHead>
      {msg && <div className="mb"><Alert type={msg.type}>{msg.text}</Alert></div>}

      <div className="grid g4">
        <Stat hero label="Loan amount" value={money(l.amount, 0)} sub={`${l.term} ${FREQ[l.frequency].toLowerCase()} installments of ${money(l.installment_amount)}`} />
        <Stat label="Outstanding" value={p ? money(p.totalOutstanding, 0) : 'Not disbursed'} sub={p ? `Principal ${money(p.principalOutstanding, 0)}` : ''} />
        <Stat label="Arrears" value={p ? money(p.arrears, 0) : '0'} sub={p ? (p.daysPastDue ? `${p.daysPastDue} days past due` : 'Fully up to date') : ''} />
        <Stat label="Pricing" value={`${l.effective_annual_rate}%`} sub={`${l.interest_method.toLowerCase()} ${l.annual_rate}% nominal, effective annual rate inc. fees`} />
      </div>

      {p && (
        <div className="card mt">
          <div className="progress-head">
            <b>Repayment progress</b>
            <span className="muted">{p.installmentsPaid} of {p.installmentsTotal} installments · paid {money(p.totalPaid, 0)}{p.nextDue ? ` · next ${money(p.nextDue.amount)} on ${date(p.nextDue.due_date)}` : ''}</span>
          </div>
          <Progress value={(p.installmentsPaid / p.installmentsTotal) * 100} />
        </div>
      )}

      <div className="tabs mt">
        {[['schedule', 'Repayment schedule'], ['payments', `Payments (${l.repayments.length})`], ['appraisal', 'Appraisal'], ['details', 'Details and approvals']].map(([k, t]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>
        ))}
      </div>

      {tab === 'schedule' && (
        <div className="card table-card">
          {!l.installments.length ? <div className="empty">The schedule is generated at disbursement.</div> : (
            <div className="table-wrap"><table>
              <thead><tr><th>#</th><th>Due date</th><th className="num">Principal</th><th className="num">Interest</th><th className="num">Late fee</th><th className="num">Total due</th><th className="num">Paid</th><th>Status</th></tr></thead>
              <tbody>
                {l.installments.map((i) => {
                  const due = i.principal_due + i.interest_due + i.penalty_due;
                  const paid = i.principal_paid + i.interest_paid + i.penalty_paid;
                  const late = i.status !== 'PAID' && i.due_date < new Date().toISOString().slice(0, 10);
                  return (
                    <tr key={i.id}>
                      <td>{i.seq}</td>
                      <td>{date(i.due_date)}</td>
                      <td className="num">{money(i.principal_due)}</td>
                      <td className="num">{money(i.interest_due)}</td>
                      <td className="num">{i.penalty_due ? money(i.penalty_due) : ''}</td>
                      <td className="num strong">{money(due)}</td>
                      <td className="num">{money(paid)}</td>
                      <td>{late ? <Badge color="red">OVERDUE</Badge> : <Badge>{i.status}</Badge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="card table-card">
          <div className="table-wrap"><table>
            <thead><tr><th>Receipt</th><th>Date</th><th>Channel</th><th className="num">Amount</th><th className="num">Principal</th><th className="num">Interest</th><th className="num">Late fee</th><th>Collected by</th></tr></thead>
            <tbody>
              {l.repayments.map((r) => (
                <tr key={r.id}><td className="strong">{r.receipt_no}</td><td>{date(r.paid_on)}</td><td><Badge color="blue">{r.channel}</Badge></td><td className="num strong">{money(r.amount)}</td><td className="num">{money(r.principal)}</td><td className="num">{money(r.interest)}</td><td className="num">{r.penalty ? money(r.penalty) : ''}</td><td>{r.collector}</td></tr>
              ))}
              {!l.repayments.length && <tr><td colSpan={8} className="empty">No payments yet.</td></tr>}
            </tbody>
          </table></div>
        </div>
      )}

      {tab === 'appraisal' && ap && (
        <div className="grid g2">
          <div className="card">
            <h3>Appraisal at application <Badge>{ap.recommendation}</Badge></h3>
            <dl className="kv">
              <dt>Score and grade</dt><dd>{ap.score} / 100 · Grade {ap.grade}</dd>
              <dt>Monthly income</dt><dd>{money(ap.monthlyIncome, 0)}</dd>
              <dt>Expenses</dt><dd>{money(ap.monthlyExpenses, 0)}</dd>
              <dt>Other lenders</dt><dd>{money(ap.externalDebtMonthly, 0)}</dd>
              <dt>This loan monthly</dt><dd>{money(ap.newInstallmentMonthly, 0)}</dd>
              <dt>Debt service ratio</dt><dd>{ap.debtServiceRatio}%</dd>
              <dt>Disposable income</dt><dd>{money(ap.disposableIncome, 0)}</dd>
              <dt>Active facilities</dt><dd>{ap.totalActiveFacilities}</dd>
            </dl>
          </div>
          <div className="card">
            <h3>Flags</h3>
            {ap.flags.length ? <ul className="flag-list">{ap.flags.map((f) => <li key={f}>{f}</li>)}</ul> : <Alert type="ok">No flags were raised for this application.</Alert>}
          </div>
        </div>
      )}

      {tab === 'details' && (
        <div className="card">
          <dl className="kv">
            <dt>Purpose</dt><dd>{l.purpose}</dd>
            <dt>Credit officer</dt><dd>{l.officer_name}</dd>
            <dt>Applied on</dt><dd>{date(l.applied_on)}</dd>
            <dt>Decision</dt><dd>{l.approved_on ? `${date(l.approved_on)} by ${l.approver_name}` : 'Pending'}</dd>
            {l.rejection_reason && <><dt>Rejection reason</dt><dd>{l.rejection_reason}</dd></>}
            <dt>Disbursed</dt><dd>{l.disbursed_on ? `${date(l.disbursed_on)} by ${l.disburser_name}` : 'Not yet'}</dd>
            <dt>Maturity</dt><dd>{date(l.maturity_on)}</dd>
            <dt>Processing fee</dt><dd>{money(l.processing_fee)}</dd>
            <dt>Insurance premium</dt><dd>{money(l.insurance_fee)}</dd>
            <dt>Guarantor</dt><dd>{l.guarantor_name ? `${l.guarantor_name} (${l.guarantor_nic})` : 'Not required'}</dd>
          </dl>
          <p className="small muted mt">Maker checker controls apply: the officer who created an application cannot approve it, and the approver cannot disburse it.</p>
        </div>
      )}

      {modal === 'repay' && (
        <Modal title="Receive payment" onClose={() => setModal(null)} footer={<><button className="btn" onClick={() => setModal(null)}>Cancel</button><button className="btn primary" onClick={() => act('repay', form, (r) => `Payment posted. Receipt ${r.receipt_no}: principal ${money(r.principal)}, interest ${money(r.interest)}${r.penalty ? ', late fee ' + money(r.penalty) : ''}.${r.closed ? ' Loan fully settled and closed.' : ''}`)}>Post payment</button></>}>
          <div className="form-grid">
            <Field label="Amount (Rs.)" hint={p ? `Outstanding ${money(p.totalOutstanding)}` : ''}><input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label="Channel"><select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}><option>CASH</option><option>CENTER</option><option>BANK</option><option>MOBILE</option></select></Field>
            <Field label="Reference"><input value={form.reference || ''} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Bank slip or mobile ref" /></Field>
          </div>
          <p className="small muted mt">Payments are allocated to late fees first, then interest, then principal, starting with the oldest installment. An SMS receipt is sent in the client’s language.</p>
        </Modal>
      )}
      {modal === 'reject' && (
        <Modal title="Reject application" onClose={() => setModal(null)} footer={<button className="btn danger" onClick={() => act('decision', { decision: 'REJECT', reason: form.reason }, 'Application rejected.')}>Reject</button>}>
          <Field label="Reason"><textarea rows={3} value={form.reason || ''} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
        </Modal>
      )}
    </>
  );
}
