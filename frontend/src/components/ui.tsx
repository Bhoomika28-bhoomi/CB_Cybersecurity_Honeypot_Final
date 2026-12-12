import { ReactNode } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';

export const PageHead = ({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>{right}
  </div>
);
export const DemoNote = ({ children }: { children?: ReactNode }) => (
  <div className="mb-4 flex items-start gap-2 rounded-xl border border-gold/50 bg-gold/10 px-3 py-2 text-xs"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-gold" />
    <span>{children || 'Never share your password, OTP, PIN or CVV with anyone, including bank staff.'}</span></div>
);
export const StatusBadge = ({ s }: { s: string }) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${s === 'active' ? 'bg-emerald-500/15 text-emerald-500' : s === 'suspended' ? 'bg-red-500/15 text-red-500' : 'bg-gold/20 text-gold'}`}>{s}</span>;
export const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="block"><span className="label">{label}</span>{children}</label>;
export const ErrorText = ({ msg }: { msg: string }) => msg ? <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-red-500"><AlertTriangle size={14} />{msg}</p> : null;
export const Tabs = ({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (t: string) => void }) => (
  <div role="tablist" className="mb-4 inline-flex flex-wrap gap-1 rounded-xl border border-line bg-card p-1">
    {tabs.map(t => <button key={t} role="tab" aria-selected={t === value} onClick={() => onChange(t)} className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${t === value ? 'bg-navy text-white' : 'text-muted hover:text-ink'}`}>{t}</button>)}
  </div>
);
export const Modal = ({ children, onClose }: { children: ReactNode; onClose: () => void }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" onClick={onClose}>
    <div role="dialog" aria-modal="true" className="card w-full max-w-md" onClick={e => e.stopPropagation()}>{children}</div>
  </div>
);
export const CATEGORY_COLORS = ['#2150E8', '#F2B01E', '#0A1F44', '#10B981', '#EF4444', '#8B5CF6', '#06B6D4', '#F97316'];
