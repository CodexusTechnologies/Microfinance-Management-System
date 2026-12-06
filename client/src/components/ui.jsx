import { useEffect, useState, useCallback } from 'react';
import { X, AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { api } from '../api';

export function useApi(path, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(() => {
    if (!path) return;
    setLoading(true);
    api(path)
      .then((d) => { setData(d); setError(null); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  useEffect(load, [load]);
  return { data, error, loading, reload: load, setData };
}

export function PageHead({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}

export function Stat({ label, value, sub, icon: Icon, hero }) {
  return (
    <div className={'card stat' + (hero ? ' hero' : '')}>
      {Icon && <div className="icon"><Icon size={19} /></div>}
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {sub && <div className="sub">{sub}</div>}
    </div>
  );
}

const STATUS_COLOR = {
  ACTIVE: 'green', VERIFIED: 'green', RESOLVED: 'green', PAID: 'green', APPROVED: 'teal', APPROVE: 'green', CURRENT: 'green', DEPOSIT: 'green', SENT: 'green',
  SUBMITTED: 'blue', OPEN: 'blue', DUE: 'gray', QUEUED: 'blue', PENDING: 'amber', PARTIAL: 'amber', INVESTIGATING: 'amber', REVIEW: 'amber', LATE: 'amber', WITHDRAWAL: 'amber',
  REJECTED: 'red', WRITTEN_OFF: 'red', ESCALATED: 'red', BLACKLISTED: 'red', HIGH: 'red', 'DECLINE OR REDUCE': 'red', CLOSED: 'gray', INACTIVE: 'gray', MEDIUM: 'amber', LOW: 'gray',
};

export function Badge({ children, color }) {
  const c = color || STATUS_COLOR[children] || 'gray';
  return <span className={`badge b-${c}`}>{String(children).replace(/_/g, ' ')}</span>;
}

export function Alert({ type = 'info', children }) {
  const Icon = { error: AlertCircle, ok: CheckCircle2, warn: TriangleAlert, info: Info }[type];
  return <div className={`alert ${type}`}><Icon />{<div>{children}</div>}</div>;
}

export function Modal({ title, onClose, children, footer, width }) {
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={width ? { width: `min(${width}px, 100%)` } : undefined}>
        <div className="mh">
          <h2>{title}</h2>
          <button className="btn ghost" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <div className="mb2">{children}</div>
        {footer && <div className="mf">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, hint, children, full }) {
  return (
    <div className={'field' + (full ? ' full' : '')}>
      <label>{label}</label>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export function Loading() {
  return <div className="empty">Loading…</div>;
}

export function Empty({ children = 'Nothing to show yet.' }) {
  return <div className="empty">{children}</div>;
}

export function Progress({ value }) {
  return <div className="progress"><div style={{ width: Math.max(0, Math.min(100, value)) + '%' }} /></div>;
}
