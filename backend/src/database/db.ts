import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { passwordOk } from '../config';
import { seedSyntheticCustomers } from './seed';

export type Severity = 'LOW' | 'MEDIUM' | 'HIGH';
export type AlertStatus = 'New' | 'Acknowledged' | 'Investigating' | 'Resolved';

export interface SecurityEvent {
  id: string;
  timestamp: string;
  category: string;
  attackType: string;
  target: string;
  sourceIp: string;
  geoLocation: string;
  severity: Severity;
  status: AlertStatus;
  attemptedUsername?: string;
  service?: string;
  port?: number;
  detail: string;
  isSimulation: boolean;
  ruleTriggered: string;
  metadata?: Record<string, any>;
}

export interface SecurityAlert {
  id: string;
  eventId: string;
  title: string;
  message: string;
  attackType: string;
  target: string;
  sourceIp: string;
  severity: Severity;
  timestamp: string;
  status: AlertStatus;
  isSimulation: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  investigatedAt?: string;
  investigatedBy?: string;
  investigationNotes?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNotes?: string;
  history: { at: string; actor: string; status: AlertStatus; note?: string }[];
}

export interface HoneypotEvent {
  id: string;
  timestamp: string;
  service: 'SSH' | 'FTP' | 'Telnet' | 'HTTP Mock Banking Login';
  port: number;
  sourceIp: string;
  geoLocation: string;
  attemptedUsername: string;
  passwordCaptured: string; // Always '[REDACTED - NOT STORED]'
  commandOrPayload?: string;
  classification: string;
  severity: Severity;
  isSimulation: boolean;
  userAgent?: string;
}

export interface SimulationRecord {
  id: string;
  timestamp: string;
  type: string;
  label: string;
  initiatedBy: string;
  eventsGenerated: number;
  alertsTriggered: number;
  highestSeverity: Severity;
  summary: string;
  pipelineSteps: string[];
}

export interface SecurityConfig {
  adminBruteForceThreshold: number;
  honeypotBruteForceThreshold: number;
  portScanThreshold: number;
  unauthorizedAccessThreshold: number;
  windowSeconds: number;
  rateLimitMaxAttempts: number;
  rateLimitWindowMinutes: number;
  autoAlertOnHoneypot: boolean;
}

export const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  adminBruteForceThreshold: 3,
  honeypotBruteForceThreshold: 3,
  portScanThreshold: 4,
  unauthorizedAccessThreshold: 2,
  windowSeconds: 120,
  rateLimitMaxAttempts: 5,
  rateLimitWindowMinutes: 15,
  autoAlertOnHoneypot: true,
};

// JSON-file store (backend/data/db.json).
const dataDir = path.join(__dirname, '../../data');
const file = path.join(dataDir, 'db.json');
const backupDir = path.join(dataDir, 'backups');

export type DB = {
  users: any[];
  tickets: any[];
  logs: any[];
  securityEvents: SecurityEvent[];
  securityAlerts: SecurityAlert[];
  honeypotEvents: HoneypotEvent[];
  simulationHistory: SimulationRecord[];
  securityConfig: SecurityConfig;
  meta: { counter: number; schema: number; seededSynthetic?: boolean; lastBackupAt?: string };
};

let db: DB = {
  users: [],
  tickets: [],
  logs: [],
  securityEvents: [],
  securityAlerts: [],
  honeypotEvents: [],
  simulationHistory: [],
  securityConfig: { ...DEFAULT_SECURITY_CONFIG },
  meta: { counter: 0, schema: 3, seededSynthetic: false },
};

export const save = () => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(db, null, 1));
};

export const uid = () => crypto.randomBytes(5).toString('hex');
export const data = () => db;
export const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export const nextCustomerId = () => 'CIT' + String(100000 + ++db.meta.counter);

export function backupDatabase(reason = 'migration'): string | null {
  if (!fs.existsSync(file)) return null;
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dest = path.join(backupDir, `db.backup.${reason}.${stamp}.json`);
  fs.copyFileSync(file, dest);
  // Keep at most 10 recent backups so disk stays clean
  const files = fs.readdirSync(backupDir).filter(f => f.startsWith('db.backup.')).sort();
  if (files.length > 10) {
    files.slice(0, files.length - 10).forEach(f => {
      try { fs.unlinkSync(path.join(backupDir, f)); } catch { /* ignore */ }
    });
  }
  db.meta.lastBackupAt = new Date().toISOString();
  return dest;
}

export function addLog(actor: { id: string; name: string; role: string }, action: string, targetId = '', detail = '') {
  db.logs.unshift({
    id: uid(),
    date: new Date().toISOString(),
    actorId: actor.id,
    actorName: actor.name,
    role: actor.role,
    action,
    targetId,
    detail,
  });
  db.logs = db.logs.slice(0, 5000);
}

// One-time setup/reset link. Only the SHA-256 hash is stored; the raw token is shown once.
export function makeInvite(u: any, hours = 72) {
  const raw = crypto.randomBytes(24).toString('hex');
  u.invite = { hash: sha(raw), exp: Date.now() + hours * 3600_000 };
  return { raw, expiresAt: new Date(u.invite.exp).toISOString() };
}

export function newCustomer(f: {
  name: string;
  email: string;
  phone: string;
  dob: string;
  address: string;
  accountType: string;
  status: string;
  openingBalance?: number;
}) {
  const opening = Math.max(0, Math.round(Number(f.openingBalance || 0) * 100) / 100);
  return {
    id: uid(),
    role: 'customer',
    customerId: nextCustomerId(),
    name: f.name,
    email: f.email.toLowerCase(),
    phone: f.phone,
    dob: f.dob,
    address: f.address,
    status: f.status,
    passHash: null as string | null,
    invite: null as any,
    tokenVersion: 0,
    language: 'en',
    createdAt: new Date().toISOString(),
    lastLogin: null as string | null,
    lastLoginIp: null as string | null,
    account: {
      number: '1100' + Math.floor(1e9 + Math.random() * 9e9),
      ifsc: 'CITR0000001',
      branch: 'Citris Main Branch',
      type: f.accountType,
      openingBalance: opening,
      balance: opening,
    },
    transactions: [] as any[],
    beneficiaries: [] as any[],
    card: {
      last4: String(1000 + Math.floor(Math.random() * 9000)),
      expiry: '08/30',
      blocked: false,
      limit: 50000,
      online: true,
    },
    complaints: [] as any[],
    chat: [] as any[],
    notifications: [
      {
        id: uid(),
        date: new Date().toISOString(),
        title: 'Welcome to Citris Banking',
        body: 'Your account is ready.',
        read: false,
      },
    ],
  };
}

function migrate() {
  db.users ||= [];
  db.logs ||= [];
  db.tickets ||= [];
  db.securityEvents ||= [];
  db.securityAlerts ||= [];
  db.honeypotEvents ||= [];
  db.simulationHistory ||= [];
  db.securityConfig = { ...DEFAULT_SECURITY_CONFIG, ...(db.securityConfig || {}) };
  db.meta ||= { counter: 0, schema: 1 };

  if (db.meta.schema < 2) {
    backupDatabase('v1-to-v3');
    const before = db.users.length;
    db.users = db.users.filter(u => u.role || u.email !== 'demo@cb.app');
    const adopted = db.users.filter(u => !u.role);
    adopted.forEach(u =>
      Object.assign(u, {
        role: 'customer',
        customerId: nextCustomerId(),
        status: 'active',
        tokenVersion: 0,
        createdAt: u.createdAt || new Date().toISOString(),
        address: u.address || '',
        dob: u.dob || '',
        lastLogin: null,
      })
    );
    console.log(`Migration v1->v3: removed ${before - db.users.length} sample user(s); kept ${adopted.length} existing user(s).`);
  }

  if (db.meta.schema === 2) {
    backupDatabase('v2-to-v3');
  }

  // Ensure existing customers have openingBalance field without altering current balance
  db.users
    .filter(u => u.role === 'customer' && u.account)
    .forEach(u => {
      if (typeof u.account.openingBalance !== 'number') {
        const credits = (u.transactions || []).filter((t: any) => t.type === 'credit').reduce((s: number, t: any) => s + Number(t.amount || 0), 0);
        const debits = (u.transactions || []).filter((t: any) => t.type === 'debit').reduce((s: number, t: any) => s + Number(t.amount || 0), 0);
        u.account.openingBalance = Math.max(0, Math.round((Number(u.account.balance || 0) - credits + debits) * 100) / 100);
      }
    });

  db.meta.schema = 3;
}

function ensureAdmin() {
  if (db.users.some(u => u.role === 'admin')) return;
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: pw, ADMIN_NAME: name } = process.env;
  if (!email || !pw || !/^\S+@\S+\.\S+$/.test(email) || pw.length < 12 || !passwordOk(pw)) {
    console.error('\nNo admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ chars, letters and numbers) in .env, then restart. See README.\n');
    return;
  }
  db.users.push({
    id: uid(),
    role: 'admin',
    name: name || 'Administrator',
    email: email.toLowerCase(),
    passHash: bcrypt.hashSync(pw, 12),
    tokenVersion: 0,
    createdAt: new Date().toISOString(),
    lastLogin: null,
    lastLoginIp: null,
  });
  addLog({ id: 'system', name: 'System', role: 'system' }, 'admin.bootstrap', '', 'Initial admin created from environment');
  console.log('Admin account created from environment. You can remove ADMIN_PASSWORD from .env now.');
}

export function init() {
  if (fs.existsSync(file)) {
    db = JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  migrate();
  ensureAdmin();
  if (!db.meta.seededSynthetic) {
    backupDatabase('pre-seed');
    const added = seedSyntheticCustomers(db);
    db.meta.seededSynthetic = true;
    if (added > 0) {
      addLog({ id: 'system', name: 'System', role: 'system' }, 'database.seed', '', `Seeded ${added} synthetic demonstration customer records`);
    }
  }
  save();
}
