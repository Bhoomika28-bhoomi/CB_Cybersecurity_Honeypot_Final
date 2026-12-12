import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Bot, CreditCard, Receipt, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { fdate, inr, monthly } from '../services/api';

export default function Dashboard() {
  const { user, t } = useApp();
  const m = monthly(user.transactions); const cur = m[m.length - 1];
  const quick = [['/transfer', 'Send money', ArrowLeftRight], ['/bills', 'Pay bills', Receipt], ['/cards', 'Manage card', CreditCard], ['/accounts', 'Statement', Wallet]] as const;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm text-muted">{t('welcome')},</p><h1 className="text-2xl font-extrabold">{user.name}</h1></div>
        <Link to="/chat" className="btn-primary"><Bot size={18} />Ask Citris Assistant</Link></div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy via-[#12357a] to-royal p-6 text-white lg:col-span-2">
          <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full border-[28px] border-gold/25" />
          <p className="text-sm text-white/70">{user.account.type} · Balance</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight">{inr(user.account.balance)}</p>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-sm"><div><span className="text-white/60">Account no.</span><br />{user.account.number}</div><div><span className="text-white/60">IFSC</span><br />{user.account.ifsc}</div><div><span className="text-white/60">Branch</span><br />{user.account.branch}</div></div>
        </div>
        <div className="card flex flex-col justify-between"><div><p className="text-sm text-muted">Spent this month</p><p className="text-2xl font-extrabold">{inr(cur?.expense || 0)}</p></div>
          <div className="mt-3 space-y-1 text-sm"><div className="flex justify-between"><span className="text-muted">Income</span><b className="text-emerald-500">{inr(cur?.income || 0)}</b></div><div className="flex justify-between"><span className="text-muted">Transactions</span><b>{cur?.count || 0}</b></div></div></div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{quick.map(([to, label, Icon]) => <Link key={to} to={to} className="card flex items-center gap-3 !p-4 transition hover:border-royal"><span className="grid h-10 w-10 place-items-center rounded-xl bg-royal/10 text-royal"><Icon size={20} /></span><span className="text-sm font-bold">{label}</span></Link>)}</div>
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="card lg:col-span-3"><h2 className="mb-3 font-extrabold">Income and expenses</h2>
          {m.length ? <div className="h-64"><ResponsiveContainer><BarChart data={m}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)" /><XAxis dataKey="month" stroke="var(--muted)" fontSize={12} /><YAxis stroke="var(--muted)" fontSize={12} tickFormatter={v => v / 1000 + 'k'} /><Tooltip formatter={(v: any) => inr(Number(v))} contentStyle={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12 }} /><Bar dataKey="income" fill="#2150E8" radius={[6, 6, 0, 0]} /><Bar dataKey="expense" fill="#F2B01E" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div> : <p className="py-10 text-center text-sm text-muted">Make a transfer or bill payment and your chart will appear here.</p>}</div>
        <div className="card lg:col-span-2"><h2 className="mb-3 font-extrabold">Notifications</h2><div className="space-y-3">{user.notifications.slice(0, 4).map((n: any) => <div key={n.id}><p className="text-sm font-semibold">{n.title}</p><p className="text-xs text-muted">{n.body}</p></div>)}</div></div>
      </div>
      <div className="card"><div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold">Recent transactions</h2><Link to="/accounts" className="text-sm font-semibold text-royal">View all</Link></div>
        {user.transactions.length ? user.transactions.slice(0, 6).map((x: any) => <div key={x.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0">
          <span className={`grid h-9 w-9 place-items-center rounded-full ${x.type === 'credit' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-red-500/15 text-red-500'}`}>{x.type === 'credit' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{x.desc}</p><p className="text-xs text-muted">{fdate(x.date)} · {x.category}</p></div>
          <b className={`text-sm ${x.type === 'credit' ? 'text-emerald-500' : ''}`}>{x.type === 'credit' ? '+' : '-'}{inr(x.amount)}</b></div>) : <p className="py-6 text-center text-sm text-muted">No transactions yet. Send money to a beneficiary or pay a bill to get started.</p>}</div>
    </div>
  );
}
