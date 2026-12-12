import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });
api.interceptors.request.use(c => { const t = localStorage.getItem('cb_token'); if (t) c.headers.Authorization = `Bearer ${t}`; return c; });
api.interceptors.response.use(r => r, e => { if (e?.response?.status === 401 && localStorage.getItem('cb_token') && !String(e.config?.url).includes('/auth/')) { localStorage.removeItem('cb_token'); location.href = '/login'; } return Promise.reject(e); });
export const errMsg = (e: any) => e?.response?.data?.error || (e?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the backend running on port 4000?' : 'Something went wrong. Try again.');
export const inr = (n: number) => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fdate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export function monthly(tx: any[]) {
  const map = new Map<string, any>();
  [...tx].reverse().forEach(t => {
    const d = new Date(t.date); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const m = map.get(k) || { key: k, month: d.toLocaleString('en', { month: 'short' }), income: 0, expense: 0, count: 0 };
    if (t.type === 'credit') m.income += t.amount; else m.expense += t.amount; m.count++; map.set(k, m);
  });
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}
export function byCategory(tx: any[], key?: string) {
  const map: Record<string, number> = {};
  tx.filter(t => t.type === 'debit' && (!key || t.date.slice(0, 7) === key)).forEach(t => (map[t.category] = (map[t.category] || 0) + t.amount));
  return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}
