import { Router } from 'express';
import { auth, role, AuthReq } from '../middleware/auth';
import { addLog } from '../database/db';
import { data, save, uid } from '../database/db';
import { answer } from '../services/ai';

const r = Router();
const C = [auth, role('customer')];
import { safe } from './auth';

const note = (u: any, title: string, body: string) => u.notifications.unshift({ id: uid(), date: new Date().toISOString(), title, body, read: false });
const bad = (res: any, error: string) => res.status(400).json({ error });
const money = (v: any) => Math.round(Number(v) * 100) / 100;

function debit(u: any, amount: number, desc: string, category: string) {
  if (!(amount > 0)) return 'Enter an amount greater than zero.';
  if (amount > u.account.balance) return 'Insufficient balance for this payment.';
  u.account.balance = money(u.account.balance - amount);
  const t = { id: uid(), date: new Date().toISOString(), desc, category, type: 'debit', amount, ref: 'CB' + uid().toUpperCase() };
  u.transactions.unshift(t); addLog({ id: u.id, name: u.name, role: 'customer' }, 'transaction.' + category.toLowerCase(), u.id, desc + ' · ₹' + amount); return t;
}



r.post('/beneficiaries', ...C, (req: AuthReq, res) => {
  const { name, account, ifsc, nickname } = req.body || {};
  if (!name || !/^\d{9,18}$/.test(account || '')) return bad(res, 'Enter a name and a 9-18 digit account number.');
  if (!/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(ifsc || '')) return bad(res, 'IFSC must look like ABCD0123456.');
  req.user.beneficiaries.push({ id: uid(), name, account, ifsc: String(ifsc).toUpperCase(), nickname: nickname || name.split(' ')[0] });
  save(); res.json(safe(req.user));
});
r.delete('/beneficiaries/:id', ...C, (req: AuthReq, res) => { req.user.beneficiaries = req.user.beneficiaries.filter((b: any) => b.id !== req.params.id); save(); res.json(safe(req.user)); });

const LIMITS: Record<string, [number, number]> = { UPI: [1, 100000], IMPS: [1, 500000], NEFT: [1, 10000000], RTGS: [200000, 10000000] };
r.post('/transfer', ...C, (req: AuthReq, res) => {
  const u = req.user; const { beneficiaryId, amount, mode, note: nt } = req.body || {};
  const b = u.beneficiaries.find((x: any) => x.id === beneficiaryId); const amt = money(amount);
  if (!b) return bad(res, 'Choose a beneficiary.');
  if (!LIMITS[mode]) return bad(res, 'Choose a transfer mode.');
  const [lo, hi] = LIMITS[mode];
  if (amt < lo || amt > hi) return bad(res, `${mode} accepts ₹${lo.toLocaleString('en-IN')} to ₹${hi.toLocaleString('en-IN')}.`);
  const t = debit(u, amt, `${mode} to ${b.name}${nt ? ' - ' + nt : ''}`, 'Transfer');
  if (typeof t === 'string') return bad(res, t);
  note(u, 'Transfer successful', `₹${amt.toLocaleString('en-IN')} sent to ${b.name} via ${mode}.`); save();
  res.json({ user: safe(u), receipt: t });
});
r.post('/bills', ...C, (req: AuthReq, res) => {
  const { type, provider, consumer, amount } = req.body || {}; const amt = money(amount);
  if (!['Electricity', 'Mobile recharge', 'Water bill', 'Internet bill'].includes(type)) return bad(res, 'Choose a bill type.');
  if (!provider || !consumer || String(consumer).length < 4) return bad(res, 'Enter the provider and a consumer or mobile number.');
  const t = debit(req.user, amt, `${type} - ${provider} (${consumer})`, 'Utilities');
  if (typeof t === 'string') return bad(res, t);
  note(req.user, 'Bill paid', `${type} payment of ₹${amt.toLocaleString('en-IN')} completed.`); save();
  res.json({ user: safe(req.user), receipt: t });
});
r.post('/card', ...C, (req: AuthReq, res) => {
  const c = req.user.card; const { blocked, limit, online } = req.body || {};
  if (typeof blocked === 'boolean') { c.blocked = blocked; note(req.user, blocked ? 'Card blocked' : 'Card unblocked', `debit card ending ${c.last4} is now ${blocked ? 'blocked' : 'active'}.`); }
  if (limit !== undefined) { const l = Number(limit); if (!(l >= 5000 && l <= 200000)) return bad(res, 'Daily limit must be between ₹5,000 and ₹2,00,000.'); c.limit = l; }
  if (typeof online === 'boolean') c.online = online;
  save(); res.json(safe(req.user));
});

const stage = (c: any) => { const m = (Date.now() - new Date(c.date).getTime()) / 60000; return m < 0.5 ? 'Registered' : m < 2 ? 'Under review' : 'Resolved'; };
r.get('/complaints', ...C, (req: AuthReq, res) => res.json(req.user.complaints.map((c: any) => ({ ...c, status: stage(c) }))));
r.post('/complaints', ...C, (req: AuthReq, res) => {
  const { category, subject, details } = req.body || {};
  if (!category || !subject || String(details || '').length < 10) return bad(res, 'Add a category, subject and at least 10 characters of detail.');
  const c = { id: uid(), ref: 'CMP' + Date.now().toString().slice(-8), category, subject, details, date: new Date().toISOString() };
  req.user.complaints.unshift(c); note(req.user, 'Complaint registered', `Reference ${c.ref}`); save(); res.json({ ...c, status: 'Registered' });
});
r.post('/contact', ...C, (req: AuthReq, res) => {
  const { subject, message } = req.body || {};
  if (!subject || String(message || '').length < 10) return bad(res, 'Add a subject and a message of at least 10 characters.');
  const ref = 'TKT' + Date.now().toString().slice(-8);
  data().tickets.push({ ref, user: req.user.id, subject, message, date: new Date().toISOString() }); note(req.user, 'Support ticket created', `Reference ${ref}`); save(); res.json({ ref });
});
r.post('/notifications/read', ...C, (req: AuthReq, res) => { req.user.notifications.forEach((n: any) => (n.read = true)); save(); res.json(safe(req.user)); });

r.post('/chat', ...C, async (req: AuthReq, res) => {
  const { message, lang } = req.body || {}; const u = req.user;
  if (!message || !String(message).trim()) return bad(res, 'Type a message first.');
  const out = await answer(String(message).slice(0, 1000), lang || 'en', u, u.chat);
  u.chat.push({ id: uid(), role: 'user', text: message, at: new Date().toISOString() }, { id: uid(), role: 'ai', text: out.reply, source: out.source, at: new Date().toISOString() });
  u.chat = u.chat.slice(-60); save(); res.json(out);
});
r.delete('/chat', ...C, (req: AuthReq, res) => { req.user.chat = []; save(); res.json({ ok: true }); });

r.put('/profile', ...C, (req: AuthReq, res) => {
  const u = req.user; const { phone, address, language } = req.body || {};
  if (phone !== undefined) { if (!/^[6-9]\d{9}$/.test(phone)) return bad(res, 'Enter a valid 10-digit mobile number.'); u.phone = phone; }
  if (address !== undefined) { if (String(address).trim().length < 5) return bad(res, 'Enter your full address.'); u.address = String(address).trim().slice(0, 200); }
  if (language && ['en', 'kn', 'hi'].includes(language)) u.language = language;
  addLog({ id: u.id, name: u.name, role: 'customer' }, 'profile.update', u.id, 'Customer updated own profile'); save(); res.json(safe(u));
});

export default r;
