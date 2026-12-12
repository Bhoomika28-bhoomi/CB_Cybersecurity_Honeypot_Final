import { useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Bell, BarChart3, CreditCard, Receipt, Home, LifeBuoy, LogOut, Menu, Moon, PiggyBank, Search, Sun, User, Wallet, X, Bot } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api, errMsg, fdate, inr } from '../services/api';
import Onboarding from '../components/Onboarding';

const NAV = [
  ['/', 'dashboard', Home], ['/chat', 'chat', Bot], ['/accounts', 'accounts', Wallet], ['/transfer', 'transfer', ArrowLeftRight],
  ['/bills', 'bills', Receipt], ['/cards', 'cards', CreditCard], ['/loans', 'loans', PiggyBank], ['/analytics', 'analytics', BarChart3],
  ['/support', 'support', LifeBuoy], ['/profile', 'profile', User],
] as const;
const FAQ_LINKS = ['UPI limits', 'NEFT vs RTGS', 'Block debit card', 'Fixed deposit', 'Education loan', 'Security tips'];

export default function AppLayout() {
  const { user, setUser, t, theme, toggleTheme, lang, setLang, logout, toast } = useApp();
  const nav = useNavigate();
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const [bell, setBell] = useState(false);
  const unread = user.notifications.filter((n: any) => !n.read).length;

  const results = useMemo(() => {
    const s = q.trim().toLowerCase(); if (s.length < 2) return [];
    const pages = NAV.filter(n => t(n[1]).toLowerCase().includes(s)).map(n => ({ label: t(n[1]), hint: 'Page', to: n[0] as string }));
    const tx = user.transactions.filter((x: any) => (x.desc + x.category).toLowerCase().includes(s)).slice(0, 5).map((x: any) => ({ label: x.desc, hint: `${fdate(x.date)} · ${inr(x.amount)}`, to: '/accounts?q=' + encodeURIComponent(s) }));
    const faq = FAQ_LINKS.filter(f => f.toLowerCase().includes(s)).map(f => ({ label: f, hint: 'Ask Citris Assistant', to: '/chat?ask=' + encodeURIComponent(f) }));
    return [...pages, ...tx, ...faq];
  }, [q, user, t]);
  const go = (to: string) => { nav(to); setQ(''); setOpen(false); };
  const markRead = async () => { setBell(!bell); if (!bell && unread) try { setUser((await api.post('/notifications/read')).data); } catch (e) { toast(errMsg(e), true); } };

  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-30 bg-navy/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-navy to-[#10306e] p-4 text-white transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-gold font-extrabold text-navy">C</div>
            <div className="leading-tight"><div className="font-extrabold">Citris Banking</div><div className="text-xs text-white/60">Customer banking</div></div></div>
          <button className="lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}><X /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {NAV.map(([to, key, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-white text-navy' : 'text-white/75 hover:bg-white/10'}`}>
              <Icon size={18} />{t(key)}</NavLink>))}
        </nav>
        <button onClick={() => { logout(); nav('/login'); }} className="mt-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/75 hover:bg-white/10"><LogOut size={18} />{t('logout')}</button>
        
      </aside>
      <div className="min-w-0 flex-1 lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-card/90 px-4 py-3 backdrop-blur">
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></button>
          <div className="relative max-w-md flex-1">
            <Search size={16} className="absolute left-3 top-3 text-muted" />
            <input className="input pl-9" placeholder={t('search')} value={q} onChange={e => setQ(e.target.value)} aria-label="Search" />
            {q.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-12 max-h-80 overflow-auto rounded-xl border border-line bg-card p-1 shadow-xl">
                {results.length ? results.map((r, i) => <button key={i} onClick={() => go(r.to)} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-app"><div className="truncate text-sm font-semibold">{r.label}</div><div className="text-xs text-muted">{r.hint}</div></button>) : <p className="p-3 text-sm text-muted">No matches. Try "transfer", "rent" or "UPI".</p>}
              </div>)}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <select aria-label="Language" value={lang} onChange={e => setLang(e.target.value as any)} className="input !w-auto !py-2"><option value="en">English</option><option value="kn">ಕನ್ನಡ</option><option value="hi">हिन्दी</option></select>
            <button className="btn-ghost !p-2.5" aria-label="Toggle dark mode" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
            <div className="relative">
              <button className="btn-ghost relative !p-2.5" aria-label="Notifications" onClick={markRead}><Bell size={18} />{unread > 0 && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-red-500 text-[10px] font-bold text-white">{unread}</span>}</button>
              {bell && <div className="absolute right-0 top-12 w-80 max-w-[85vw] rounded-xl border border-line bg-card p-2 shadow-xl">
                <div className="px-2 py-1 text-sm font-extrabold">Notifications</div>
                <div className="max-h-80 overflow-auto">{user.notifications.length ? user.notifications.slice(0, 15).map((n: any) => <div key={n.id} className="rounded-lg px-2 py-2 hover:bg-app"><div className="text-sm font-semibold">{n.title}</div><div className="text-xs text-muted">{n.body}</div><div className="mt-0.5 text-[11px] text-muted">{fdate(n.date)}</div></div>) : <p className="p-3 text-sm text-muted">You're all caught up.</p>}</div></div>}
            </div>
            <button onClick={() => nav('/profile')} aria-label="Profile" className="grid h-10 w-10 place-items-center rounded-full bg-royal font-bold text-white">{user.name[0]}</button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-6"><Outlet /></main>
        <footer className="border-t border-line px-6 py-4 text-center text-xs text-muted">© {new Date().getFullYear()} Citris Banking. Never share your OTP, PIN or password.</footer>
      </div>
      <Onboarding />
    </div>
  );
}
