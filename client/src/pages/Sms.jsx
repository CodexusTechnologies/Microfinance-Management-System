import { useApi, PageHead, Badge, Loading } from '../components/ui';
import { datetime } from '../format';

const LANG = { si: 'Sinhala', ta: 'Tamil', en: 'English' };

export default function Sms() {
  const { data } = useApi('/admin/notifications');
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="SMS outbox" subtitle="Disbursement and payment receipts sent automatically in each client’s own language through your SMS gateway." />
      <div className="card table-card">
        <div className="table-wrap"><table>
          <thead><tr><th>Time</th><th>Client</th><th>Language</th><th>Message</th><th>Status</th></tr></thead>
          <tbody>
            {data.map((n) => (
              <tr key={n.id}>
                <td className="small">{datetime(n.created_at)}</td>
                <td>{n.first_name} {n.last_name}<div className="muted small">{n.phone}</div></td>
                <td><Badge color="teal">{LANG[n.language]}</Badge></td>
                <td style={{ maxWidth: 560 }}>{n.message}</td>
                <td><Badge>{n.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>
    </>
  );
}
