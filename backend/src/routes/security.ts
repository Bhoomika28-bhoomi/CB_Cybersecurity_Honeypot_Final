import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { SECRET } from '../config';
import { addLog, AlertStatus, data, save } from '../database/db';
import { auth, AuthReq, role } from '../middleware/auth';
import {
  registerSseClient,
  runAttackSimulation,
  unregisterSseClient,
  updateAlertStatus,
} from '../services/securityEngine';

const r = Router();
const A = [auth, role('admin')];
const VALID_STATUSES: AlertStatus[] = ['New', 'Acknowledged', 'Investigating', 'Resolved'];

// Server-Sent Events stream for real-time Admin security popups
r.get('/security/stream', (req, res) => {
  const token = String(req.query.token || (req.headers.authorization || '').replace('Bearer ', ''));
  try {
    const decoded = jwt.verify(token, SECRET) as { id: string; role: string; v: number };
    const user = data().users.find(u => u.id === decoded.id);
    if (!user || user.role !== 'admin' || user.tokenVersion !== decoded.v) {
      return res.status(403).json({ error: 'Administrator access required for security stream.' });
    }
  } catch {
    return res.status(401).json({ error: 'Invalid or expired security stream token.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const clientId = registerSseClient(res);
  const newAlerts = data().securityAlerts.filter(a => a.status === 'New');
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, newAlerts })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(`event: ping\ndata: ${JSON.stringify({ t: Date.now() })}\n\n`);
    } catch {
      clearInterval(keepAlive);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAlive);
    unregisterSseClient(clientId);
  });
});

r.get('/security/dashboard', ...A, (_req, res) => {
  const db = data();
  const events = db.securityEvents;
  const alerts = db.securityAlerts;
  const hp = db.honeypotEvents;

  const categoryMap: Record<string, number> = {};
  const severityMap: Record<string, number> = { HIGH: 0, MEDIUM: 0, LOW: 0 };
  const ipMap: Record<string, { ip: string; count: number; geo: string; highCount: number; lastSeen: string }> = {};
  const trendMap: Record<string, { slot: string; events: number; high: number; medium: number; low: number }> = {};

  events.forEach(ev => {
    categoryMap[ev.category] = (categoryMap[ev.category] || 0) + 1;
    severityMap[ev.severity] = (severityMap[ev.severity] || 0) + 1;

    if (!ipMap[ev.sourceIp]) {
      ipMap[ev.sourceIp] = { ip: ev.sourceIp, count: 0, geo: ev.geoLocation, highCount: 0, lastSeen: ev.timestamp };
    }
    ipMap[ev.sourceIp].count++;
    if (ev.severity === 'HIGH') ipMap[ev.sourceIp].highCount++;
    if (ev.timestamp > ipMap[ev.sourceIp].lastSeen) ipMap[ev.sourceIp].lastSeen = ev.timestamp;

    const dt = new Date(ev.timestamp);
    const slotKey = `${dt.toISOString().slice(0, 10)} ${String(dt.getHours()).padStart(2, '0')}:00`;
    if (!trendMap[slotKey]) {
      trendMap[slotKey] = { slot: slotKey.slice(5), events: 0, high: 0, medium: 0, low: 0 };
    }
    trendMap[slotKey].events++;
    if (ev.severity === 'HIGH') trendMap[slotKey].high++;
    else if (ev.severity === 'MEDIUM') trendMap[slotKey].medium++;
    else trendMap[slotKey].low++;
  });

  const serviceMap: Record<string, number> = {
    SSH: 0,
    FTP: 0,
    Telnet: 0,
    'HTTP Mock Banking Login': 0,
  };
  hp.forEach(h => {
    serviceMap[h.service] = (serviceMap[h.service] || 0) + 1;
  });

  res.json({
    kpis: {
      totalAttackAttempts: events.length + hp.length,
      totalDetectedIncidents: events.length,
      activeAlerts: alerts.filter(a => a.status !== 'Resolved').length,
      newAlerts: alerts.filter(a => a.status === 'New').length,
      highSeverityIncidents: events.filter(e => e.severity === 'HIGH').length,
      resolvedIncidents: alerts.filter(a => a.status === 'Resolved').length,
      honeypotInteractions: hp.length,
    },
    categoryDistribution: Object.entries(categoryMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value),
    severityDistribution: [
      { name: 'HIGH', value: severityMap.HIGH, color: '#EF4444' },
      { name: 'MEDIUM', value: severityMap.MEDIUM, color: '#F59E0B' },
      { name: 'LOW', value: severityMap.LOW, color: '#3B82F6' },
    ],
    attackTrends: Object.entries(trendMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-12)
      .map(([, v]) => v),
    honeypotServiceActivity: Object.entries(serviceMap).map(([service, count]) => ({ service, count })),
    topAttackers: Object.values(ipMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    config: db.securityConfig,
  });
});

r.get('/security/events', ...A, (req, res) => {
  const q = String(req.query.q || '').toLowerCase().trim();
  const category = String(req.query.category || '');
  const severity = String(req.query.severity || '');
  const status = String(req.query.status || '');
  const dateFrom = String(req.query.dateFrom || '');
  const dateTo = String(req.query.dateTo || '');

  const rows = data().securityEvents.filter(e => {
    if (category && e.category !== category) return false;
    if (severity && e.severity !== severity) return false;
    if (status && e.status !== status) return false;
    if (dateFrom && e.timestamp.slice(0, 10) < dateFrom) return false;
    if (dateTo && e.timestamp.slice(0, 10) > dateTo) return false;
    if (q) {
      const hay = [e.id, e.attackType, e.category, e.target, e.sourceIp, e.attemptedUsername || '', e.detail]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  res.json(rows.slice(0, 300));
});

r.get('/security/alerts', ...A, (req, res) => {
  const status = String(req.query.status || '');
  const severity = String(req.query.severity || '');
  const rows = data().securityAlerts.filter(a => {
    if (status && !status.split(',').includes(a.status)) return false;
    if (severity && a.severity !== severity) return false;
    return true;
  });
  res.json(rows.slice(0, 300));
});

r.patch('/security/alerts/:id', ...A, (req: AuthReq, res) => {
  const { status, note } = req.body || {};
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid alert status.' });
  }
  const cleanNote = note ? String(note).trim().slice(0, 300) : undefined;
  const updated = updateAlertStatus(req.params.id, status, req.user.name, cleanNote);
  if (!updated) return res.status(404).json({ error: 'Security alert not found.' });

  addLog(req.user, `security.alert.${status.toLowerCase()}`, updated.id, `${updated.attackType} (${updated.sourceIp})${cleanNote ? ' · ' + cleanNote : ''}`);
  save();
  res.json(updated);
});

r.get('/security/honeypot', ...A, (_req, res) => {
  res.json({
    isolatedSegment: 'DMZ-VLAN-40 (Zero route to banking core)',
    events: data().honeypotEvents.slice(0, 300),
  });
});

r.get('/security/config', ...A, (_req, res) => {
  res.json(data().securityConfig);
});

r.put('/security/config', ...A, (req: AuthReq, res) => {
  const cfg = data().securityConfig;
  const num = (v: any, min: number, max: number, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : fallback;
  };
  cfg.adminBruteForceThreshold = num(req.body?.adminBruteForceThreshold, 2, 20, cfg.adminBruteForceThreshold);
  cfg.honeypotBruteForceThreshold = num(req.body?.honeypotBruteForceThreshold, 2, 20, cfg.honeypotBruteForceThreshold);
  cfg.portScanThreshold = num(req.body?.portScanThreshold, 2, 20, cfg.portScanThreshold);
  cfg.unauthorizedAccessThreshold = num(req.body?.unauthorizedAccessThreshold, 1, 20, cfg.unauthorizedAccessThreshold);
  cfg.windowSeconds = num(req.body?.windowSeconds, 15, 3600, cfg.windowSeconds);
  cfg.rateLimitMaxAttempts = num(req.body?.rateLimitMaxAttempts, 3, 50, cfg.rateLimitMaxAttempts);
  cfg.rateLimitWindowMinutes = num(req.body?.rateLimitWindowMinutes, 1, 120, cfg.rateLimitWindowMinutes);
  if (typeof req.body?.autoAlertOnHoneypot === 'boolean') {
    cfg.autoAlertOnHoneypot = req.body.autoAlertOnHoneypot;
  }
  addLog(req.user, 'security.config.update', '', JSON.stringify(cfg));
  save();
  res.json(cfg);
});

r.get('/security/simulations', ...A, (_req, res) => {
  res.json(data().simulationHistory.slice(0, 100));
});

const SIM_TYPES = [
  'brute_force',
  'port_scan',
  'suspicious_login',
  'unauthorized_access',
  'suspicious_payload',
  'full_demo',
] as const;

r.post('/security/simulate', ...A, (req: AuthReq, res) => {
  const type = req.body?.type;
  if (!SIM_TYPES.includes(type)) {
    return res.status(400).json({ error: 'Invalid simulation type.' });
  }
  const result = runAttackSimulation(type, req.user.name);
  addLog(req.user, 'security.simulation', result.simulation.id, result.simulation.summary);
  save();
  res.status(201).json(result);
});

export default r;
