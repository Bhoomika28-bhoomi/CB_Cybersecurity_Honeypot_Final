import { useState } from 'react';
import { Bot, Landmark, ShieldCheck } from 'lucide-react';
import { Modal } from './ui';

const STEPS = [
  { icon: Landmark, title: 'Welcome to Citris Banking', text: 'Move money, pay bills, manage a card and track spending. Your account was set up by your bank.' },
  { icon: Bot, title: 'Ask Citris Assistant anything', text: 'Chat in English, Kannada or Hindi, use your voice, and hear answers read aloud. It works offline with a built-in FAQ.' },
  { icon: ShieldCheck, title: 'Keep your account safe', text: 'Never share your password, OTP, card PIN or CVV with anyone, including bank staff. Citris Banking will never ask for them.' },
];
export default function Onboarding() {
  const [i, setI] = useState(0); const [show, setShow] = useState(!localStorage.getItem('cb_onboarded'));
  if (!show) return null; const S = STEPS[i]; const done = () => { localStorage.setItem('cb_onboarded', '1'); setShow(false); };
  return (
    <Modal onClose={done}>
      <S.icon className="mb-3 text-royal" size={32} /><h2 className="text-xl font-extrabold">{S.title}</h2><p className="mt-2 text-sm text-muted">{S.text}</p>
      <div className="mt-5 flex items-center justify-between"><button className="btn-ghost" onClick={done}>Skip</button>
        <button className="btn-primary" onClick={() => (i === STEPS.length - 1 ? done() : setI(i + 1))}>{i === STEPS.length - 1 ? 'Start exploring' : 'Next'}</button></div>
    </Modal>
  );
}
