import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { api, errMsg, fdate, inr } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { PageHead, StatusBadge } from '../../components/ui';
import CustomerActions, { CustomerForm, LinkModal } from '../../components/CustomerActions';

export default function AdminCustomers() {
  const { toast } = useApp(); const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true);
  const [create, setCreate] = useState(sp.get('new') === '1'); const [made, setMade] = useState<any>(null);
  const load = useCallback(() => { api.get('/admin/customers', { params: { q, status } }).then(r => setRows(r.data)).catch(e => toast(errMsg(e), true)).finally(() => setLoading(false)); }, [q, status, toast]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  return (
    <div><PageHead title="Customers" sub={`${rows.length} shown`} right={<button className="btn-primary" onClick={() => setCreate(true)}><UserPlus size={18} />Create new customer</button>} />
      <div className="card">
        <div className="mb-4 grid gap-3 md:grid-cols-3"><input className="input md:col-span-2" placeholder="Search by name, customer ID, email, mobile or account number" value={q} onChange={e => setQ(e.target.value)} aria-label="Search customers" />
          <select className="input" value={status} onChange={e => setStatus(e.target.value)} aria-label="Filter by status"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="suspended">Suspended</option></select></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[860px]"><thead><tr className="border-b border-line"><th className="th">Customer</th><th className="th">Account</th><th className="th">Balance</th><th className="th">Status</th><th className="th">Joined</th><th className="th">Actions</th></tr></thead>
          <tbody>{rows.map(c => <tr key={c.id} className="border-b border-line last:border-0"><td className="td"><Link to={'/admin/customers/' + c.id} className="font-semibold text-royal">{c.name}</Link><div className="text-xs text-muted">{c.customerId} · {c.email}</div></td>
            <td className="td text-xs">{c.accountType}<div className="text-muted">{c.accountNumber}</div></td><td className="td font-semibold">{inr(c.balance)}</td><td className="td"><StatusBadge s={c.status} />{!c.passwordSet && <div className="mt-1 text-[11px] text-muted">Password not set</div>}</td><td className="td text-xs">{fdate(c.createdAt)}</td><td className="td"><CustomerActions c={c} onDone={load} /></td></tr>)}</tbody></table>
          {!loading && !rows.length && <p className="py-10 text-center text-sm text-muted">{q || status ? 'No customers match your search.' : 'No customers yet. Use "Create new customer" to open the first account.'}</p>}</div>
      </div>
      {create && <CustomerForm onClose={() => { setCreate(false); setSp({}); }} onSaved={r => { setCreate(false); setSp({}); setMade(r); load(); }} />}
      {made && <LinkModal title={`Customer ${made.customer.customerId} created`} res={made} onClose={() => setMade(null)} />}
    </div>
  );
}
