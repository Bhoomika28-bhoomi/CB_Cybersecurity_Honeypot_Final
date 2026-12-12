import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api, errMsg } from '../services/api';
import { ErrorText, Field } from '../components/ui';

export default function SetPassword() {
  const [sp] = useSearchParams(); const token = sp.get('token') || '';
  const [p, setP] = useState(''); const [p2, setP2] = useState(''); const [err, setErr] = useState(''); const [done, setDone] = useState<string>('');
  const go = async (e: any) => { e.preventDefault(); setErr('');
    if (p !== p2) return setErr('Passwords do not match.');
    try { setDone((await api.post('/auth/set-password', { token, password: p })).data.role); } catch (x) { setErr(errMsg(x)); } };
  return (
    <div className="grid min-h-screen place-items-center p-6"><div className="card w-full max-w-sm space-y-4">
      <div className="flex items-center gap-2"><div className="grid h-10 w-10 place-items-center rounded-xl bg-gold font-extrabold text-navy">C</div><b>Citris Banking</b></div>
      {done ? <><CheckCircle2 className="text-emerald-500" size={32} /><h1 className="text-xl font-extrabold">Password saved</h1><p className="text-sm text-muted">You can now sign in.</p><Link className="btn-primary w-full" to={done === 'admin' ? '/admin/login' : '/login'}>Go to sign in</Link></>
        : !token ? <p className="text-sm text-red-500">This link is missing its token. Ask your administrator for a new one.</p>
        : <form onSubmit={go} className="space-y-3"><h1 className="text-xl font-extrabold">Set your password</h1><p className="text-sm text-muted">Use 10 or more characters with at least one letter and one number.</p>
          <Field label="New password"><input className="input" type="password" autoComplete="new-password" value={p} onChange={e => setP(e.target.value)} /></Field>
          <Field label="Confirm password"><input className="input" type="password" autoComplete="new-password" value={p2} onChange={e => setP2(e.target.value)} /></Field>
          <ErrorText msg={err} /><button className="btn-primary w-full">Save password</button></form>}
    </div></div>
  );
}
