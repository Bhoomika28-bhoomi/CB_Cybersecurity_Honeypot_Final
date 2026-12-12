import { useState } from 'react';
import { CheckCircle2, Trash2, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api, errMsg, inr } from '../services/api';
import { DemoNote, ErrorText, Field, Modal, PageHead } from '../components/ui';

export default function Transfer() {
  const { user, setUser, toast } = useApp();
  const [b, setB] = useState({ name: '', account: '', ifsc: '', nickname: '' }); const [bErr, setBErr] = useState('');
  const [f, setF] = useState({ beneficiaryId: '', amount: '', mode: 'UPI', note: '' }); const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false); const [receipt, setReceipt] = useState<any>(null); const [busy, setBusy] = useState(false);
  const ben = user.beneficiaries.find((x: any) => x.id === f.beneficiaryId);
  const addB = async (e: any) => { e.preventDefault(); setBErr(''); try { setUser((await api.post('/beneficiaries', b)).data); setB({ name: '', account: '', ifsc: '', nickname: '' }); toast('Beneficiary added'); } catch (x) { setBErr(errMsg(x)); } };
  const delB = async (id: string) => { try { setUser((await api.delete('/beneficiaries/' + id)).data); if (f.beneficiaryId === id) setF({ ...f, beneficiaryId: '' }); toast('Beneficiary removed'); } catch (x) { toast(errMsg(x), true); } };
  const review = (e: any) => { e.preventDefault(); setErr(''); if (!ben) return setErr('Choose a beneficiary.'); if (!(Number(f.amount) > 0)) return setErr('Enter an amount greater than zero.'); setConfirm(true); };
  const pay = async () => { setBusy(true); try { const r = await api.post('/transfer', f); setUser(r.data.user); setReceipt(r.data.receipt); setConfirm(false); setF({ ...f, amount: '', note: '' }); } catch (x) { setConfirm(false); setErr(errMsg(x)); } finally { setBusy(false); } };
  return (
    <div>
      <PageHead title="Money Transfer" sub={`Available balance: ${inr(user.account.balance)}`} /><DemoNote />
      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={review} className="card space-y-3"><h2 className="font-extrabold">Send money</h2>
          <Field label="Beneficiary"><select className="input" value={f.beneficiaryId} onChange={e => setF({ ...f, beneficiaryId: e.target.value })}><option value="">Select…</option>{user.beneficiaries.map((x: any) => <option key={x.id} value={x.id}>{x.name} · {x.account.slice(-4).padStart(x.account.length, '•')}</option>)}</select></Field>
          <Field label="Mode"><select className="input" value={f.mode} onChange={e => setF({ ...f, mode: e.target.value })}>{['UPI', 'IMPS', 'NEFT', 'RTGS'].map(m => <option key={m}>{m}</option>)}</select></Field>
          <Field label="Amount (₹)"><input className="input" type="number" min="1" step="0.01" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></Field>
          <Field label="Note (optional)"><input className="input" maxLength={40} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></Field>
          <ErrorText msg={err} /><button className="btn-primary w-full">Review transfer</button></form>
        <div className="space-y-5">
          <div className="card"><h2 className="mb-3 font-extrabold">Beneficiaries</h2>
            {user.beneficiaries.length ? user.beneficiaries.map((x: any) => <div key={x.id} className="flex items-center justify-between border-t border-line py-2 first:border-0"><div><p className="text-sm font-semibold">{x.name}</p><p className="text-xs text-muted">{x.account} · {x.ifsc}</p></div><button aria-label={`Remove ${x.name}`} onClick={() => delB(x.id)} className="text-red-500"><Trash2 size={16} /></button></div>) : <p className="text-sm text-muted">No beneficiaries yet. Add one below.</p>}</div>
          <form onSubmit={addB} className="card space-y-3"><h2 className="font-extrabold">Add beneficiary</h2>
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Name"><input className="input" value={b.name} onChange={e => setB({ ...b, name: e.target.value })} /></Field><Field label="Nickname"><input className="input" value={b.nickname} onChange={e => setB({ ...b, nickname: e.target.value })} /></Field>
              <Field label="Account number"><input className="input" inputMode="numeric" value={b.account} onChange={e => setB({ ...b, account: e.target.value })} /></Field><Field label="IFSC"><input className="input" value={b.ifsc} onChange={e => setB({ ...b, ifsc: e.target.value })} placeholder="CBDM0004321" /></Field></div>
            <ErrorText msg={bErr} /><button className="btn-ghost"><UserPlus size={16} />Add beneficiary</button></form>
        </div>
      </div>
      {confirm && ben && <Modal onClose={() => setConfirm(false)}><h2 className="text-lg font-extrabold">Confirm transfer</h2>
        <dl className="my-4 space-y-2 text-sm">{[['To', ben.name], ['Account', ben.account], ['Mode', f.mode], ['Amount', inr(Number(f.amount))]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="font-bold">{v}</dd></div>)}</dl>
        <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => setConfirm(false)}>Cancel</button><button className="btn-primary flex-1" onClick={pay} disabled={busy}>{busy ? 'Sending…' : 'Confirm and send'}</button></div></Modal>}
      {receipt && <Modal onClose={() => setReceipt(null)}><CheckCircle2 className="mb-2 text-emerald-500" size={36} /><h2 className="text-lg font-extrabold">Transfer successful</h2><p className="mt-1 text-sm text-muted">{receipt.desc}</p><p className="mt-3 text-2xl font-extrabold">{inr(receipt.amount)}</p><p className="mt-1 text-xs text-muted">Reference {receipt.ref}</p><button className="btn-primary mt-4 w-full" onClick={() => setReceipt(null)}>Done</button></Modal>}
    </div>
  );
}
