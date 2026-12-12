import { Router } from 'express';
import { APP_URL } from '../config';
import { addLog, data, makeInvite, newCustomer, save, uid } from '../database/db';
import { auth, AuthReq, role } from '../middleware/auth';

const r = Router();
const A = [auth, role('admin')];
const bad = (res: any, error: string, code = 400) => res.status(code).json({ error });
const money = (v: any) => Math.round(Number(v) * 100) / 100;
const TYPES = ['Savings Account', 'Current Account', 'Salary Account'];
const STATUSES = ['active', 'inactive', 'suspended'];
const TX_CATEGORIES = [
  'Deposit',
  'Withdrawal',
  'Salary Credit',
  'UPI',
  'ATM Withdrawal',
  'Online Shopping',
  'Transfer',
  'Utilities',
];

const customers = () => data().users.filter(u => u.role === 'customer');

const row = (u: any) => ({
  id: u.id,
  customerId: u.customerId,
  name: u.name,
  email: u.email,
  phone: u.phone,
  dob: u.dob,
  address: u.address,
  status: u.status,
  createdAt: u.createdAt,
  lastLogin: u.lastLogin,
  lastLoginIp: u.lastLoginIp || null,
  passwordSet: !!u.passHash,
  accountType: u.account.type,
  accountNumber: u.account.number,
  ifsc: u.account.ifsc,
  branch: u.account.branch,
  openingBalance: u.account.openingBalance ?? 0,
  balance: u.account.balance,
  txCount: u.transactions.length,
});

function recomputeBalance(u: any) {
  const opening = Number(u.account.openingBalance ?? 0);
  const credits = u.transactions.filter((t: any) => t.type === 'credit').reduce((s: number, t: any) => s + Number(t.amount || 0), 0);
  const debits = u.transactions.filter((t: any) => t.type === 'debit').reduce((s: number, t: any) => s + Number(t.amount || 0), 0);
  u.account.balance = money(opening + credits - debits);
}

function validate(b: any, id?: string) {
  const name = String(b.name || '').trim();
  const email = String(b.email || '').trim().toLowerCase();
  const address = String(b.address || '').trim();
  if (name.length < 2 || name.length > 80) return 'Enter the full name.';
  if (!/^\S+@\S+\.\S+$/.test(email)) return 'Enter a valid email address.';
  if (!/^[6-9]\d{9}$/.test(String(b.phone || ''))) return 'Enter a valid 10-digit mobile number.';
  const d = new Date(b.dob);
  const age = (Date.now() - d.getTime()) / 3.156e10;
  if (isNaN(+d) || age < 18 || age > 120) return 'Date of birth must show the customer is 18 or older.';
  if (address.length < 5) return 'Enter the full address.';
  if (!TYPES.includes(b.accountType)) return 'Choose an account type.';
  if (data().users.some(u => u.email === email && u.id !== id)) return 'An account with this email already exists.';
  return '';
}

const pick = (b: any) => ({
  name: String(b.name).trim(),
  email: String(b.email).trim().toLowerCase(),
  phone: String(b.phone),
  dob: String(b.dob).slice(0, 10),
  address: String(b.address).trim().slice(0, 200),
  accountType: b.accountType,
});

const find = (id: string) => customers().find(u => u.id === id);
const link = (u: any) => {
  const i = makeInvite(u);
  return { setupLink: `${APP_URL}/set-password?token=${i.raw}`, expiresAt: i.expiresAt };
};

r.get('/admin/stats', ...A, (_q, res) => {
  const c = customers();
  const count = (s: string) => c.filter(u => u.status === s).length;
  const months: Record<string, { customers: number; deposits: number; withdrawals: number }> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i, 1);
    months[d.toISOString().slice(0, 7)] = { customers: 0, deposits: 0, withdrawals: 0 };
  }
  c.forEach(u => {
    const k = u.createdAt.slice(0, 7);
    if (k in months) months[k].customers++;
  });

  const tx = c
    .flatMap(u => u.transactions.map((t: any) => ({ ...t, customerId: u.customerId, customerName: u.name, userId: u.id })))
    .sort((a, b) => b.date.localeCompare(a.date));

  let totalDeposits = 0;
  let totalWithdrawals = 0;
  const categoryTotals: Record<string, { name: string; amount: number; count: number }> = {};
  const accountTypes: Record<string, number> = {};

  c.forEach(u => {
    accountTypes[u.account.type] = (accountTypes[u.account.type] || 0) + 1;
  });

  tx.forEach(t => {
    const amt = Number(t.amount || 0);
    const k = String(t.date || '').slice(0, 7);
    if (t.type === 'credit') {
      totalDeposits += amt;
      if (k in months) months[k].deposits = money(months[k].deposits + amt);
    } else {
      totalWithdrawals += amt;
      if (k in months) months[k].withdrawals = money(months[k].withdrawals + amt);
    }
    if (!categoryTotals[t.category]) categoryTotals[t.category] = { name: t.category, amount: 0, count: 0 };
    categoryTotals[t.category].amount = money(categoryTotals[t.category].amount + amt);
    categoryTotals[t.category].count++;
  });

  const suspiciousLogins = data().securityEvents.filter(e =>
    ['Customer Authentication', 'Admin Authentication'].includes(e.category)
  );

  res.json({
    totalCustomers: c.length,
    active: count('active'),
    inactive: count('inactive'),
    suspended: count('suspended'),
    totalAccounts: c.length,
    totalBalance: money(c.reduce((a, u) => a + Number(u.account.balance || 0), 0)),
    totalDeposits: money(totalDeposits),
    totalWithdrawals: money(totalWithdrawals),
    netFlow: money(totalDeposits - totalWithdrawals),
    totalTransactions: tx.length,
    suspiciousLoginCount: suspiciousLogins.length,
    activeSecurityAlerts: data().securityAlerts.filter(a => a.status !== 'Resolved').length,
    registrationsByMonth: Object.entries(months).map(([k, v]) => ({
      month: new Date(k + '-01').toLocaleString('en', { month: 'short' }),
      customers: v.customers,
      deposits: v.deposits,
      withdrawals: v.withdrawals,
    })),
    transactionsByCategory: Object.values(categoryTotals).sort((a, b) => b.amount - a.amount),
    accountTypeDistribution: Object.entries(accountTypes).map(([name, value]) => ({ name, value })),
    topBalances: [...c]
      .sort((a, b) => b.account.balance - a.account.balance)
      .slice(0, 6)
      .map(row),
    recentRegistrations: [...c].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map(row),
    recentTransactions: tx.slice(0, 8),
    recentActivity: data().logs.slice(0, 10),
  });
});

r.get('/admin/customers', ...A, (req, res) => {
  const q = String(req.query.q || '').toLowerCase().trim();
  const s = String(req.query.status || '');
  res.json(
    customers()
      .filter(
        u =>
          (!s || u.status === s) &&
          (!q ||
            [u.name, u.email, u.customerId, u.phone || '', u.account?.number || ''].some((x: string) =>
              x.toLowerCase().includes(q)
            ))
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(row)
  );
});

r.post('/admin/customers', ...A, (req: AuthReq, res) => {
  const b = req.body || {};
  const e = validate(b);
  if (e) return bad(res, e);
  if (!['active', 'inactive'].includes(b.status)) return bad(res, 'Choose an initial status: active or inactive.');
  const u = newCustomer({ ...pick(b), status: b.status, openingBalance: b.openingBalance });
  const l = link(u);
  data().users.push(u);
  addLog(req.user, 'customer.create', u.id, `${u.customerId} ${u.name}`);
  save();
  res.status(201).json({ customer: row(u), ...l });
});

r.get('/admin/customers/:id', ...A, (req, res) => {
  const u = find(req.params.id);
  if (!u) return bad(res, 'Customer not found.', 404);
  const suspiciousLogins = data().securityEvents.filter(
    e =>
      e.category === 'Customer Authentication' &&
      (e.attemptedUsername === u.email.toLowerCase() || e.metadata?.customerId === u.customerId)
  );
  res.json({
    ...row(u),
    card: u.card,
    beneficiaryCount: u.beneficiaries.length,
    complaints: u.complaints.length,
    transactions: u.transactions.slice(0, 100),
    activity: data().logs.filter(l => l.targetId === u.id || l.actorId === u.id).slice(0, 40),
    suspiciousLogins: suspiciousLogins.slice(0, 30),
  });
});

r.put('/admin/customers/:id', ...A, (req: AuthReq, res) => {
  const u = find(req.params.id);
  if (!u) return bad(res, 'Customer not found.', 404);
  const b = req.body || {};
  const e = validate(b, u.id);
  if (e) return bad(res, e);
  const p = pick(b);
  const { accountType, ...profile } = p;
  Object.assign(u, profile);
  u.account.type = accountType;
  addLog(req.user, 'customer.edit', u.id, u.customerId);
  save();
  res.json(row(u));
});

r.post('/admin/customers/:id/status', ...A, (req: AuthReq, res) => {
  const u = find(req.params.id);
  if (!u) return bad(res, 'Customer not found.', 404);
  const { status, reason } = req.body || {};
  if (!STATUSES.includes(status)) return bad(res, 'Invalid status.');
  if (u.status === status) return bad(res, `Account is already ${status}.`);
  const from = u.status;
  u.status = status;
  if (status !== 'active') u.tokenVersion++;
  u.notifications.unshift({
    id: uid(),
    date: new Date().toISOString(),
    title: `Account ${status}`,
    body: reason ? String(reason).slice(0, 120) : `Your account is now ${status}.`,
    read: false,
  });
  addLog(req.user, 'customer.status', u.id, `${u.customerId}: ${from} → ${status}${reason ? ' (' + String(reason).slice(0, 120) + ')' : ''}`);
  save();
  res.json(row(u));
});

r.post('/admin/customers/:id/reset-password', ...A, (req: AuthReq, res) => {
  const u = find(req.params.id);
  if (!u) return bad(res, 'Customer not found.', 404);
  u.passHash = null;
  u.tokenVersion++;
  const l = link(u);
  addLog(req.user, 'customer.password-reset', u.id, u.customerId);
  save();
  res.json(l);
});

// Admin synthetic transaction management (consistent balance updates)
r.post('/admin/customers/:id/transactions', ...A, (req: AuthReq, res) => {
  const u = find(req.params.id);
  if (!u) return bad(res, 'Customer not found.', 404);
  const { type, category, amount, desc } = req.body || {};
  if (!['credit', 'debit'].includes(type)) return bad(res, 'Transaction type must be credit or debit.');
  if (!TX_CATEGORIES.includes(category)) return bad(res, 'Invalid transaction category.');
  const amt = money(amount);
  if (!(amt > 0) || amt > 10_000_000) return bad(res, 'Enter a valid amount between ₹1 and ₹1,00,00,000.');
  if (type === 'debit' && amt > u.account.balance) {
    return bad(res, 'Insufficient customer balance for debit transaction.');
  }
  const cleanDesc = String(desc || `${category} (${type === 'credit' ? 'Credit' : 'Debit'})`).trim().slice(0, 140);
  const tx = {
    id: uid(),
    date: new Date().toISOString(),
    desc: cleanDesc,
    category,
    type,
    amount: amt,
    ref: 'CB' + uid().toUpperCase(),
  };
  u.transactions.unshift(tx);
  recomputeBalance(u);
  u.notifications.unshift({
    id: uid(),
    date: tx.date,
    title: type === 'credit' ? 'Account credited' : 'Account debited',
    body: `${cleanDesc} · ₹${amt.toLocaleString('en-IN')}`,
    read: false,
  });
  addLog(req.user, 'admin.transaction.create', u.id, `${u.customerId} ${type} ₹${amt} (${category})`);
  save();
  res.status(201).json({ transaction: tx, balance: u.account.balance });
});

r.delete('/admin/customers/:id/transactions/:txId', ...A, (req: AuthReq, res) => {
  const u = find(req.params.id);
  if (!u) return bad(res, 'Customer not found.', 404);
  const idx = u.transactions.findIndex((t: any) => t.id === req.params.txId);
  if (idx === -1) return bad(res, 'Transaction not found.', 404);
  const [removed] = u.transactions.splice(idx, 1);
  recomputeBalance(u);
  addLog(req.user, 'admin.transaction.delete', u.id, `${u.customerId} removed ${removed.ref} (₹${removed.amount})`);
  save();
  res.json({ ok: true, balance: u.account.balance });
});

r.get('/admin/transactions', ...A, (req, res) => {
  const q = String(req.query.q || '').toLowerCase().trim();
  const type = String(req.query.type || '');
  const category = String(req.query.category || '');
  const all = customers()
    .flatMap(u => u.transactions.map((t: any) => ({ ...t, userId: u.id, customerId: u.customerId, customerName: u.name })))
    .filter(t => {
      if (type && t.type !== type) return false;
      if (category && t.category !== category) return false;
      if (q && ![t.desc, t.ref, t.customerId, t.customerName, t.category].some((x: string) => String(x || '').toLowerCase().includes(q))) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const totalDeposits = money(all.filter(t => t.type === 'credit').reduce((s, t) => s + Number(t.amount || 0), 0));
  const totalWithdrawals = money(all.filter(t => t.type === 'debit').reduce((s, t) => s + Number(t.amount || 0), 0));
  res.json({
    summary: { count: all.length, totalDeposits, totalWithdrawals, netFlow: money(totalDeposits - totalWithdrawals) },
    transactions: all.slice(0, 300),
  });
});

r.get('/admin/activity', ...A, (_q, res) => res.json(data().logs.slice(0, 300)));

r.get('/admin/suspicious-logins', ...A, (_q, res) => {
  const events = data().securityEvents.filter(e =>
    ['Customer Authentication', 'Admin Authentication'].includes(e.category)
  );
  res.json(events.slice(0, 200));
});

export default r;
