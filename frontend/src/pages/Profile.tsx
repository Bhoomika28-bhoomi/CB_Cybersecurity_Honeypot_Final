import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api, errMsg, fdate } from '../services/api';
import { ErrorText, Field, PageHead } from '../components/ui';

export default function Profile() {
  const { user, setUser, logout, theme, toggleTheme, lang, setLang, toast } = useApp(); const nav = useNavigate();
  const [f, setF] = useState({ phone: user.phone || '', address: user.address || '' }); const [err, setErr] = useState('');
  const [pw, setPw] = useState({ current: '', password: '', again: '' }); const [pErr, setPErr] = useState('');
  const save = async (e: any) => { e.preventDefault(); setErr(''); try { setUser((await api.put('/profile', f)).data); toast('Profile saved'); } catch (x) { setErr(errMsg(x)); } };
  const change = async (e: any) => { e.preventDefault(); setPErr(''); if (pw.password !== pw.again) return setPErr('New passwords do not match.');
    try { const r = await api.post('/me/password', { current: pw.current, password: pw.password }); localStorage.setItem('cb_token', r.data.token); setPw({ current: '', password: '', again: '' }); toast('Password changed'); } catch (x) { setPErr(errMsg(x)); } };
  const ro = (l: string, v: string) => <Field label={l}><input className="input opacity-70" value={v} readOnly /></Field>;
  return (
    <div><PageHead title="Profile and settings" sub="Name, email and date of birth can only be changed by the bank." />
      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={save} className="card space-y-3"><div className="flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-full bg-royal text-xl font-extrabold text-white">{user.name[0]}</div><div><p className="font-extrabold">{user.name}</p><p className="text-sm text-muted">Customer ID {user.customerId}</p></div></div>
          <div className="grid gap-3 sm:grid-cols-2">{ro('Email', user.email)}{ro('Date of birth', user.dob ? fdate(user.dob) : '')}</div>
          <Field label="Mobile number"><input className="input" inputMode="numeric" maxLength={10} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="Address"><textarea className="input" rows={2} value={f.address} onChange={e => setF({ ...f, address: e.target.value })} /></Field><ErrorText msg={err} /><button className="btn-primary">Save changes</button></form>
        <div className="space-y-5">
          <form onSubmit={change} className="card space-y-3"><h2 className="font-extrabold">Change password</h2>
            <Field label="Current password"><input className="input" type="password" autoComplete="current-password" value={pw.current} onChange={e => setPw({ ...pw, current: e.target.value })} /></Field>
            <Field label="New password (10+ characters, letter and number)"><input className="input" type="password" autoComplete="new-password" value={pw.password} onChange={e => setPw({ ...pw, password: e.target.value })} /></Field>
            <Field label="Confirm new password"><input className="input" type="password" autoComplete="new-password" value={pw.again} onChange={e => setPw({ ...pw, again: e.target.value })} /></Field><ErrorText msg={pErr} /><button className="btn-primary">Update password</button></form>
          <div className="card space-y-4"><h2 className="font-extrabold">Preferences</h2>
            <Field label="Language"><select className="input" value={lang} onChange={e => setLang(e.target.value as any)}><option value="en">English</option><option value="kn">ಕನ್ನಡ (Kannada)</option><option value="hi">हिन्दी (Hindi)</option></select></Field>
            <div className="flex items-center justify-between"><span className="text-sm font-semibold">Dark mode</span><button role="switch" aria-checked={theme === 'dark'} aria-label="Dark mode" onClick={toggleTheme} className={`h-7 w-12 rounded-full p-1 transition ${theme === 'dark' ? 'bg-royal' : 'bg-line'}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${theme === 'dark' ? 'translate-x-5' : ''}`} /></button></div>
            <button className="btn-ghost" onClick={() => { logout(); nav('/login'); }}><LogOut size={16} />Sign out</button></div>
        </div>
      </div></div>
  );
}
