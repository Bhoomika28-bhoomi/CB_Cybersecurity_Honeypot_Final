import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bot, Mic, Send, Trash2, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SPEECH } from '../context/i18n';
import { api, errMsg } from '../services/api';
import { DemoNote, PageHead } from '../components/ui';

const SUGGEST: Record<string, string[]> = {
  en: ['What is my balance?', 'Difference between NEFT and RTGS?', 'How do I block my debit card?', 'Tell me about fixed deposits', 'How to stay safe from fraud?'],
  kn: ['ನನ್ನ ಬ್ಯಾಲೆನ್ಸ್ ಎಷ್ಟು?', 'UPI ಎಂದರೇನು?', 'ಶಿಕ್ಷಣ ಸಾಲದ ಬಗ್ಗೆ ಹೇಳಿ', 'ಸುರಕ್ಷತಾ ಸಲಹೆಗಳು'],
  hi: ['मेरा बैलेंस कितना है?', 'UPI क्या है?', 'एजुकेशन लोन के बारे में बताएँ', 'सुरक्षा सुझाव'],
};
const QUICK = [['Balance', 'What is my balance?'], ['UPI', 'Explain UPI'], ['Loans', 'Tell me about personal loan'], ['Cards', 'How do I block my debit card?'], ['Statement', 'How do I get my statement?']];

export default function Chat() {
  const { user, setUser, lang, toast } = useApp(); const nav = useNavigate(); const [sp, setSp] = useSearchParams();
  const [msgs, setMsgs] = useState<any[]>(user.chat); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const [speak, setSpeak] = useState(false); const [listening, setListening] = useState(false); const end = useRef<HTMLDivElement>(null);
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; const canTTS = 'speechSynthesis' in window;
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);
  const say = (s: string) => { if (!canTTS) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = SPEECH[lang as 'en']; speechSynthesis.speak(u); };
  const send = async (m: string) => {
    const q = m.trim(); if (!q || busy) return; setText(''); setBusy(true);
    setMsgs(x => [...x, { id: 'u' + Date.now(), role: 'user', text: q }]);
    try { const r = await api.post('/chat', { message: q, lang }); setMsgs(x => [...x, { id: 'a' + Date.now(), role: 'ai', text: r.data.reply, source: r.data.source }]); if (speak) say(r.data.reply); }
    catch (e) { setMsgs(x => [...x, { id: 'e' + Date.now(), role: 'ai', text: errMsg(e), error: true }]); } finally { setBusy(false); }
  };
  useEffect(() => { const a = sp.get('ask'); if (a) { setSp({}); send(a); } /* eslint-disable-next-line */ }, []);
  const clear = async () => { try { await api.delete('/chat'); setMsgs([]); setUser({ ...user, chat: [] }); speechSynthesis?.cancel(); } catch (e) { toast(errMsg(e), true); } };
  const listen = () => {
    if (!SR) return toast('Voice input is not supported in this browser. Try Chrome or Edge.', true);
    const r = new SR(); r.lang = SPEECH[lang as 'en']; r.onstart = () => setListening(true); r.onend = () => setListening(false);
    r.onerror = () => { setListening(false); toast('Could not hear you. Check microphone permission.', true); };
    r.onresult = (e: any) => setText(e.results[0][0].transcript); r.start();
  };
  return (
    <div className="flex h-[calc(100vh-7.5rem)] flex-col">
      <PageHead title="Citris Assistant" sub="Ask about balance, transfers, deposits, loans, cards and security." right={<div className="flex gap-2">
        <button className="btn-ghost" onClick={() => { setSpeak(!speak); if (speak) speechSynthesis?.cancel(); }} aria-pressed={speak}>{speak ? <Volume2 size={16} /> : <VolumeX size={16} />}Read aloud</button>
        <button className="btn-ghost" onClick={clear}><Trash2 size={16} />Clear</button></div>} />
      <DemoNote>Never share OTPs, PINs or passwords in chat. Replies come from the AI API when a key is set, otherwise from the built-in FAQ.</DemoNote>
      <div className="card flex-1 space-y-3 overflow-y-auto !p-4" aria-live="polite">
        {!msgs.length && <div className="grid h-full place-items-center text-center text-muted"><div><Bot className="mx-auto mb-2 text-royal" size={36} /><p className="font-semibold text-ink">How can I help today?</p><p className="text-sm">Pick a suggestion below or type your question.</p></div></div>}
        {msgs.map(m => <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.role === 'user' ? 'rounded-br-sm bg-royal text-white' : m.error ? 'bg-red-500/10 text-red-500' : 'rounded-bl-sm bg-app'}`}>
            <p className="whitespace-pre-wrap">{m.text}</p>
            {m.role === 'ai' && !m.error && <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">{m.source === 'ai' ? 'AI answer' : 'Built-in FAQ'}{canTTS && <button aria-label="Read aloud" onClick={() => say(m.text)}><Volume2 size={13} /></button>}</div>}</div></div>)}
        {busy && <div className="flex" aria-label="Assistant is typing"><div className="flex gap-1 rounded-2xl bg-app px-4 py-3">{[0, 1, 2].map(i => <span key={i} className="dot h-2 w-2 rounded-full bg-muted" style={{ animationDelay: i * 0.15 + 's' }} />)}</div></div>}
        <div ref={end} />
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{(SUGGEST[lang] || SUGGEST.en).map(s => <button key={s} onClick={() => send(s)} className="shrink-0 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold hover:border-royal">{s}</button>)}</div>
      <div className="mt-1 flex gap-2 overflow-x-auto pb-1">{QUICK.map(([l, q]) => <button key={l} onClick={() => send(q)} className="shrink-0 rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-white">{l}</button>)}
        <button onClick={() => nav('/transfer')} className="shrink-0 rounded-lg bg-gold px-3 py-1.5 text-xs font-bold text-navy">Open Transfer</button></div>
      <form onSubmit={e => { e.preventDefault(); send(text); }} className="mt-2 flex gap-2">
        <input className="input" value={text} onChange={e => setText(e.target.value)} placeholder="Type your question…" aria-label="Message" maxLength={500} />
        <button type="button" className={`btn-ghost ${listening ? '!border-red-500 !text-red-500' : ''}`} onClick={listen} aria-label="Voice input"><Mic size={18} /></button>
        <button className="btn-primary" disabled={busy || !text.trim()} aria-label="Send"><Send size={18} /></button>
      </form>
    </div>
  );
}
