import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import AdminAlertPopup from '../components/AdminAlertPopup';

const NAV = [
  ['/admin', 'Dashboard', LayoutDashboard],
  ['/admin/customers', 'Customers', Users],
  ['/admin/transactions', 'Transactions', ArrowLeftRight],
  ['/admin/analytics', 'Analytics', BarChart3],
  ['/admin/activity', 'Activity Logs', Activity],
  ['/admin/security', 'Cybersecurity Center', ShieldAlert],
  ['/admin/attack-lab', 'Attack Simulation Lab', FlaskConical],
] as const;

export default function AdminLayout() {
  const { user, logout, theme, toggleTheme } = useApp();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [newAlerts, setNewAlerts] = useState(0);

  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-30 bg-navy/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-navy to-[#10306e] p-4 text-white transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-6 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gold font-extrabold text-navy">C</div>
            <div className="leading-tight">
              <div className="font-extrabold">Citris Banking</div>
              <div className="flex items-center gap-1 text-xs text-white/60">
                <ShieldCheck size={12} />
                Admin &amp; SOC Console
              </div>
            </div>
          </div>
          <button className="lg:hidden" aria-label="Close menu" onClick={() => setOpen(false)}>
            <X />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {NAV.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive ? 'bg-white text-navy' : 'text-white/75 hover:bg-white/10'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon size={18} />
                {label}
              </span>
              {to === '/admin/security' && newAlerts > 0 && (
                <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                  {newAlerts}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={() => {
            logout();
            nav('/admin/login');
          }}
          className="mt-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/75 hover:bg-white/10"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </aside>

      <div className="min-w-0 flex-1 lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-card/90 px-4 py-3 backdrop-blur">
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <div className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-500 sm:inline-flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Honeypot Sensor Active (DMZ Isolated)
          </div>
          <div className="ml-auto flex items-center gap-3">
            {newAlerts > 0 && (
              <button
                onClick={() => nav('/admin/security')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
              >
                <ShieldAlert size={14} />
                {newAlerts} New Alert{newAlerts > 1 ? 's' : ''}
              </button>
            )}
            <button className="btn-ghost !p-2.5" aria-label="Toggle dark mode" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="text-right text-sm leading-tight">
              <b>{user.name}</b>
              <div className="text-xs text-muted">Administrator</div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 md:p-6">
          <Outlet />
        </main>
        <footer className="border-t border-line px-6 py-4 text-center text-xs text-muted">
          © {new Date().getFullYear()} Citris Banking · Low-Interaction Honeypot &amp; SOC Monitoring Enabled
        </footer>
      </div>

      <AdminAlertPopup onAlertCountChange={setNewAlerts} />
    </div>
  );
}
