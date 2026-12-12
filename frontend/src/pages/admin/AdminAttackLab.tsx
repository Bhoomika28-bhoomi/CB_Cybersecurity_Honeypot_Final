import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bug,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  Lock,
  Play,
  Radar,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { api, errMsg } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { PageHead } from '../../components/ui';

type SimType =
  | 'brute_force'
  | 'port_scan'
  | 'suspicious_login'
  | 'unauthorized_access'
  | 'suspicious_payload'
  | 'full_demo';

const PIPELINE = [
  'Attacker Simulation',
  'Honeypot Endpoint',
  'Detection Engine',
  'Event Logger',
  'Admin Alert Popup',
  'Security Dashboard',
];

const SIM_CARDS: {
  type: SimType;
  title: string;
  desc: string;
  target: string;
  severity: string;
  Icon: any;
}[] = [
  {
    type: 'brute_force',
    title: 'Simulate Brute Force Attack',
    desc: 'Fires 4 rapid synthetic failed admin login attempts to trigger the Admin Login Brute Force rule.',
    target: 'Admin Login (/api/auth/admin/login)',
    severity: 'HIGH',
    Icon: KeyRound,
  },
  {
    type: 'port_scan',
    title: 'Simulate Port Scanning',
    desc: 'Probes decoy banking infrastructure ports 21 (FTP), 22 (SSH), 23 (Telnet), and 8080 (Mock HTTP).',
    target: 'Decoy Ports (21, 22, 23, 8080)',
    severity: 'HIGH',
    Icon: Radar,
  },
  {
    type: 'suspicious_login',
    title: 'Simulate Suspicious Login',
    desc: 'Simulates credential stuffing probes against the isolated Mock Banking Login decoy.',
    target: 'Mock Banking Login (/honeypot/login)',
    severity: 'HIGH',
    Icon: ShieldAlert,
  },
  {
    type: 'unauthorized_access',
    title: 'Simulate Unauthorized Access',
    desc: 'Simulates a customer-role RBAC violation probing protected admin endpoints.',
    target: 'Protected Admin API (/api/admin/*)',
    severity: 'HIGH',
    Icon: Lock,
  },
  {
    type: 'suspicious_payload',
    title: 'Simulate Suspicious Payload',
    desc: 'Sends benign non-executing SQLi & shell test patterns to verify signature detection.',
    target: 'Mock Banking Login & SSH Decoy',
    severity: 'HIGH',
    Icon: Bug,
  },
];

export default function AdminAttackLab() {
  const { toast } = useApp();
  const [busy, setBusy] = useState<SimType | null>(null);
  const [activeStep, setActiveStep] = useState(-1);
  const [lastResult, setLastResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const loadHistory = () => {
    api
      .get('/security/simulations')
      .then(r => setHistory(r.data || []))
      .catch(e => toast(errMsg(e), true));
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const trigger = async (type: SimType) => {
    setBusy(type);
    setActiveStep(0);
    // Animate pipeline stages smoothly for visual demonstration
    for (let s = 0; s < PIPELINE.length; s++) {
      setActiveStep(s);
      await new Promise(r => setTimeout(r, 150));
    }
    try {
      const r = await api.post('/security/simulate', { type });
      setLastResult(r.data);
      toast(`${r.data.simulation.label} completed — ${r.data.alerts.length} alert(s) triggered`);
      loadHistory();
    } catch (e) {
      toast(errMsg(e), true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHead
        title="Attack Simulation Lab"
        sub="Controlled educational attack simulator for demonstrating honeypot detection and real-time admin alerts."
        right={
          <div className="flex flex-wrap gap-2">
            <a
              href="/honeypot/login"
              target="_blank"
              rel="noreferrer"
              className="btn-ghost"
            >
              Open Honeypot Login ↗
            </a>
            <Link to="/admin/security" className="btn-primary">
              <Activity size={16} />
              Cybersecurity Center
            </Link>
          </div>
        }
      />

      {/* Safety disclaimer */}
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs leading-relaxed">
        <b className="text-emerald-500">Controlled Educational Simulation Mode:</b> All simulations generate synthetic
        in-app test events routed exclusively through Citris Banking&apos;s Detection Engine and Event Logger. Zero
        external systems, real OS ports, or executable payloads are used, and raw passwords are never stored.
      </div>

      {/* Live Pipeline Architecture Banner */}
      <div className="rounded-2xl border border-line bg-[#0A1F44] p-5 text-white">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <FlaskConical size={18} className="text-gold" />
            End-to-End Detection Pipeline
          </div>
          <span className="text-xs text-white/60">Collect → Classify → Alert</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PIPELINE.map((step, i) => {
            const lit = activeStep >= i;
            return (
              <div key={step} className="flex items-center gap-2">
                <div
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    lit
                      ? 'border-gold bg-gold text-navy shadow-lg'
                      : 'border-white/15 bg-white/5 text-white/75'
                  }`}
                >
                  {i + 1}. {step}
                </div>
                {i < PIPELINE.length - 1 && <ArrowRight size={14} className="text-white/40" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Featured Full Demo CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-red-500/40 bg-gradient-to-r from-[#111c38] to-[#261229] p-5 text-white">
        <div>
          <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-extrabold uppercase">
            Project Review Demonstration
          </span>
          <h2 className="mt-2 text-xl font-extrabold">Run Complete Attack Demonstration</h2>
          <p className="mt-1 text-sm text-white/75">
            Executes Port Scan → Mock Banking Credential Probe → Unauthorized Admin Route Access → Suspicious
            Payload → Admin Login Brute Force, logging all events and firing live admin alerts.
          </p>
        </div>
        <button
          disabled={!!busy}
          onClick={() => trigger('full_demo')}
          className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg hover:bg-red-700 disabled:opacity-50"
        >
          <Play size={18} />
          {busy === 'full_demo' ? 'Running Full Demo…' : 'Run Complete Attack Demonstration'}
        </button>
      </div>

      {/* 5 Individual Simulation Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {SIM_CARDS.map(c => {
          const Icon = c.Icon;
          return (
            <div key={c.type} className="card flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-royal/10 text-royal">
                    <Icon size={20} />
                  </span>
                  <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-red-500">
                    {c.severity} SEVERITY
                  </span>
                </div>
                <h3 className="mt-3 font-extrabold">{c.title}</h3>
                <p className="mt-1 text-xs text-muted">{c.desc}</p>
                <p className="mt-2 text-[11px] font-semibold text-royal">Target: {c.target}</p>
              </div>
              <button
                disabled={!!busy}
                onClick={() => trigger(c.type)}
                className="btn-primary w-full"
              >
                <Play size={15} />
                {busy === c.type ? 'Simulating…' : c.title}
              </button>
            </div>
          );
        })}
      </div>

      {/* Latest Detection Result */}
      {lastResult && (
        <div className="card border-2 border-royal/40 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={20} className="text-emerald-500" />
              <h2 className="text-lg font-extrabold">Latest Detection Result: {lastResult.simulation.label}</h2>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-500">
              {lastResult.events.length} Event(s) · {lastResult.alerts.length} Alert(s)
            </span>
          </div>

          <div className="rounded-xl bg-[#0A1F44] p-4 font-mono text-xs text-emerald-300 space-y-1">
            {lastResult.simulation.pipelineSteps.map((step: string, idx: number) => (
              <div key={idx} className="flex items-start gap-2">
                <Terminal size={13} className="mt-0.5 shrink-0 text-gold" />
                <span>{step}</span>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-line">
                  <th className="th">Event ID</th>
                  <th className="th">Attack Type</th>
                  <th className="th">Target</th>
                  <th className="th">Source IP</th>
                  <th className="th">Severity</th>
                  <th className="th">Rule Triggered</th>
                </tr>
              </thead>
              <tbody>
                {lastResult.events.map((ev: any) => (
                  <tr key={ev.id} className="border-b border-line last:border-0">
                    <td className="td font-mono text-xs">{ev.id}</td>
                    <td className="td font-semibold">{ev.attackType}</td>
                    <td className="td text-xs">{ev.target}</td>
                    <td className="td font-mono text-xs">{ev.sourceIp}</td>
                    <td className="td">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                          ev.severity === 'HIGH'
                            ? 'bg-red-500/15 text-red-500'
                            : ev.severity === 'MEDIUM'
                            ? 'bg-amber-500/20 text-amber-500'
                            : 'bg-sky-500/15 text-sky-500'
                        }`}
                      >
                        {ev.severity}
                      </span>
                    </td>
                    <td className="td text-xs text-muted">{ev.ruleTriggered}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Persistent Simulation History */}
      <div className="card">
        <h2 className="mb-3 font-extrabold">Simulation Run History</h2>
        {history.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px]">
              <thead>
                <tr className="border-b border-line">
                  <th className="th">Time</th>
                  <th className="th">Simulation ID</th>
                  <th className="th">Scenario</th>
                  <th className="th">Initiated By</th>
                  <th className="th">Events / Alerts</th>
                  <th className="th">Max Severity</th>
                </tr>
              </thead>
              <tbody>
                {history.map(h => (
                  <tr key={h.id} className="border-b border-line last:border-0">
                    <td className="td whitespace-nowrap text-xs">{new Date(h.timestamp).toLocaleString()}</td>
                    <td className="td font-mono text-xs">{h.id}</td>
                    <td className="td font-semibold">{h.label}</td>
                    <td className="td text-xs">{h.initiatedBy}</td>
                    <td className="td text-xs">
                      {h.eventsGenerated} events · {h.alertsTriggered} alerts
                    </td>
                    <td className="td">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                          h.highestSeverity === 'HIGH'
                            ? 'bg-red-500/15 text-red-500'
                            : 'bg-amber-500/20 text-amber-500'
                        }`}
                      >
                        {h.highestSeverity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-muted">
            No attack simulations run yet. Click any simulation button above to begin.
          </p>
        )}
      </div>
    </div>
  );
}
