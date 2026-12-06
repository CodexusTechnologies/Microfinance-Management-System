import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { api } from '../api';
import { AuthContext } from '../App';
import { Alert, Field } from '../components/ui';

export default function Login() {
  const { login } = useContext(AuthContext);
  const nav = useNavigate();
  const [form, setForm] = useState({ username: 'admin', password: 'Admin@123' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api('/auth/login', { method: 'POST', body: form });
      login(r.token, r.user);
      nav('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <section className="hero">
        <div className="logo-chip"><img src="/codexus_logo_light.png" alt="Codexus Technologies" /></div>
        <div>
          <h1>The microfinance platform built for <span>responsible growth</span>.</h1>
          <p>
            Run every branch, center and borrower from one secure system. Group and individual lending, collection sheets,
            savings, arrears, complaints and regulatory returns, designed around the Microfinance and Credit Regulatory Authority Act of Sri Lanka.
          </p>
          <div className="pills">
            <span>Sinhala, Tamil and English</span>
            <span>Effective rate cap control</span>
            <span>Over indebtedness checks</span>
            <span>PAR and provisioning</span>
            <span>CRIB ready exports</span>
          </div>
        </div>
        <small style={{ opacity: 0.6 }}>© {new Date().getFullYear()} Codexus Technologies. All rights reserved.</small>
        <img className="mark" src="/codexus_mark.png" alt="" />
      </section>
      <section className="panel">
        <form onSubmit={submit}>
          <img className="login-mobile-logo" src="/codexus_logo_light.png" alt="Codexus Technologies" />
          <div>
            <h2>Sign in</h2>
            <p className="muted">Use your staff account to continue.</p>
          </div>
          {error && <Alert type="error">{error}</Alert>}
          <Field label="Username">
            <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoFocus />
          </Field>
          <Field label="Password">
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          <button className="btn primary" disabled={busy} style={{ justifyContent: 'center', padding: 12 }}>
            <LogIn /> {busy ? 'Signing in' : 'Sign in'}
          </button>
          <div className="demo">
            <b>Demo accounts</b><br />
            Administrator: admin / Admin@123<br />
            Branch manager: manager.kurunegala / Manager@123<br />
            Credit officer: officer1.kurunegala / Officer@123<br />
            Cashier: cashier.kurunegala / Cashier@123<br />
            Auditor: auditor / Auditor@123
          </div>
        </form>
      </section>
    </div>
  );
}
