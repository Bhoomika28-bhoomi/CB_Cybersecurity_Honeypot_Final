import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { api, errMsg, fdate, inr } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { ErrorText, Field, Modal, PageHead } from '../../components/ui';

const CATEGORIES = [
  'Deposit',
  'Withdrawal',
  'Salary Credit',
  'UPI',
  'ATM Withdrawal',
  'Online Shopping',
  'Transfer',
  'Utilities',
];

export default function AdminTransactions() {
  const { toast } = useApp();
  const [data, setData] = useState<any>({ summary: { count: 0, totalDeposits: 0, totalWithdrawals: 0, netFlow: 0 }, transactions: [] });
  const [customers, setCustomers] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({ customerId: '', type: 'credit', category: 'Deposit', amount: '', desc: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api
      .get('/admin/transactions', { params: { q, type, category } })
      .then(r => setData(r.data))
      .catch(e => toast(errMsg(e), true));
  }, [q, type, category, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    api
      .get('/admin/customers')
      .then(r => {
        setCustomers(r.data);
        if (r.data.length && !form.customerId) {
          setForm(f => ({ ...f, customerId: r.data[0].id }));
        }
      })
      .catch(() => {});
  }, []);

  const submitTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await api.post(`/admin/customers/${form.customerId}/transactions`, {
        type: form.type,
        category: form.category,
        amount: Number(form.amount),
        desc: form.desc,
      });
      toast('Transaction recorded and balance updated');
      setOpenAdd(false);
      setForm(f => ({ ...f, amount: '', desc: '' }));
      load();
    } catch (x) {
      setErr(errMsg(x));
    } finally {
      setBusy(false);
    }
  };

  const removeTx = async (t: any) => {
    try {
      await api.delete(`/admin/customers/${t.userId}/transactions/${t.id}`);
      toast('Transaction reversed and balance updated');
      load();
    } catch (x) {
      toast(errMsg(x), true);
    }
  };

  return (
    <div className="space-y-5">
      <PageHead
        title="Transactions"
        sub="Bank-wide ledger, deposit/withdrawal totals, and synthetic transaction management."
        right={
          <button className="btn-primary" onClick={() => setOpenAdd(true)}>
            <Plus size={16} />
            Record transaction
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card !p-4">
          <p className="text-xs text-muted">Matching Transactions</p>
          <p className="mt-1 text-xl font-extrabold">{data.summary.count}</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs text-muted">Total Deposits (Credits)</p>
          <p className="mt-1 text-xl font-extrabold text-emerald-500">{inr(data.summary.totalDeposits)}</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs text-muted">Total Withdrawals (Debits)</p>
          <p className="mt-1 text-xl font-extrabold text-red-500">{inr(data.summary.totalWithdrawals)}</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs text-muted">Net Cash Flow</p>
          <p className="mt-1 text-xl font-extrabold text-royal">{inr(data.summary.netFlow)}</p>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          <input
            className="input md:col-span-2"
            placeholder="Search by customer, ID, description or reference..."
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <select className="input" value={type} onChange={e => setType(e.target.value)} aria-label="Filter type">
            <option value="">All types</option>
            <option value="credit">Deposits / Credits</option>
            <option value="debit">Withdrawals / Debits</option>
          </select>
          <select className="input" value={category} onChange={e => setCategory(e.target.value)} aria-label="Filter category">
            <option value="">All categories</option>
            {CATEGORIES.map(c => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px]">
            <thead>
              <tr className="border-b border-line">
                <th className="th">Date</th>
                <th className="th">Customer</th>
                <th className="th">Category</th>
                <th className="th">Description</th>
                <th className="th">Reference</th>
                <th className="th text-right">Amount</th>
                <th className="th text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions.map((t: any) => (
                <tr key={t.id} className="border-b border-line last:border-0">
                  <td className="td whitespace-nowrap text-xs">{fdate(t.date)}</td>
                  <td className="td">
                    <Link to={`/admin/customers/${t.userId}`} className="font-semibold text-royal">
                      {t.customerName}
                    </Link>
                    <div className="text-xs text-muted">{t.customerId}</div>
                  </td>
                  <td className="td text-xs font-semibold">{t.category}</td>
                  <td className="td text-sm">{t.desc}</td>
                  <td className="td font-mono text-xs text-muted">{t.ref}</td>
                  <td className={`td text-right font-bold ${t.type === 'credit' ? 'text-emerald-500' : 'text-red-500'}`}>
                    {t.type === 'credit' ? '+' : '-'}
                    {inr(t.amount)}
                  </td>
                  <td className="td text-right">
                    <button
                      onClick={() => removeTx(t)}
                      aria-label="Delete transaction"
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 size={13} />
                      Reverse
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.transactions.length && <p className="py-10 text-center text-sm text-muted">No matching transactions.</p>}
        </div>
      </div>

      {openAdd && (
        <Modal onClose={() => setOpenAdd(false)}>
          <form onSubmit={submitTx} className="space-y-3">
            <h2 className="text-lg font-extrabold">Record Synthetic Transaction</h2>
            <Field label="Customer">
              <select
                className="input"
                value={form.customerId}
                onChange={e => setForm({ ...form, customerId: e.target.value })}
              >
                {customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.customerId}) — {inr(c.balance)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Type">
                <select className="input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  <option value="credit">Credit (Deposit)</option>
                  <option value="debit">Debit (Withdrawal)</option>
                </select>
              </Field>
              <Field label="Category">
                <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Amount (₹)">
              <input
                type="number"
                min={1}
                step="0.01"
                className="input"
                value={form.amount}
                onChange={e => setForm({ ...form, amount: e.target.value })}
              />
            </Field>
            <Field label="Description">
              <input
                className="input"
                placeholder="e.g., Branch Cash Deposit or UPI Merchant Payment"
                value={form.desc}
                onChange={e => setForm({ ...form, desc: e.target.value })}
              />
            </Field>
            <ErrorText msg={err} />
            <div className="flex gap-2">
              <button type="button" className="btn-ghost flex-1" onClick={() => setOpenAdd(false)}>
                Cancel
              </button>
              <button className="btn-primary flex-1" disabled={busy}>
                {busy ? 'Saving…' : 'Save Transaction'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
