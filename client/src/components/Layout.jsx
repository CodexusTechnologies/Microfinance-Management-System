import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useContext, useEffect, useState } from 'react';
import {
  LayoutDashboard, Users, Network, Landmark, FilePlus2, ClipboardList, PiggyBank, AlarmClock, Package, Calculator,
  MessageSquareWarning, BarChart3, ShieldCheck, Building2, UserCog, ScrollText, Settings, LogOut, MessageSquareText, CalendarDays, Menu, X,
} from 'lucide-react';
import { LangContext, LANGS, useT } from '../i18n';
import { AuthContext } from '../App';
import { ROLE } from '../format';

const NAV = [
  { section: 'operations', items: [
    ['/', 'dashboard', LayoutDashboard],
    ['/clients', 'clients', Users],
    ['/centers', 'centers', Network],
    ['/loans/new', 'newLoan', FilePlus2],
    ['/loans', 'loans', Landmark],
    ['/collections', 'collections', ClipboardList],
    ['/savings', 'savings', PiggyBank],
  ] },
  { section: 'portfolio', items: [
    ['/arrears', 'arrears', AlarmClock],
    ['/products', 'products', Package],
    ['/calculator', 'calculator', Calculator],
    ['/reports', 'reports', BarChart3],
  ] },
  { section: 'compliance', items: [
    ['/regulatory', 'regulatory', ShieldCheck],
    ['/complaints', 'complaints', MessageSquareWarning],
    ['/audit', 'audit', ScrollText],
    ['/sms', 'sms', MessageSquareText],
  ] },
  { section: 'administration', items: [
    ['/branches', 'branches', Building2],
    ['/users', 'users', UserCog],
    ['/settings', 'settings', Settings],
  ] },
];

export default function Layout() {
  const t = useT();
  const { lang, setLang } = useContext(LangContext);
  const { user, logout } = useContext(AuthContext);
  const nav = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [location.pathname]);
  const initials = (user?.full_name || '?').split(' ').map((x) => x[0]).slice(0, 2).join('');
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const todayShort = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className={'shell' + (menu ? ' menu-open' : '')}>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <aside className="sidebar">
        <div className="brand">
          <button className="btn ghost close-menu" aria-label="Close menu" onClick={() => setMenu(false)}><X /></button>
          <img src="/codexus_logo_light.png" alt="Codexus Technologies" />
          <div className="product">Microfinance Management System</div>
        </div>
        <nav className="nav">
          {NAV.map((g) => (
            <div key={g.section}>
              <div className="nav-section">{t(g.section)}</div>
              {g.items.map(([to, key, Icon]) => (
                <NavLink key={to} to={to} end={to === '/' || to === '/loans'}>
                  <Icon /> {t(key)}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="main">
        <header className="topbar no-print">
          <div className="ctx">
            <button className="btn ghost menu-btn" aria-label="Open menu" onClick={() => setMenu(true)}><Menu /></button>
            <img className="topbar-mark" src="/codexus_mark.png" alt="Codexus" />
            <CalendarDays size={17} className="ctx-icon" />
            <span className="date-long">Business date: <b>{today}</b></span>
            <span className="date-short"><b>{todayShort}</b></span>
            {user?.branch_name ? <span className="badge b-blue branch-badge">{user.branch_name} Branch</span> : <span className="badge b-teal branch-badge">Head Office</span>}
          </div>
          <div className="right">
            <div className="lang-switch">
              {LANGS.map((l) => (
                <button key={l.code} className={lang === l.code ? 'on' : ''} onClick={() => setLang(l.code)}>{l.label}</button>
              ))}
            </div>
            <div className="avatar">{initials}</div>
            <div className="who">
              <b>{user?.full_name}</b>
              <span>{ROLE[user?.role]}</span>
            </div>
            <button className="btn ghost" title={t('signOut')} onClick={() => { logout(); nav('/login'); }}><LogOut /></button>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
