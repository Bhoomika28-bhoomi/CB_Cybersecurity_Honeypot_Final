import { Router } from 'express';
import { normalizeIp, trackHoneypotInteraction } from '../services/securityEngine';

const r = Router();

const BANNERS = [
  {
    service: 'SSH' as const,
    port: 22,
    banner: 'SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.6 (Citris-DMZ-Decoy)',
    isolation: 'DMZ Segment · Virtualized Low-Interaction Banner Only (No OS Shell)',
  },
  {
    service: 'FTP' as const,
    port: 21,
    banner: '220 Citris-DMZ FTP Server (vsFTPd 3.0.5) ready.',
    isolation: 'DMZ Segment · Read-Only Decoy Protocol Emulator',
  },
  {
    service: 'Telnet' as const,
    port: 23,
    banner: 'Welcome to Citris Legacy Core Terminal (Telnetd Decoy) -- Restricted',
    isolation: 'DMZ Segment · Simulated Banner Only',
  },
  {
    service: 'HTTP Mock Banking Login' as const,
    port: 8080,
    banner: 'HTTP/1.1 200 OK · Citris Legacy Banking Portal (Controlled Honeypot)',
    isolation: 'DMZ Segment · Isolated Frontend Route (/honeypot/login)',
  },
];

r.get('/honeypot/banners', (_req, res) => {
  res.json({
    isolatedSegment: 'DMZ-VLAN-40 (No route to production banking core)',
    services: BANNERS,
  });
});

// Public mock banking login endpoint — NEVER stores raw passwords!
r.post('/honeypot/login', (req, res) => {
  const username = String(req.body?.username || req.body?.email || '').trim().slice(0, 80);
  // Deliberately ignore raw password content; never store, log, or hash submitted password
  const hasPassword = Boolean(req.body?.password);
  const ip = normalizeIp(req.ip);
  const ua = String(req.headers['user-agent'] || '').slice(0, 160);

  if (!username) {
    return res.status(400).json({ error: 'Enter a demonstration banking ID or username.' });
  }

  const out = trackHoneypotInteraction({
    service: 'HTTP Mock Banking Login',
    port: 8080,
    sourceIp: ip,
    attemptedUsername: username,
    commandOrPayload: hasPassword ? 'HTTP_POST /honeypot/login (credentials submitted)' : 'HTTP_POST /honeypot/login',
    userAgent: ua,
    isSimulation: false,
  });

  res.status(401).json({
    ok: false,
    message: 'Invalid banking ID or passcode. This controlled security interaction has been logged.',
    eventId: out.event.id,
    honeypotEventId: out.honeypotEvent.id,
    classification: out.honeypotEvent.classification,
    severity: out.honeypotEvent.severity,
  });
});

// Low-interaction SSH / FTP / Telnet decoy emulator — NEVER executes OS commands
r.post('/honeypot/service', (req, res) => {
  const service = req.body?.service;
  const username = String(req.body?.username || 'anonymous').trim().slice(0, 80);
  const command = String(req.body?.command || '').trim().slice(0, 200);

  const portMap: Record<string, number> = { SSH: 22, FTP: 21, Telnet: 23 };
  if (!portMap[service]) {
    return res.status(400).json({ error: 'Supported decoy services: SSH, FTP, Telnet.' });
  }

  const out = trackHoneypotInteraction({
    service,
    port: portMap[service],
    sourceIp: normalizeIp(req.ip),
    attemptedUsername: username,
    commandOrPayload: command || `${service}_HANDSHAKE_PROBE`,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 160),
    isSimulation: false,
  });

  const decoyResponse =
    service === 'FTP'
      ? '530 Login incorrect. (Low-interaction FTP decoy — session logged)'
      : service === 'Telnet'
      ? 'Login incorrect. Access to Citris Legacy Terminal denied (decoy logged).'
      : 'Permission denied (publickey,password). Restricted SSH decoy.';

  res.status(401).json({
    ok: false,
    service,
    port: portMap[service],
    decoyResponse,
    eventId: out.event.id,
    classification: out.honeypotEvent.classification,
    severity: out.honeypotEvent.severity,
  });
});

export default r;
