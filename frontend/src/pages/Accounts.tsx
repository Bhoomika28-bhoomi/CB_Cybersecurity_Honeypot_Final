import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fdate, inr } from '../services/api';
import { PageHead } from '../components/ui';

export default function Accounts() {
  const { user } = useApp(); const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || ''); const [type, setType] = useState('all'); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const rows = useMemo(() => user.transactions.filter((x: any) => (type === 'all' || x.type === type) && (!q || (x.desc + x.category + x.ref).toLowerCase().includes(q.toLowerCase())) && (!from || x.date.slice(0, 10) >= from) && (!to || x.date.slice(0, 10) <= to)), [user, q, type, from, to]);
  const csv = () => {
    const body = ['Date,Description,Category,Type,Amount,Reference', ...rows.map((x: any) => [x.date.slice(0, 10), `"${x.desc.replace(/"/g, '""')}"`, x.category, x.type, x.amount, x.ref].join(','))].join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv' })); a.download = 'citris-statement.csv'; a.click();
  };
  const A = user.account;
  return (
    <div>
      <PageHead title="Accounts" sub="Account details, statement and transaction history." />
      <div className="mb-5 grid gap-4 md:grid-cols-4">{[['Balance', inr(A.balance)], ['Account number', A.number], ['IFSC', A.ifsc], ['Type', A.type]].map(([l, v]) => <div key={l} className="card"><p className="text-xs text-muted">{l}</p><p className="mt-1 break-all font-extrabold">{v}</p></div>)}</div>
      <div className="card">
        <div className="mb-4 grid gap-3 md:grid-cols-5">
          <input className="input md:col-span-2" placeholder="Search description, category, reference" value={q} onChange={e => setQ(e.target.value)} aria-label="Search transactions" />
          <select className="input" value={type} onChange={e => setType(e.target.value)} aria-label="Type"><option value="all">All</option><option value="credit">Credits</option><option value="debit">Debits</option></select>
          <input className="input" type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="From date" /><input className="input" type="date" value={to} onChange={e => setTo(e.target.value)} aria-label="To date" /></div>
        <div className="mb-2 flex items-center justify-between text-sm"><span className="text-muted">{rows.length} transactions</span><button className="btn-ghost !py-1.5" onClick={csv} disabled={!rows.length}><Download size={15} />Download CSV</button></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[640px]"><thead><tr className="border-b border-line"><th className="th">Date</th><th className="th">Description</th><th className="th">Category</th><th className="th">Reference</th><th className="th text-right">Amount</th></tr></thead>
          <tbody>{rows.slice(0, 150).map((x: any) => <tr key={x.id} className="border-b border-line last:border-0"><td className="td whitespace-nowrap">{fdate(x.date)}</td><td className="td">{x.desc}</td><td className="td">{x.category}</td><td className="td text-xs text-muted">{x.ref}</td><td className={`td text-right font-bold ${x.type === 'credit' ? 'text-emerald-500' : ''}`}>{x.type === 'credit' ? '+' : '-'}{inr(x.amount)}</td></tr>)}</tbody></table>
          {!rows.length && <p className="py-8 text-center text-sm text-muted">No transactions match these filters. Clear a filter to see more.</p>}</div>
      </div>
    </div>
  );
}
