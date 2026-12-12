import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, errMsg } from '../services/api';
import { Lang, tr } from './i18n';

interface Ctx {
  user: any; setUser: (u: any) => void; loading: boolean; login: (t: string, u: any) => void; logout: () => void;
  theme: 'light' | 'dark'; toggleTheme: () => void; lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string;
  toast: (msg: string, bad?: boolean) => void;
}
const C = createContext<Ctx>(null as any);
export const useApp = () => useContext(C);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('cb_token'));
  const [theme, setTheme] = useState<'light' | 'dark'>((localStorage.getItem('cb_theme') as any) || 'light');
  const [lang, setLangS] = useState<Lang>((localStorage.getItem('cb_lang') as Lang) || 'en');
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);

  useEffect(() => { document.documentElement.classList.toggle('dark', theme === 'dark'); localStorage.setItem('cb_theme', theme); }, [theme]);
  useEffect(() => {
    if (!localStorage.getItem('cb_token')) return;
    api.get('/me').then(r => { setUser(r.data); if (r.data.language && !localStorage.getItem('cb_lang')) setLangS(r.data.language); })
      .catch(() => localStorage.removeItem('cb_token')).finally(() => setLoading(false));
  }, []);
  const toast = useCallback((text: string, bad = false) => { setMsg({ text, bad }); setTimeout(() => setMsg(null), 3500); }, []);
  const setLang = (l: Lang) => { setLangS(l); localStorage.setItem('cb_lang', l); if (user) api.put('/profile', { language: l }).catch(e => toast(errMsg(e), true)); };
  const login = (token: string, u: any) => { localStorage.setItem('cb_token', token); setUser(u); };
  const logout = () => { localStorage.removeItem('cb_token'); setUser(null); };
  return (
    <C.Provider value={{ user, setUser, loading, login, logout, theme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'), lang, setLang, t: k => tr(k, lang), toast }}>
      {children}
      {msg && <div role="status" className={`fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${msg.bad ? 'bg-red-600' : 'bg-navy'}`}>{msg.text}</div>}
    </C.Provider>
  );
}
