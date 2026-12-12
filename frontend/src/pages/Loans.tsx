import { useState } from 'react';
import { inr } from '../services/api';
import { DemoNote, Field, PageHead, Tabs } from '../components/ui';

const emi = (p: number, r: number, n: number) => { const i = r / 1200; return i ? (p * i * (1 + i) ** n) / ((1 + i) ** n - 1) : p / n; };
const fd = (p: number, r: number, y: number) => p * (1 + r / 400) ** (4 * y);
const rd = (p: number, r: number, n: number) => { let t = 0; for (let k = 1; k <= n; k++) t += p * (1 + r / 400) ** ((4 * (n - k + 1)) / 12); return t; };
const Num = ({ label, v, set, step = 1 }: { label: string; v: number; set: (n: number) => void; step?: number }) => <Field label={label}><input className="input" type="number" min="0" step={step} value={v} onChange={e => set(Number(e.target.value))} /></Field>;
const Out = ({ rows }: { rows: [string, string][] }) => <div className="space-y-3 rounded-xl bg-navy p-5 text-white">{rows.map(([k, v], i) => <div key={k} className="flex justify-between"><span className="text-white/70">{k}</span><b className={i === 0 ? 'text-2xl text-gold' : ''}>{v}</b></div>)}</div>;

const INFO = [
  ['Personal loan', 'Unsecured loan for travel, medical or family needs.', 'Illustrative rate 10.5% – 14% p.a. · Up to 5 years'],
  ['Education loan', 'Covers tuition, hostel, books and equipment, with a repayment holiday during the course.', 'Illustrative rate 8.5% – 11% p.a. · Up to 15 years'],
];
export default function Loans() {
  const [tab, setTab] = useState('EMI'); const [p, setP] = useState(500000); const [r, setR] = useState(10.5); const [n, setN] = useState(36);
  const e = emi(p, r, n); const m = tab === 'FD' ? fd(p, r, n / 12) : rd(p, r, n);
  return (
    <div><PageHead title="Loans & Deposits" sub="Plan with calculators. Rates are illustrative, not an offer." /><DemoNote>Calculators give estimates only. Ask your bank for actual rates and terms.</DemoNote>
      <div className="mb-5 grid gap-4 md:grid-cols-2">{INFO.map(([t, d, x]) => <div key={t} className="card"><h2 className="font-extrabold">{t}</h2><p className="mt-1 text-sm text-muted">{d}</p><p className="mt-2 text-sm font-semibold text-royal">{x}</p></div>)}</div>
      <Tabs tabs={['EMI', 'FD', 'RD']} value={tab} onChange={t => { setTab(t); setP(t === 'RD' ? 5000 : t === 'FD' ? 100000 : 500000); setR(t === 'EMI' ? 10.5 : 6.5); setN(t === 'FD' ? 36 : t === 'RD' ? 24 : 36); }} />
      <div className="card grid gap-5 md:grid-cols-2"><div className="space-y-3">
        <Num label={tab === 'EMI' ? 'Loan amount (₹)' : tab === 'FD' ? 'Deposit amount (₹)' : 'Monthly instalment (₹)'} v={p} set={setP} /><Num label="Interest rate (% p.a.)" v={r} set={setR} step={0.1} /><Num label="Tenure (months)" v={n} set={setN} /></div>
        {tab === 'EMI' ? <Out rows={[['Monthly EMI', inr(e)], ['Total interest', inr(e * n - p)], ['Total payable', inr(e * n)]]} />
          : <Out rows={[['Maturity value', inr(m)], ['Amount invested', inr(tab === 'FD' ? p : p * n)], ['Interest earned', inr(m - (tab === 'FD' ? p : p * n))]]} />}
      </div></div>
  );
}
