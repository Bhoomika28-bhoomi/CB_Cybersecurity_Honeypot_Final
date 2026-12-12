import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FlaskConical, ShieldAlert, UserPlus } from 'lucide-react';
import { api, errMsg, fdate, inr } from '../../services/api';
import { PageHead, StatusBadge } from '../../components/ui';

export default function AdminDashboard() {
  const [s, setS] = useState<any>(null);
  const [err, setErr] = useState('');
  const nav = useNavigate();

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(r => setS(r.data))
      .catch(e => setErr(errMsg(e)));
  }, []);

  if (err) return <p className="text-red-500">{err}</p>;
  if (!s) return <p className="text-muted">Loading…</p>;

  const cards = [
    ['Total customers', s.totalCustomers, ''],
    ['Active', s.active, 'text-emerald-500'],
    ['Inactive', s.inactive, 'text-gold'],
    ['Suspended', s.suspended, 'text-red-500'],
    ['Balances held', inr(s.totalBalance), 'text-royal'],
    ['Total deposits', inr(s.totalDeposits || 0), 'text-emerald-500'],
    ['Total withdrawals', inr(s.totalWithdrawals || 0), 'text-red-500'],
    ['Active security alerts', s.activeSecurityAlerts ?? 0, s.activeSecurityAlerts ? 'text-red-500' : 'text-emerald-500'],
  ];

  const pie = [
    { name: 'Active', value: s.active, c: '#10B981' },
    { name: 'Inactive', value: s.inactive, c: '#F2B01E' },
    { name: 'Suspended', value: s.suspended, c: '#EF4444' },
  ].filter(x => x.value);

  return (
    <div className="space-y-5">
      <PageHead
        title="Admin dashboard"
        sub="Live figures from the Citris Banking database and security telemetry."
        right={
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => nav('/admin/attack-lab')}>
              <FlaskConical size={16} />
              Attack Simulation Lab
            </button>
            <button className="btn-ghost" onClick={() => nav('/admin/security')}>
              <ShieldAlert size={16} />
              Cybersecurity Center
            </button>
            <button className="btn-primary" onClick={() => nav('/admin/customers?new=1')}>
              <UserPlus size={18} />
              Create customer
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map(([k, v, c]) => (
          <div key={k as string} className="card !p-4">
            <p className="text-xs text-muted">{k}</p>
            <p className={`mt-1 text-xl font-extrabold ${c}`}>{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-extrabold">Deposits vs withdrawals per month</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={s.registrationsByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="month" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} tickFormatter={v => Math.round(v / 1000) + 'k'} />
                <Tooltip formatter={(v: any) => inr(Number(v))} contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12 }} />
                <Legend />
                <Bar dataKey="deposits" name="Deposits" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="withdrawals" name="Withdrawals" fill="#2150E8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="mb-3 font-extrabold">Account status</h2>
          <div className="h-56">
            {pie.length ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={2}>
                    {pie.map(p => (
                      <Cell key={p.name} fill={p.c} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-16 text-center text-sm text-muted">No customers yet. Create the first one.</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card">
          <div className="mb-2 flex justify-between">
            <h2 className="font-extrabold">Recent registrations</h2>
            <Link to="/admin/customers" className="text-sm font-semibold text-royal">
              All customers
            </Link>
          </div>
          {s.recentRegistrations.length ? (
            s.recentRegistrations.map((c: any) => (
              <Link key={c.id} to={'/admin/customers/' + c.id} className="flex items-center justify-between border-t border-line py-2.5 first:border-0">
                <div>
                  <p className="text-sm font-semibold">{c.name}</p>
                  <p className="text-xs text-muted">
                    {c.customerId} · {fdate(c.createdAt)}
                  </p>
                </div>
                <StatusBadge s={c.status} />
              </Link>
            ))
          ) : (
            <p className="text-sm text-muted">No registrations yet.</p>
          )}
        </div>

        <div className="card">
          <div className="mb-2 flex justify-between">
            <h2 className="font-extrabold">Recent account activity</h2>
            <Link to="/admin/activity" className="text-sm font-semibold text-royal">
              Activity logs
            </Link>
          </div>
          {s.recentActivity.length ? (
            s.recentActivity.map((l: any) => (
              <div key={l.id} className="border-t border-line py-2 first:border-0">
                <p className="text-sm font-semibold">{l.action}</p>
                <p className="truncate text-xs text-muted">
                  {l.actorName} · {l.detail || '—'} · {fdate(l.date)}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted">No activity yet.</p>
          )}
        </div>
      </div>

      <div className="card">
        <div className="mb-2 flex justify-between">
          <h2 className="font-extrabold">Recent transactions</h2>
          <Link to="/admin/transactions" className="text-sm font-semibold text-royal">
            Manage transactions
          </Link>
        </div>
        {s.recentTransactions.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <tbody>
                {s.recentTransactions.map((t: any) => (
                  <tr key={t.id} className="border-t border-line first:border-0">
                    <td className="td">{fdate(t.date)}</td>
                    <td className="td">
                      {t.customerName} <span className="text-xs text-muted">{t.customerId}</span>
                    </td>
                    <td className="td">{t.desc}</td>
                    <td className={`td text-right font-bold ${t.type === 'credit' ? 'text-emerald-500' : ''}`}>
                      {t.type === 'credit' ? '+' : '-'}
                      {inr(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">No transactions yet.</p>
        )}
      </div>
    </div>
  );
}
