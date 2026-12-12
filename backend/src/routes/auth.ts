import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { SECRET, passwordOk, PASSWORD_RULE } from '../config';
import { addLog, data, save, sha } from '../database/db';
import { auth, AuthReq } from '../middleware/auth';
import { normalizeIp, trackAdminLoginFailure, trackCustomerLoginFailure } from '../services/securityEngine';

const r = Router();
export const safe = (u: any) => {
  const { passHash, invite, tokenVersion, ...rest } = u;
  return rest;
};
const sign = (u: any) => jwt.sign({ id: u.id, role: u.role, v: u.tokenVersion }, SECRET, { expiresIn: '2h' });
const bad = (res: any, error: string, code = 400) => res.status(code).json({ error });

// In-memory brute-force guard using configurable rate-limit settings from db.securityConfig
const fails = new Map<string, { n: number; t: number }>();
const key = (req: any, email: string) => `${normalizeIp(req.ip)}|${String(email).toLowerCase()}`;

const login = (role: 'admin' | 'customer') => (req: any, res: any) => {
  const { email, password } = req.body || {};
  const cfg = data().securityConfig;
  const maxAttempts = cfg.rateLimitMaxAttempts || 5;
  const windowMs = (cfg.rateLimitWindowMinutes || 15) * 60_000;
  const k = key(req, email);
  const f = fails.get(k);
  const ip = normalizeIp(req.ip);

  if (f && f.n >= maxAttempts && Date.now() - f.t < windowMs) {
    if (role === 'admin') {
      trackAdminLoginFailure({
        sourceIp: ip,
        attemptedEmail: String(email || ''),
        reason: `Admin login rate limit (${maxAttempts} attempts / ${cfg.rateLimitWindowMinutes}m) triggered.`,
      });
    } else {
      trackCustomerLoginFailure({ sourceIp: ip, attemptedEmail: String(email || '') });
    }
    return bad(res, `Too many attempts. Try again in ${cfg.rateLimitWindowMinutes} minutes.`, 429);
  }

  const u = data().users.find(x => x.role === role && x.email === String(email || '').toLowerCase());
  if (!u || !u.passHash || !bcrypt.compareSync(String(password || ''), u.passHash)) {
    fails.set(k, { n: (f && Date.now() - f.t < windowMs ? f.n : 0) + 1, t: Date.now() });
    addLog({ id: u?.id || 'unknown', name: String(email || '').slice(0, 80), role }, 'login.failed', u?.id || '', `Invalid credentials from ${ip}`);
    if (role === 'admin') {
      trackAdminLoginFailure({ sourceIp: ip, attemptedEmail: String(email || '') });
    } else {
      trackCustomerLoginFailure({ sourceIp: ip, attemptedEmail: String(email || ''), customerId: u?.customerId });
    }
    save();
    return bad(res, 'Email or password is incorrect.', 401);
  }

  if (role === 'customer' && u.status !== 'active') {
    return bad(res, `Your account is ${u.status}. Contact Citris Banking for help.`, 403);
  }

  fails.delete(k);
  u.lastLogin = new Date().toISOString();
  u.lastLoginIp = ip;
  addLog(u, 'login.success', u.id, `Signed in from ${ip}`);
  save();
  res.json({ token: sign(u), user: safe(u) });
};

r.post('/auth/admin/login', login('admin'));
r.post('/auth/customer/login', login('customer'));

r.post('/auth/set-password', (req, res) => {
  const { token, password } = req.body || {};
  if (!passwordOk(password)) return bad(res, PASSWORD_RULE);
  const h = sha(String(token || ''));
  const u = data().users.find(x => x.invite && x.invite.hash === h && x.invite.exp > Date.now());
  if (!u) return bad(res, 'This link is invalid or has expired. Ask your bank administrator for a new one.');
  u.passHash = bcrypt.hashSync(password, 12);
  u.invite = null;
  u.tokenVersion++;
  addLog(u, 'password.set', u.id, 'Password set via secure link');
  save();
  res.json({ ok: true, role: u.role });
});

r.get('/me', auth, (req: AuthReq, res) => res.json(safe(req.user)));
r.post('/me/password', auth, (req: AuthReq, res) => {
  const u = req.user;
  const { current, password } = req.body || {};
  if (!bcrypt.compareSync(String(current || ''), u.passHash)) return bad(res, 'Current password is incorrect.');
  if (!passwordOk(password)) return bad(res, PASSWORD_RULE);
  if (current === password) return bad(res, 'Choose a password different from the current one.');
  u.passHash = bcrypt.hashSync(password, 12);
  u.tokenVersion++;
  addLog(u, 'password.change', u.id);
  save();
  res.json({ token: sign(u) });
});

export default r;
