import { useState } from 'react';
import { Lock, Unlock, Wifi } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api, errMsg, inr } from '../services/api';
import { DemoNote, PageHead } from '../components/ui';

export default function Cards() {
  const { user, setUser, toast } = useApp(); const c = user.card; const [limit, setLimit] = useState(c.limit);
  const upd = async (body: any, msg: string) => { try { setUser((await api.post('/card', body)).data); toast(msg); } catch (e) { toast(errMsg(e), true); } };
  return (
    <div><PageHead title="Card Services" sub="Manage your debit card." /><DemoNote>Never share your card number, CVV or PIN with anyone.</DemoNote>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`relative h-52 overflow-hidden rounded-2xl bg-gradient-to-br from-navy to-royal p-6 text-white transition ${c.blocked ? 'grayscale opacity-70' : ''}`}>
          <div className="flex justify-between"><b className="text-lg">Citris Debit</b><Wifi className="rotate-90" /></div>
          <p className="mt-10 text-xl tracking-[0.2em]">•••• •••• •••• {c.last4}</p>
          <div className="mt-5 flex justify-between text-sm"><span>{user.name.toUpperCase()}</span><span>{c.expiry}</span></div>
          {c.blocked && <div className="absolute inset-0 grid place-items-center bg-navy/60 text-xl font-extrabold">BLOCKED</div>}
        </div>
        <div className="card space-y-5">
          <div className="flex items-center justify-between"><div><p className="font-extrabold">{c.blocked ? 'Card is blocked' : 'Card is active'}</p><p className="text-sm text-muted">Block to stop all demo card spending.</p></div>
            <button className={c.blocked ? 'btn-primary' : 'btn-ghost'} onClick={() => upd({ blocked: !c.blocked }, c.blocked ? 'Card unblocked' : 'Card blocked')}>{c.blocked ? <><Unlock size={16} />Unblock</> : <><Lock size={16} />Block card</>}</button></div>
          <div className="flex items-center justify-between"><div><p className="font-extrabold">Online payments</p><p className="text-sm text-muted">Allow e-commerce use.</p></div>
            <button role="switch" aria-checked={c.online} aria-label="Online payments" onClick={() => upd({ online: !c.online }, c.online ? 'Online payments off' : 'Online payments on')} className={`h-7 w-12 rounded-full p-1 transition ${c.online ? 'bg-royal' : 'bg-line'}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${c.online ? 'translate-x-5' : ''}`} /></button></div>
          <div><div className="mb-1 flex justify-between"><p className="font-extrabold">Daily limit</p><b>{inr(limit)}</b></div>
            <input type="range" min={5000} max={200000} step={5000} value={limit} onChange={e => setLimit(Number(e.target.value))} className="w-full accent-royal" aria-label="Daily limit" />
            <button className="btn-primary mt-2" disabled={limit === c.limit} onClick={() => upd({ limit }, 'Limit updated')}>Save limit</button></div>
        </div></div></div>
  );
}
