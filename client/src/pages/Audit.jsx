import { useApi, PageHead, Badge, Loading } from '../components/ui';
import { ROLE, datetime } from '../format';

const COLOR = { LOGIN: 'gray', CREATE: 'blue', UPDATE: 'amber', APPROVE: 'green', REJECT: 'red', DISBURSE: 'teal', REPAYMENT: 'green', WRITE_OFF: 'red', END_OF_DAY: 'blue', COLLECTION_SHEET: 'teal' };

export default function Audit() {
  const { data } = useApi('/admin/audit?limit=300');
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Audit trail" subtitle="Every sign in, change, approval and payment is recorded with user, time and network address. Records cannot be edited." />
      <div className="card table-card">
        <div className="table-wrap"><table>
          <thead><tr><th>When</th><th>User</th><th>Action</th><th>Record</th><th>Details</th><th>IP</th></tr></thead>
          <tbody>
            {data.map((a) => (
              <tr key={a.id}>
                <td className="small">{datetime(a.created_at)}</td>
                <td>{a.user_name || 'System'}<div className="muted small">{ROLE[a.role]}</div></td>
                <td><Badge color={COLOR[a.action] || 'gray'}>{a.action}</Badge></td>
                <td>{a.entity} {a.entity_id ? `#${a.entity_id}` : ''}</td>
                <td className="small muted" style={{ maxWidth: 420, wordBreak: 'break-word' }}>{a.details}</td>
                <td className="small">{a.ip}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </>
  );
}
