import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, ChevronDown } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api, errMsg, fdate } from '../services/api';
import { DemoNote, ErrorText, Field, PageHead, Tabs } from '../components/ui';

const FAQ = [
  ['How do I add a beneficiary?', 'Open Money Transfer, fill in the name, account number and IFSC under Add beneficiary, then save.'],
  ['What are the transfer limits?', 'UPI up to ₹1 lakh, IMPS up to ₹5 lakh, NEFT any amount, RTGS from ₹2 lakh.'],
  ['How do I block my card?', 'Go to Card Services and choose Block card. You can unblock it any time.'],
  ['Can I download my statement?', 'Yes. Filter transactions on the Accounts page and choose Download CSV.'],
  ['How do transfers work?', 'Transfers are posted to your Citris Banking account immediately and appear in your statement with a reference number.'],
  ['Will the bank ask for my OTP or PIN?', 'Never. Do not share an OTP, PIN, CVV or password with anyone.'],
];
const STATUS: Record<string, string> = { Registered: 'bg-gold/20 text-gold', 'Under review': 'bg-royal/15 text-royal', Resolved: 'bg-emerald-500/15 text-emerald-500' };

export default function Support() {
  const { toast } = useApp(); const [tab, setTab] = useState('FAQ'); const [open, setOpen] = useState(0);
  const [c, setC] = useState({ category: 'Transaction', subject: '', details: '' }); const [list, setList] = useState<any[]>([]); const [err, setErr] = useState('');
  const [m, setM] = useState({ subject: '', message: '' }); const [mErr, setMErr] = useState('');
  const load = () => api.get('/complaints').then(r => setList(r.data)).catch(e => toast(errMsg(e), true));
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); /* eslint-disable-next-line */ }, []);
  const file = async (e: any) => { e.preventDefault(); setErr(''); try { const r = await api.post('/complaints', c); toast('Complaint registered · ' + r.data.ref); setC({ ...c, subject: '', details: '' }); load(); setTab('Track complaints'); } catch (x) { setErr(errMsg(x)); } };
  const contact = async (e: any) => { e.preventDefault(); setMErr(''); try { const r = await api.post('/contact', m); toast('Message sent · ticket ' + r.data.ref); setM({ subject: '', message: '' }); } catch (x) { setMErr(errMsg(x)); } };
  return (
    <div><PageHead title="Support" sub="Find answers, raise a complaint or contact us." /><DemoNote>Replies are handled by the Citris Banking support team.</DemoNote>
      <Tabs tabs={['FAQ', 'Register complaint', 'Track complaints', 'Contact us']} value={tab} onChange={setTab} />
      {tab === 'FAQ' && <div className="space-y-2">{FAQ.map(([q, a], i) => <div key={q} className="card !p-0"><button className="flex w-full items-center justify-between p-4 text-left font-bold" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<ChevronDown size={18} className={open === i ? 'rotate-180' : ''} /></button>{open === i && <p className="px-4 pb-4 text-sm text-muted">{a}</p>}</div>)}
        <Link to="/chat" className="btn-primary mt-3"><Bot size={18} />Still stuck? Ask Citris Assistant</Link></div>}
      {tab === 'Register complaint' && <form onSubmit={file} className="card max-w-xl space-y-3"><Field label="Category"><select className="input" value={c.category} onChange={e => setC({ ...c, category: e.target.value })}>{['Transaction', 'Card', 'Loan', 'Account', 'Other'].map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Subject"><input className="input" value={c.subject} onChange={e => setC({ ...c, subject: e.target.value })} /></Field><Field label="Details"><textarea className="input min-h-28" value={c.details} onChange={e => setC({ ...c, details: e.target.value })} /></Field><ErrorText msg={err} /><button className="btn-primary">Submit complaint</button></form>}
      {tab === 'Track complaints' && <div className="space-y-3">{list.length ? list.map(x => <div key={x.id} className="card flex flex-wrap items-center justify-between gap-2"><div><p className="font-bold">{x.subject}</p><p className="text-xs text-muted">{x.ref} · {x.category} · {fdate(x.date)}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS[x.status]}`}>{x.status}</span></div>) : <p className="card text-sm text-muted">No complaints yet. Register one and track its status here. Status advances automatically in this demo.</p>}</div>}
      {tab === 'Contact us' && <form onSubmit={contact} className="card max-w-xl space-y-3"><Field label="Subject"><input className="input" value={m.subject} onChange={e => setM({ ...m, subject: e.target.value })} /></Field><Field label="Message"><textarea className="input min-h-28" value={m.message} onChange={e => setM({ ...m, message: e.target.value })} /></Field><ErrorText msg={mErr} /><button className="btn-primary">Send message</button></form>}
    </div>
  );
}
