import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { byCategory, inr, monthly } from '../services/api';
import { CATEGORY_COLORS, PageHead } from '../components/ui';

const tip = { contentStyle: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12 } };
const Axes = () => <><CartesianGrid strokeDasharray="3 3" stroke="var(--line)" /><XAxis dataKey="month" stroke="var(--muted)" fontSize={12} /><YAxis stroke="var(--muted)" fontSize={12} /></>;
export default function Analytics() {
  const { user } = useApp(); const m = monthly(user.transactions); const [sel, setSel] = useState(m[m.length - 1]?.key || '');
  if (!m.length) return <div><PageHead title="Analytics" /><div className="card py-12 text-center text-sm text-muted">No transactions yet. Make a transfer or pay a bill and your charts will fill in.</div></div>;
  const cats = byCategory(user.transactions, sel); const cur = m.find(x => x.key === sel);
  return (
    <div className="space-y-5"><PageHead title="Analytics" sub="Spending patterns from your transactions." right={<select className="input !w-auto" value={sel} onChange={e => setSel(e.target.value)} aria-label="Month">{m.map(x => <option key={x.key} value={x.key}>{x.month} {x.key.slice(0, 4)}</option>)}</select>} />
      <div className="grid gap-4 md:grid-cols-3">{[['Spent', inr(cur?.expense || 0)], ['Income', inr(cur?.income || 0)], ['Saved', inr((cur?.income || 0) - (cur?.expense || 0))]].map(([k, v]) => <div key={k} className="card"><p className="text-xs text-muted">{k} in selected month</p><p className="text-2xl font-extrabold">{v}</p></div>)}</div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card"><h2 className="mb-3 font-extrabold">Monthly expenditure</h2><div className="h-64"><ResponsiveContainer><BarChart data={m}><Axes /><Tooltip formatter={(v: any) => inr(Number(v))} {...tip} /><Bar dataKey="expense" fill="#2150E8" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
        <div className="card"><h2 className="mb-3 font-extrabold">Spending by category</h2><div className="h-64">{cats.length ? <ResponsiveContainer><PieChart><Pie data={cats} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>{cats.map((_, i) => <Cell key={i} fill={CATEGORY_COLORS[i % 8]} />)}</Pie><Tooltip formatter={(v: any) => inr(Number(v))} {...tip} /><Legend /></PieChart></ResponsiveContainer> : <p className="py-20 text-center text-sm text-muted">No spending in this month.</p>}</div></div>
        <div className="card"><h2 className="mb-3 font-extrabold">Income vs expenses</h2><div className="h-64"><ResponsiveContainer><AreaChart data={m}><Axes /><Tooltip formatter={(v: any) => inr(Number(v))} {...tip} /><Legend /><Area dataKey="income" stroke="#10B981" fill="#10B98133" /><Area dataKey="expense" stroke="#F2B01E" fill="#F2B01E33" /></AreaChart></ResponsiveContainer></div></div>
        <div className="card"><h2 className="mb-3 font-extrabold">Transactions per month</h2><div className="h-64"><ResponsiveContainer><LineChart data={m}><Axes /><Tooltip {...tip} /><Line dataKey="count" name="Transactions" stroke="#2150E8" strokeWidth={3} dot /></LineChart></ResponsiveContainer></div></div>
      </div></div>
  );
}
