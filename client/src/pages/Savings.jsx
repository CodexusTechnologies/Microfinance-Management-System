import { useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { api } from '../api';
import { useApi, PageHead, Badge, Loading, Modal, Field, Alert, Stat } from '../components/ui';
import { money, date, compact } from '../format';

export default function Savings() {
  const { data, reload } = useApi('/savings');
  const [sel, setSel] = useState(null);
  const acc = useApi(sel ? '/savings/' + sel : null, [sel]);
  const [txn, setTxn] = useState(null);
  const [err, setErr] = useState('');

  const post = async () => {
    try {
      await api(`/savings/${sel}/transactions`, { method: 'POST', body: txn });
      setTxn(null); setErr(''); reload(); acc.reload();
    } catch (e) { setErr(e.message); }
  };

  if (!data) return <Loading />;
  const total = data.reduce((s, a) => s + a.balance, 0);
  const comp = data.filter((a) => a.type === 'COMPULSORY').reduce((s, a) => s + a.balance, 0);

  return (
    <>
      <PageHead title="Savings" subtitle="Compulsory savings collected with installments and voluntary savings, with a full passbook for every account." />
      <div className="grid g3 mb">
        <Stat hero label="Total savings balance" value={compact(total)} sub={`${data.length} accounts`} />
        <Stat label="Compulsory savings" value={compact(comp)} sub="Locked while a loan is active" />
        <Stat label="Voluntary and fixed" value={compact(total - comp)} sub="Withdrawable on demand" />
      </div>
      <div className="grid g2">
        <div className="card table-card">
          <div className="toolbar"><b>Accounts</b></div>
          <div className="table-wrap" style={{ maxHeight: 560, overflowY: 'auto' }}>
            <table>
              <thead><tr><th>Account</th><th>Client</th><th>Type</th><th className="num">Balance</th></tr></thead>
              <tbody>
                {data.map((a) => (
                  <tr key={a.id} onClick={() => setSel(a.id)} style={{ cursor: 'pointer', background: sel === a.id ? 'var(--navy-50)' : undefined }}>
                    <td className="strong">{a.account_no}<div className="muted small">Opened {date(a.opened_on)}</div></td>
                    <td>{a.first_name} {a.last_name}<div className="muted small">{a.branch_name}</div></td>
                    <td><Badge color={a.type === 'COMPULSORY' ? 'blue' : 'teal'}>{a.type}</Badge></td>
                    <td className="num strong">{money(a.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card table-card">
          {!acc.data ? <div className="empty">Select an account to open its passbook.</div> : (
            <>
              <div className="toolbar" style={{ justifyContent: 'space-between' }}>
                <div><b>{acc.data.account_no}</b> · {acc.data.first_name} {acc.data.last_name}<div className="muted small">Balance {money(acc.data.balance)} · {acc.data.annual_rate}% per annum</div></div>
                <div className="actions">
                  <button className="btn sm" onClick={() => setTxn({ type: 'DEPOSIT', amount: '' })}><ArrowDownToLine /> Deposit</button>
                  <button className="btn sm" onClick={() => setTxn({ type: 'WITHDRAWAL', amount: '' })}><ArrowUpFromLine /> Withdraw</button>
                </div>
              </div>
              <div style={{ maxHeight: 500, overflowY: 'auto' }}>
                <div className="table-wrap"><table>
                  <thead><tr><th>Date</th><th>Type</th><th>Reference</th><th className="num">Amount</th><th className="num">Balance</th></tr></thead>
                  <tbody>{acc.data.transactions.map((t) => <tr key={t.id}><td>{date(t.txn_date)}</td><td><Badge>{t.type}</Badge></td><td className="muted">{t.reference}</td><td className="num">{money(t.amount)}</td><td className="num strong">{money(t.balance_after)}</td></tr>)}</tbody>
                </table></div>
              </div>
            </>
          )}
        </div>
      </div>
      {txn && (
        <Modal title={txn.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} onClose={() => setTxn(null)} footer={<button className="btn primary" onClick={post}>Post</button>}>
          {err && <div className="mb"><Alert type="error">{err}</Alert></div>}
          <div className="form-grid">
            <Field label="Amount (Rs.)"><input type="number" value={txn.amount} onChange={(e) => setTxn({ ...txn, amount: e.target.value })} /></Field>
            <Field label="Reference"><input value={txn.reference || ''} onChange={(e) => setTxn({ ...txn, reference: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
