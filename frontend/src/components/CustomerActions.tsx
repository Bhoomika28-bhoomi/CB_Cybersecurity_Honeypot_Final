import { useState } from 'react';
import { Copy, KeyRound, Pencil, ShieldAlert, ShieldCheck } from 'lucide-react';
import { api, errMsg } from '../services/api';
import { useApp } from '../context/AppContext';
import { ErrorText, Field, Modal } from './ui';

const TYPES = ['Savings Account', 'Current Account', 'Salary Account'];
const EMPTY = { name: '', email: '', phone: '', dob: '', address: '', accountType: TYPES[0], status: 'active', openingBalance: '10000' };

export const LinkModal = ({ title, res, onClose }: { title: string; res: any; onClose: () => void }) => {
  const { toast } = useApp();
  return (
    <Modal onClose={onClose}>
      <h2 className="text-lg font-extrabold">{title}</h2>
      <p className="mt-2 text-sm text-muted">
        Share this one-time link with the customer through a secure channel. It is shown only once and expires{' '}
        {new Date(res.expiresAt).toLocaleString()}. Email delivery is not configured in this build.
      </p>
      <input readOnly className="input mt-3 text-xs" value={res.setupLink} onFocus={e => e.target.select()} aria-label="Setup link" />
      <div className="mt-4 flex gap-2">
        <button
          className="btn-ghost flex-1"
          onClick={() => {
            navigator.clipboard?.writeText(res.setupLink);
            toast('Link copied');
          }}
        >
          <Copy size={15} />
          Copy link
        </button>
        <button className="btn-primary flex-1" onClick={onClose}>
          Done
        </button>
      </div>
    </Modal>
  );
};

export function CustomerForm({ customer, onClose, onSaved }: { customer?: any; onClose: () => void; onSaved: (r: any) => void }) {
  const [f, setF] = useState<any>(customer ? { ...customer, dob: customer.dob?.slice(0, 10) } : EMPTY);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: any) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const r = customer ? await api.put('/admin/customers/' + customer.id, f) : await api.post('/admin/customers', f);
      onSaved(r.data);
    } catch (x) {
      setErr(errMsg(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit} className="max-h-[80vh] space-y-3 overflow-y-auto pr-1">
        <h2 className="text-lg font-extrabold">{customer ? 'Edit customer' : 'Create new customer'}</h2>
        <Field label="Customer ID">
          <input className="input opacity-70" readOnly value={customer ? customer.customerId : 'Assigned automatically'} />
        </Field>
        <Field label="Full name">
          <input className="input" value={f.name} onChange={set('name')} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Email">
            <input className="input" type="email" value={f.email} onChange={set('email')} />
          </Field>
          <Field label="Mobile number">
            <input className="input" inputMode="numeric" maxLength={10} value={f.phone} onChange={set('phone')} />
          </Field>
          <Field label="Date of birth">
            <input className="input" type="date" value={f.dob} onChange={set('dob')} />
          </Field>
          <Field label="Account type">
            <select className="input" value={f.accountType} onChange={set('accountType')}>
              {TYPES.map(t => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Address">
          <textarea className="input" rows={2} value={f.address} onChange={set('address')} />
        </Field>
        {!customer && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Initial account status">
              <select className="input" value={f.status} onChange={set('status')}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <Field label="Opening balance (₹)">
              <input className="input" type="number" min={0} value={f.openingBalance} onChange={set('openingBalance')} />
            </Field>
          </div>
        )}
        <ErrorText msg={err} />
        <div className="flex gap-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary flex-1" disabled={busy}>
            {busy ? 'Saving…' : customer ? 'Save changes' : 'Create customer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// Edit / status / reset-password buttons with confirmation dialogs. onDone refreshes the parent.
export default function CustomerActions({ c, onDone }: { c: any; onDone: () => void }) {
  const { toast } = useApp();
  const [m, setM] = useState<'edit' | 'status' | 'reset' | ''>('');
  const [target, setTarget] = useState('');
  const [reason, setReason] = useState('');
  const [link, setLink] = useState<any>(null);
  const [err, setErr] = useState('');

  const ask = (s: string) => {
    setTarget(s);
    setReason('');
    setErr('');
    setM('status');
  };
  const doStatus = async () => {
    try {
      await api.post(`/admin/customers/${c.id}/status`, { status: target, reason });
      setM('');
      toast(`${c.name} is now ${target}`);
      onDone();
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  const doReset = async () => {
    try {
      setLink((await api.post(`/admin/customers/${c.id}/reset-password`)).data);
      setM('');
      onDone();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        <button className="btn-ghost !px-2.5 !py-1.5" onClick={() => setM('edit')}>
          <Pencil size={14} />
          Edit
        </button>
        {c.status !== 'suspended' && (
          <button className="btn-ghost !px-2.5 !py-1.5 !text-red-500" onClick={() => ask('suspended')}>
            <ShieldAlert size={14} />
            Suspend
          </button>
        )}
        {c.status === 'suspended' && (
          <button className="btn-ghost !px-2.5 !py-1.5" onClick={() => ask('active')}>
            <ShieldCheck size={14} />
            Reactivate
          </button>
        )}
        {c.status === 'active' && (
          <button className="btn-ghost !px-2.5 !py-1.5" onClick={() => ask('inactive')}>
            Deactivate
          </button>
        )}
        {c.status === 'inactive' && (
          <button className="btn-ghost !px-2.5 !py-1.5" onClick={() => ask('active')}>
            Activate
          </button>
        )}
        <button
          className="btn-ghost !px-2.5 !py-1.5"
          onClick={() => {
            setErr('');
            setM('reset');
          }}
        >
          <KeyRound size={14} />
          Reset password
        </button>
      </div>
      {m === 'edit' && (
        <CustomerForm
          customer={c}
          onClose={() => setM('')}
          onSaved={() => {
            setM('');
            toast('Customer updated');
            onDone();
          }}
        />
      )}
      {m === 'status' && (
        <Modal onClose={() => setM('')}>
          <h2 className="text-lg font-extrabold">
            Confirm: set {c.name} to {target}?
          </h2>
          <p className="mt-2 text-sm text-muted">
            {target === 'active'
              ? 'The customer will be able to sign in again.'
              : 'The customer is signed out immediately and cannot sign in until the account is active again.'}
          </p>
          <Field label="Reason (optional, shown to the customer)">
            <input className="input mt-1" maxLength={120} value={reason} onChange={e => setReason(e.target.value)} />
          </Field>
          <div className="mt-2">
            <ErrorText msg={err} />
          </div>
          <div className="mt-4 flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setM('')}>
              Cancel
            </button>
            <button className={`btn flex-1 text-white ${target === 'active' ? 'bg-royal' : 'bg-red-600'}`} onClick={doStatus}>
              Confirm
            </button>
          </div>
        </Modal>
      )}
      {m === 'reset' && (
        <Modal onClose={() => setM('')}>
          <h2 className="text-lg font-extrabold">Reset password for {c.name}?</h2>
          <p className="mt-2 text-sm text-muted">
            The current password stops working and the customer is signed out. You will get a one-time link to share.
          </p>
          <div className="mt-2">
            <ErrorText msg={err} />
          </div>
          <div className="mt-4 flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setM('')}>
              Cancel
            </button>
            <button className="btn-primary flex-1" onClick={doReset}>
              Reset and create link
            </button>
          </div>
        </Modal>
      )}
      {link && <LinkModal title="Password reset link" res={link} onClose={() => setLink(null)} />}
    </>
  );
}
