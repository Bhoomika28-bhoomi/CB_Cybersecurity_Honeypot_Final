import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api, errMsg } from '../services/api';
import { ErrorText, Field } from '../components/ui';

export default function Auth({ role }: { role: 'customer' | 'admin' }) {
  const { login } = useApp(); const admin = role === 'admin';
  const [f, setF] = useState({ email: '', password: '' }); const [show, setShow] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e: any) => {
    e.preventDefault(); setErr('');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter a valid email address.'); if (!f.password) return setErr('Enter your password.');
    setBusy(true);
    try { const r = await api.post(`/auth/${role}/login`, f); login(r.data.token, r.data.user); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-navy to-royal p-12 text-white lg:flex">
        <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-gold text-lg font-extrabold text-navy">C</div><span className="text-lg font-extrabold">Citris Banking</span></div>
        <div><h1 className="max-w-md text-4xl font-extrabold leading-tight">{admin ? 'Manage every customer account from one place.' : 'Your money, your accounts, one secure sign-in.'}</h1>
          <p className="mt-4 max-w-md text-white/75">{admin ? 'Authorised administrators only. All actions are logged.' : 'Check balances, move money, pay bills and ask Citris Assistant in English, Kannada or Hindi.'}</p></div>
        <p className="text-xs text-white/60">© {new Date().getFullYear()} Citris Banking</p>
      </div>
      <div className="grid place-items-center p-6">
        <form onSubmit={submit} className="card w-full max-w-sm space-y-4" noValidate>
          <div><h2 className="text-2xl font-extrabold">{admin ? 'Administrator sign in' : 'Customer sign in'}</h2>
            <p className="mt-1 text-sm text-muted">{admin ? 'Staff access to the Citris Banking console.' : 'Use the credentials from your bank. Accounts are opened by Citris Banking.'}</p></div>
          <Field label="Email"><input className="input" type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} autoComplete="username" /></Field>
          <Field label="Password"><div className="relative"><input className="input pr-10" type={show ? 'text' : 'password'} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="current-password" />
            <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-3 top-3 text-muted">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></Field>
          <ErrorText msg={err} />
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <div className="flex items-start gap-2 rounded-xl bg-app p-2.5 text-xs text-muted"><ShieldCheck size={16} className="shrink-0 text-royal" />Citris Banking never asks for your OTP, PIN or CVV.</div>
          <Link to={admin ? '/login' : '/admin/login'} className="block text-center text-sm font-semibold text-royal">{admin ? 'Customer? Sign in here' : 'Bank staff? Administrator sign in'}</Link>
        </form>
      </div>
    </div>
  );
}
