import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { api, errMsg, fdate, inr } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { ErrorText, Field, Modal, PageHead, StatusBadge } from '../../components/ui';
import CustomerActions from '../../components/CustomerActions';

const CATEGORIES = ['Deposit', 'Withdrawal', 'Salary Credit', 'UPI', 'ATM Withdrawal', 'Online Shopping', 'Transfer', 'Utilities'];

export default function AdminCustomerDetail() {
  const { id } = useParams();
  const { toast } = useApp();
  const [c, setC] = useState<any>(null);
  const [err, setErr] = useState('');
  const [openTx, setOpenTx] = useState(false);
  const [txForm, setTxForm] = useState({ type: 'credit', category: 'Deposit', amount: '', desc: '' });
  const [txErr, setTxErr] = useState('');

  const load = useCallback(() => {
    api
      .get('/admin/customers/' + id)
      .then(r => setC(r.data))
      .catch(e => setErr(errMsg(e)));
  }, [id]);

  useEffect(load, [load]);

  const addTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setTxErr('');
    try {
      await api.post(`/admin/customers/${id}/transactions`, { ...txForm, amount: Number(txForm.amount) });
      toast('Transaction added');
      setOpenTx(false);
      setTxForm({ type: 'credit', category: 'Deposit', amount: '', desc: '' });
      load();
    } catch (x) {
      setTxErr(errMsg(x));
    }
  };

  const deleteTx = async (txId: string) => {
    try {
      await api.delete(`/admin/customers/${id}/transactions/${txId}`);
      toast('Transaction reversed');
      load();
    } catch (x) {
      toast(errMsg(x), true);
    }
  };

  if (err)
    return (
      <div>
        <Link to="/admin/customers" className="text-royal">
          ← Customers
        </Link>
        <p className="mt-3 text-red-500">{err}</p>
      </div>
    );
  if (!c) return <p className="text-muted">Loading…</p>;

  const info = [
    ['Customer ID', c.customerId],
    ['Email', c.email],
    ['Mobile', c.phone],
    ['Date of birth', c.dob ? fdate(c.dob) : '—'],
    ['Address', c.address],
    ['Joined', fdate(c.createdAt)],
    ['Last sign-in', c.lastLogin ? new Date(c.lastLogin).toLocaleString() : 'Never'],
    ['Last login IP', c.lastLoginIp || '—'],
    ['Password', c.passwordSet ? 'Set' : 'Not set yet'],
  ];

  return (
    <div className="space-y-5">
      <Link to="/admin/customers" className="inline-flex items-center gap-1 text-sm font-semibold text-royal">
        <ArrowLeft size={14} />
        Customers
      </Link>
      <PageHead
        title={c.name}
        sub={`${c.customerId} · ${c.accountType}`}
        right={
          <div className="flex items-center gap-2">
            <StatusBadge s={c.status} />
            <button className="btn-primary" onClick={() => setOpenTx(true)}>
              <Plus size={15} />
              Record transaction
            </button>
          </div>
        }
      />

      <div className="card">
        <CustomerActions c={c} onDone={load} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-extrabold">Profile</h2>
          <dl className="space-y-2 text-sm">
            {info.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="card">
          <h2 className="mb-3 font-extrabold">Account</h2>
          <dl className="space-y-2 text-sm">
            {[
              ['Type', c.accountType],
              ['Account number', c.accountNumber],
              ['IFSC code', c.ifsc || 'CITR0000001'],
              ['Branch', c.branch || 'Citris Main Branch'],
              ['Opening balance', inr(c.openingBalance ?? 0)],
              ['Current balance', inr(c.balance)],
              ['Transactions', c.txCount],
              ['Beneficiaries', c.beneficiaryCount],
              ['Card', c.card.blocked ? 'Blocked' : 'Active'],
              ['Complaints filed', c.complaints],
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between">
                <dt className="text-muted">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Suspicious Login Activity for this customer */}
      <div className="card">
        <h2 className="mb-2 flex items-center gap-2 font-extrabold">
          <ShieldAlert size={18} className="text-amber-500" />
          Suspicious Customer Login Activity
        </h2>
        {c.suspiciousLogins?.length ? (
          <div className="space-y-2 text-xs">
            {c.suspiciousLogins.map((ev: any) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 first:border-0">
                <div>
                  <span className="font-bold text-red-500">{ev.attackType}</span> · {ev.detail}
                </div>
                <div className="font-mono text-muted">
                  {ev.sourceIp} · {new Date(ev.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No suspicious login attempts recorded for this customer.</p>
        )}
      </div>

      <div className="card">
        <h2 className="mb-2 font-extrabold">Transactions</h2>
        {c.transactions.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px]">
              <tbody>
                {c.transactions.map((t: any) => (
                  <tr key={t.id} className="border-t border-line first:border-0">
                    <td className="td text-xs">{fdate(t.date)}</td>
                    <td className="td text-xs font-semibold">{t.category}</td>
                    <td className="td">{t.desc}</td>
                    <td className="td font-mono text-xs text-muted">{t.ref}</td>
                    <td className={`td text-right font-bold ${t.type === 'credit' ? 'text-emerald-500' : ''}`}>
                      {t.type === 'credit' ? '+' : '-'}
                      {inr(t.amount)}
                    </td>
                    <td className="td text-right">
                      <button
                        onClick={() => deleteTx(t.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 size={12} />
                        Reverse
                      </button>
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

      <div className="card">
        <h2 className="mb-2 font-extrabold">Activity log</h2>
        {c.activity.length ? (
          c.activity.map((l: any) => (
            <div key={l.id} className="border-t border-line py-2 text-sm first:border-0">
              <b>{l.action}</b>{' '}
              <span className="text-muted">
                · {l.actorName} · {l.detail} · {new Date(l.date).toLocaleString()}
              </span>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted">No activity recorded.</p>
        )}
      </div>

      {openTx && (
        <Modal onClose={() => setOpenTx(false)}>
          <form onSubmit={addTx} className="space-y-3">
            <h2 className="text-lg font-extrabold">Add Transaction for {c.name}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Type">
                <select className="input" value={txForm.type} onChange={e => setTxForm({ ...txForm, type: e.target.value })}>
                  <option value="credit">Credit (Deposit)</option>
                  <option value="debit">Debit (Withdrawal)</option>
                </select>
              </Field>
              <Field label="Category">
                <select className="input" value={txForm.category} onChange={e => setTxForm({ ...txForm, category: e.target.value })}>
                  {CATEGORIES.map(cat => (
                    <option key={cat}>{cat}</option>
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
                value={txForm.amount}
                onChange={e => setTxForm({ ...txForm, amount: e.target.value })}
              />
            </Field>
            <Field label="Description">
              <input
                className="input"
                placeholder="e.g., Synthetic Salary Credit"
                value={txForm.desc}
                onChange={e => setTxForm({ ...txForm, desc: e.target.value })}
              />
            </Field>
            <ErrorText msg={txErr} />
            <div className="flex gap-2">
              <button type="button" className="btn-ghost flex-1" onClick={() => setOpenTx(false)}>
                Cancel
              </button>
              <button className="btn-primary flex-1">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
