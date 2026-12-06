import { createContext, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api, getToken } from './api';
import { LangContext } from './i18n';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import ClientDetail from './pages/ClientDetail';
import Centers from './pages/Centers';
import Loans from './pages/Loans';
import LoanNew from './pages/LoanNew';
import LoanDetail from './pages/LoanDetail';
import Collections from './pages/Collections';
import Savings from './pages/Savings';
import Arrears from './pages/Arrears';
import Products from './pages/Products';
import CalculatorPage from './pages/Calculator';
import Reports from './pages/Reports';
import Regulatory from './pages/Regulatory';
import Complaints from './pages/Complaints';
import Audit from './pages/Audit';
import Sms from './pages/Sms';
import Branches from './pages/Branches';
import UsersPage from './pages/Users';
import SettingsPage from './pages/Settings';

export const AuthContext = createContext({ user: null });

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState(localStorage.getItem('mms_lang') || 'en');
  const setLang = (l) => { localStorage.setItem('mms_lang', l); setLangState(l); };

  useEffect(() => {
    if (!getToken()) { setReady(true); return; }
    api('/auth/me').then(setUser).catch(() => {}).finally(() => setReady(true));
  }, []);

  const login = (token, u) => { localStorage.setItem('mms_token', token); setUser(u); };
  const logout = () => { localStorage.removeItem('mms_token'); setUser(null); };

  if (!ready) return null;

  return (
    <LangContext.Provider value={{ lang, setLang }}>
      <AuthContext.Provider value={{ user, login, logout }}>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
          <Route element={user ? <Layout /> : <Navigate to="/login" />}>
            <Route index element={<Dashboard />} />
            <Route path="clients" element={<Clients />} />
            <Route path="clients/:id" element={<ClientDetail />} />
            <Route path="centers" element={<Centers />} />
            <Route path="loans" element={<Loans />} />
            <Route path="loans/new" element={<LoanNew />} />
            <Route path="loans/:id" element={<LoanDetail />} />
            <Route path="collections" element={<Collections />} />
            <Route path="savings" element={<Savings />} />
            <Route path="arrears" element={<Arrears />} />
            <Route path="products" element={<Products />} />
            <Route path="calculator" element={<CalculatorPage />} />
            <Route path="reports" element={<Reports />} />
            <Route path="regulatory" element={<Regulatory />} />
            <Route path="complaints" element={<Complaints />} />
            <Route path="audit" element={<Audit />} />
            <Route path="sms" element={<Sms />} />
            <Route path="branches" element={<Branches />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Route>
        </Routes>
      </AuthContext.Provider>
    </LangContext.Provider>
  );
}
