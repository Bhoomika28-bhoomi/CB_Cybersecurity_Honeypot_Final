import { useState } from 'react';
import { Droplets, Phone, Wifi, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api, errMsg, inr } from '../services/api';
import { DemoNote, ErrorText, Field, PageHead } from '../components/ui';

const TYPES = [
  { name: 'Electricity', icon: Zap, providers: ['BESCOM', 'MESCOM', 'HESCOM'], label: 'Consumer number' },
  { name: 'Mobile recharge', icon: Phone, providers: ['Airtel', 'Jio', 'Vi'], label: 'Mobile number' },
  { name: 'Water bill', icon: Droplets, providers: ['BWSSB', 'Municipal Water Board'], label: 'RR / consumer number' },
  { name: 'Internet bill', icon: Wifi, providers: ['ACT Fibernet', 'Airtel Xstream', 'JioFiber'], label: 'Customer ID' },
];
export default function Bills() {
  const { user, setUser, toast } = useApp(); const [i, setI] = useState(0); const T = TYPES[i];
  const [provider, setProvider] = useState(T.providers[0]); const [consumer, setConsumer] = useState(''); const [amount, setAmount] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const pick = (n: number) => { setI(n); setProvider(TYPES[n].providers[0]); setErr(''); };
  const pay = async (e: any) => { e.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api.post('/bills', { type: T.name, provider, consumer, amount }); setUser(r.data.user); setConsumer(''); setAmount(''); toast(`Paid ${inr(r.data.receipt.amount)} · ${r.data.receipt.ref}`); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  const recent = user.transactions.filter((x: any) => x.category === 'Utilities').slice(0, 5);
  return (
    <div><PageHead title="Bill Payments" sub={`Balance ${inr(user.account.balance)}`} /><DemoNote />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">{TYPES.map((x, n) => <button key={x.name} onClick={() => pick(n)} className={`card flex items-center gap-3 !p-4 text-left transition ${n === i ? '!border-royal ring-2 ring-royal/30' : ''}`}><x.icon className="text-royal" size={22} /><span className="text-sm font-bold">{x.name}</span></button>)}</div>
      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={pay} className="card space-y-3"><h2 className="font-extrabold">Pay {T.name.toLowerCase()}</h2>
          <Field label="Provider"><select className="input" value={provider} onChange={e => setProvider(e.target.value)}>{T.providers.map(p => <option key={p}>{p}</option>)}</select></Field>
          <Field label={T.label}><input className="input" value={consumer} onChange={e => setConsumer(e.target.value)} /></Field>
          <Field label="Amount (₹)"><input className="input" type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} /></Field>
          <ErrorText msg={err} /><button className="btn-primary w-full" disabled={busy}>{busy ? 'Paying…' : 'Pay now'}</button></form>
        <div className="card"><h2 className="mb-3 font-extrabold">Recent bill payments</h2>{recent.length ? recent.map((x: any) => <div key={x.id} className="flex justify-between border-t border-line py-2 text-sm first:border-0"><span className="truncate pr-3">{x.desc}</span><b>{inr(x.amount)}</b></div>) : <p className="text-sm text-muted">No bill payments yet.</p>}</div>
      </div></div>
  );
}
