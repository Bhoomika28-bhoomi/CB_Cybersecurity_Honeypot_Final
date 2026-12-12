import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, errMsg, inr } from '../../services/api';
import { CATEGORY_COLORS, PageHead } from '../../components/ui';

export default function AdminAnalytics() {
  const [s, setS] = useState<any>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(r => setS(r.data))
      .catch(e => setErr(errMsg(e)));
  }, []);

  if (err) return <p className="text-red-500">{err}</p>;
  if (!s) return <p className="text-muted">Loading analytics…</p>;

  return (
    <div className="space-y-5">
      <PageHead title="Banking Analytics" sub="Deposits, withdrawals, account mix, and category trends across all customers." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card !p-4">
          <p className="text-xs text-muted">Total Balances Held</p>
          <p className="mt-1 text-xl font-extrabold">{inr(s.totalBalance)}</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs text-muted">Total Deposits</p>
          <p className="mt-1 text-xl font-extrabold text-emerald-500">{inr(s.totalDeposits)}</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs text-muted">Total Withdrawals</p>
          <p className="mt-1 text-xl font-extrabold text-red-500">{inr(s.totalWithdrawals)}</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs text-muted">Total Transactions</p>
          <p className="mt-1 text-xl font-extrabold text-royal">{s.totalTransactions}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-extrabold">Monthly Deposits vs Withdrawals</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={s.registrationsByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="month" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} tickFormatter={v => Math.round(v / 1000) + 'k'} />
                <Tooltip formatter={(v: any) => inr(Number(v))} contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12 }} />
                <Legend />
                <Bar dataKey="deposits" name="Deposits" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="withdrawals" name="Withdrawals" fill="#EF4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="mb-3 font-extrabold">Transaction Volume by Category</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={s.transactionsByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="name" stroke="var(--muted)" fontSize={11} />
                <YAxis stroke="var(--muted)" fontSize={12} tickFormatter={v => Math.round(v / 1000) + 'k'} />
                <Tooltip formatter={(v: any) => inr(Number(v))} contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12 }} />
                <Bar dataKey="amount" name="Volume" radius={[6, 6, 0, 0]}>
                  {s.transactionsByCategory.map((_: any, i: number) => (
                    <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="mb-3 font-extrabold">Account Type Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={s.accountTypeDistribution} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={3}>
                  {s.accountTypeDistribution.map((_: any, i: number) => (
                    <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12 }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="mb-3 font-extrabold">Top Customer Balances</h2>
          <div className="space-y-2.5">
            {s.topBalances.map((c: any) => (
              <div key={c.id} className="flex items-center justify-between border-t border-line pt-2.5 first:border-0">
                <div>
                  <div className="text-sm font-bold">{c.name}</div>
                  <div className="text-xs text-muted">
                    {c.customerId} · {c.accountType}
                  </div>
                </div>
                <div className="text-sm font-extrabold text-royal">{inr(c.balance)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
