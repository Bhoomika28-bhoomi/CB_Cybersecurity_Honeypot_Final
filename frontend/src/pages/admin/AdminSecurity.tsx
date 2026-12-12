import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Globe,
  RefreshCw,
  Search,
  Server,
  Settings2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { api, errMsg } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { CATEGORY_COLORS, Modal, PageHead, Tabs } from '../../components/ui';

const sevBadge = (s: string) =>
  s === 'HIGH'
    ? 'bg-red-500/20 text-red-400 border border-red-500/40'
    : s === 'MEDIUM'
    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
    : 'bg-sky-500/20 text-sky-400 border border-sky-500/40';

const statusBadge = (s: string) =>
  s === 'Resolved'
    ? 'bg-emerald-500/20 text-emerald-400'
    : s === 'Investigating'
    ? 'bg-royal/25 text-blue-300'
    : s === 'Acknowledged'
    ? 'bg-amber-500/20 text-amber-300'
    : 'bg-red-500/25 text-red-300';

export default function AdminSecurity() {
  const { toast } = useApp();
  const [sp, setSp] = useSearchParams();
  const [tab, setTab] = useState('Live Security Events');
  const [dash, setDash] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [honeypot, setHoneypot] = useState<any>({ isolatedSegment: '', events: [] });
  const [cfg, setCfg] = useState<any>(null);

  // Filters
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modals
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [selectedAlert, setSelectedAlert] = useState<any>(null);
  const [note, setNote] = useState('');
  const [savingCfg, setSavingCfg] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [dRes, eRes, aRes, hRes] = await Promise.all([
        api.get('/security/dashboard'),
        api.get('/security/events', { params: { q, category, severity, status, dateFrom, dateTo } }),
        api.get('/security/alerts'),
        api.get('/security/honeypot'),
      ]);
      setDash(dRes.data);
      setCfg(dRes.data.config);
      setEvents(eRes.data);
      setAlerts(aRes.data);
      setHoneypot(hRes.data);
    } catch (e) {
      toast(errMsg(e), true);
    }
  }, [q, category, severity, status, dateFrom, dateTo, toast]);

  useEffect(() => {
    const t = setTimeout(loadAll, 200);
    return () => clearTimeout(t);
  }, [loadAll]);

  // Auto-refresh every 5s for live SOC monitoring
  useEffect(() => {
    const timer = setInterval(loadAll, 5000);
    return () => clearInterval(timer);
  }, [loadAll]);

  // Handle deep-link from Alert Popup (?alert=... or ?investigate=...)
  useEffect(() => {
    const id = sp.get('alert') || sp.get('investigate');
    if (id && alerts.length) {
      const found = alerts.find(a => a.id === id);
      if (found) {
        setTab('Alerts & Investigation');
        setSelectedAlert(found);
        setNote('');
        setSp({});
      }
    }
  }, [sp, alerts, setSp]);

  const updateAlert = async (alertId: string, nextStatus: 'Acknowledged' | 'Investigating' | 'Resolved', actionNote?: string) => {
    try {
      const r = await api.patch(`/security/alerts/${alertId}`, { status: nextStatus, note: actionNote });
      toast(`Incident ${alertId} updated to ${nextStatus}`);
      setSelectedAlert(r.data);
      setNote('');
      loadAll();
    } catch (e) {
      toast(errMsg(e), true);
    }
  };

  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      const r = await api.put('/security/config', cfg);
      setCfg(r.data);
      toast('Detection engine thresholds saved');
    } catch (x) {
      toast(errMsg(x), true);
    } finally {
      setSavingCfg(false);
    }
  };

  if (!dash) return <p className="text-muted">Loading Cybersecurity Operations Center…</p>;

  const kpis = [
    ['Total Attack Attempts', dash.kpis.totalAttackAttempts, 'text-white'],
    ['Detected Incidents', dash.kpis.totalDetectedIncidents, 'text-sky-300'],
    ['Active Alerts', dash.kpis.activeAlerts, 'text-amber-400'],
    ['High-Severity', dash.kpis.highSeverityIncidents, 'text-red-400'],
    ['Resolved Incidents', dash.kpis.resolvedIncidents, 'text-emerald-400'],
    ['Honeypot Hits', dash.kpis.honeypotInteractions, 'text-gold'],
  ];

  const categories = Array.from(new Set(events.map(e => e.category).concat(['Admin Authentication', 'Customer Authentication', 'Honeypot Detection', 'Port Scanning', 'Unauthorized Access'])));

  return (
    <div className="space-y-6">
      <PageHead
        title="Cybersecurity Center (SOC)"
        sub="Low-interaction honeypot telemetry, admin login monitoring, and real-time incident management."
        right={
          <div className="flex flex-wrap gap-2">
            <a href="/honeypot/login" target="_blank" rel="noreferrer" className="btn-ghost">
              <ExternalLink size={15} />
              Mock Honeypot Login
            </a>
            <button onClick={loadAll} className="btn-ghost">
              <RefreshCw size={15} />
              Refresh
            </button>
            <Link to="/admin/attack-lab" className="btn-primary">
              <FlaskConical size={15} />
              Attack Simulation Lab
            </Link>
          </div>
        }
      />

      {/* Dark Navy SOC Header & KPI Strip */}
      <div className="rounded-2xl border border-[#22305A] bg-gradient-to-br from-[#071127] via-[#0A1F44] to-[#102857] p-5 text-white shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <ShieldAlert size={18} className="text-gold" />
            Citris Financial Infrastructure — Security Operations Dashboard
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
            <ShieldCheck size={14} />
            {honeypot.isolatedSegment || 'DMZ-VLAN-40 Isolated'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {kpis.map(([label, val, color]) => (
            <div key={label as string} className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-white/60">{label}</p>
              <p className={`mt-1 text-2xl font-extrabold ${color}`}>{val}</p>
            </div>
          ))}
        </div>
      </div>

      {/* SOC Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#22305A] bg-[#0B1633] p-5 text-white">
          <h2 className="mb-3 font-extrabold">Attack Trend Timeline</h2>
          <div className="h-56">
            {dash.attackTrends.length ? (
              <ResponsiveContainer>
                <AreaChart data={dash.attackTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#22305A" />
                  <XAxis dataKey="slot" stroke="#93A0BD" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#93A0BD" fontSize={11} />
                  <Tooltip contentStyle={{ background: '#071127', border: '1px solid #22305A', borderRadius: 10 }} />
                  <Legend />
                  <Area type="monotone" dataKey="high" name="High" stroke="#EF4444" fill="#EF444433" />
                  <Area type="monotone" dataKey="medium" name="Medium" stroke="#F59E0B" fill="#F59E0B33" />
                  <Area type="monotone" dataKey="events" name="Total Events" stroke="#3B82F6" fill="#3B82F622" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-16 text-center text-sm text-white/50">
                No security events recorded yet. Run a simulation in the Attack Simulation Lab.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#22305A] bg-[#0B1633] p-5 text-white">
          <h2 className="mb-3 font-extrabold">Severity Distribution</h2>
          <div className="h-56">
            {dash.severityDistribution.some((x: any) => x.value > 0) ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={dash.severityDistribution.filter((x: any) => x.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {dash.severityDistribution
                      .filter((x: any) => x.value > 0)
                      .map((entry: any) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#071127', border: '1px solid #22305A', borderRadius: 10 }} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-16 text-center text-sm text-white/50">No incident severity data yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#22305A] bg-[#0B1633] p-5 text-white">
          <h2 className="mb-3 font-extrabold">Attack Category Distribution</h2>
          <div className="h-56">
            {dash.categoryDistribution.length ? (
              <ResponsiveContainer>
                <BarChart data={dash.categoryDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#22305A" />
                  <XAxis dataKey="name" stroke="#93A0BD" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#93A0BD" fontSize={11} />
                  <Tooltip contentStyle={{ background: '#071127', border: '1px solid #22305A', borderRadius: 10 }} />
                  <Bar dataKey="value" name="Events" radius={[6, 6, 0, 0]}>
                    {dash.categoryDistribution.map((_: any, i: number) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-16 text-center text-sm text-white/50">No category telemetry yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#22305A] bg-[#0B1633] p-5 text-white">
          <h2 className="mb-3 font-extrabold">Honeypot Service Activity (Decoy Ports)</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={dash.honeypotServiceActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#22305A" />
                <XAxis dataKey="service" stroke="#93A0BD" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#93A0BD" fontSize={11} />
                <Tooltip contentStyle={{ background: '#071127', border: '1px solid #22305A', borderRadius: 10 }} />
                <Bar dataKey="count" name="Probes Captured" fill="#F2B01E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <Tabs
        tabs={['Live Security Events', 'Alerts & Investigation', 'Honeypot & Source IPs', 'Detection Engine Rules']}
        value={tab}
        onChange={setTab}
      />

      {tab === 'Live Security Events' && (
        <div className="card space-y-4">
          <div className="grid gap-3 md:grid-cols-6">
            <input
              className="input md:col-span-2"
              placeholder="Search IP, username, target, event ID..."
              value={q}
              onChange={e => setQ(e.target.value)}
            />
            <select className="input" value={category} onChange={e => setCategory(e.target.value)} aria-label="Filter category">
              <option value="">All Categories</option>
              {categories.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select className="input" value={severity} onChange={e => setSeverity(e.target.value)} aria-label="Filter severity">
              <option value="">All Severities</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
            <select className="input" value={status} onChange={e => setStatus(e.target.value)} aria-label="Filter status">
              <option value="">All Statuses</option>
              <option value="New">New</option>
              <option value="Acknowledged">Acknowledged</option>
              <option value="Investigating">Investigating</option>
              <option value="Resolved">Resolved</option>
            </select>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setQ('');
                setCategory('');
                setSeverity('');
                setStatus('');
                setDateFrom('');
                setDateTo('');
              }}
            >
              Clear Filters
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 md:w-1/2">
            <label className="block">
              <span className="label">Date From</span>
              <input type="date" className="input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </label>
            <label className="block">
              <span className="label">Date To</span>
              <input type="date" className="input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px]">
              <thead>
                <tr className="border-b border-line">
                  <th className="th">Timestamp</th>
                  <th className="th">Event ID</th>
                  <th className="th">Attack Type</th>
                  <th className="th">Target</th>
                  <th className="th">Source IP</th>
                  <th className="th">Severity</th>
                  <th className="th">Status</th>
                  <th className="th">Inspect</th>
                </tr>
              </thead>
              <tbody>
                {events.map(ev => (
                  <tr key={ev.id} className="border-b border-line last:border-0 hover:bg-app/50">
                    <td className="td whitespace-nowrap text-xs">{new Date(ev.timestamp).toLocaleString()}</td>
                    <td className="td font-mono text-xs">{ev.id}</td>
                    <td className="td">
                      <div className="font-semibold">{ev.attackType}</div>
                      <div className="text-xs text-muted">{ev.category}</div>
                    </td>
                    <td className="td text-xs">{ev.target}</td>
                    <td className="td">
                      <div className="font-mono text-xs font-semibold">{ev.sourceIp}</div>
                      <div className="text-[11px] text-muted">{ev.geoLocation}</div>
                    </td>
                    <td className="td">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${sevBadge(ev.severity)}`}>
                        {ev.severity}
                      </span>
                    </td>
                    <td className="td">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadge(ev.status)}`}>
                        {ev.status}
                      </span>
                    </td>
                    <td className="td">
                      <button className="btn-ghost !px-2.5 !py-1 text-xs" onClick={() => setSelectedEvent(ev)}>
                        <Search size={13} />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!events.length && (
              <p className="py-10 text-center text-sm text-muted">No matching security events found.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'Alerts & Investigation' && (
        <div className="card space-y-4">
          <h2 className="font-extrabold">Security Alerts &amp; Incident Investigation History</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px]">
              <thead>
                <tr className="border-b border-line">
                  <th className="th">Time</th>
                  <th className="th">Alert</th>
                  <th className="th">Target &amp; IP</th>
                  <th className="th">Severity</th>
                  <th className="th">Status</th>
                  <th className="th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map(a => (
                  <tr key={a.id} className="border-b border-line last:border-0">
                    <td className="td whitespace-nowrap text-xs">{new Date(a.timestamp).toLocaleString()}</td>
                    <td className="td">
                      <div className="font-bold">{a.attackType}</div>
                      <div className="text-xs text-muted">{a.message}</div>
                    </td>
                    <td className="td text-xs">
                      <div>{a.target}</div>
                      <div className="font-mono text-muted">{a.sourceIp}</div>
                    </td>
                    <td className="td">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${sevBadge(a.severity)}`}>
                        {a.severity}
                      </span>
                    </td>
                    <td className="td">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadge(a.status)}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="td">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          className="btn-ghost !px-2.5 !py-1 text-xs"
                          onClick={() => {
                            setSelectedAlert(a);
                            setNote('');
                          }}
                        >
                          Investigate / History
                        </button>
                        {a.status === 'New' && (
                          <button
                            className="btn-ghost !px-2.5 !py-1 text-xs !text-amber-500"
                            onClick={() => updateAlert(a.id, 'Acknowledged')}
                          >
                            Acknowledge
                          </button>
                        )}
                        {a.status !== 'Resolved' && (
                          <button
                            className="btn-ghost !px-2.5 !py-1 text-xs !text-emerald-500"
                            onClick={() => updateAlert(a.id, 'Resolved', 'Resolved from SOC Console')}
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!alerts.length && (
              <p className="py-10 text-center text-sm text-muted">No alerts recorded yet.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'Honeypot & Source IPs' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="card lg:col-span-1 space-y-3">
            <div className="flex items-center gap-2 font-extrabold">
              <Globe size={18} className="text-royal" />
              Top Attacker Source IPs
            </div>
            {dash.topAttackers.length ? (
              dash.topAttackers.map((ip: any) => (
                <div key={ip.ip} className="flex items-center justify-between border-t border-line pt-2.5 text-xs">
                  <div>
                    <div className="font-mono font-bold">{ip.ip}</div>
                    <div className="text-muted">{ip.geo}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-extrabold">{ip.count} events</div>
                    <div className="text-red-500">{ip.highCount} HIGH</div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted">No source IP activity recorded yet.</p>
            )}
          </div>

          <div className="card lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold">
                <Server size={18} className="text-gold" />
                Low-Interaction Honeypot Telemetry (No Raw Passwords Stored)
              </div>
              <a href="/honeypot/login" target="_blank" rel="noreferrer" className="text-xs font-semibold text-royal">
                Test /honeypot/login ↗
              </a>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="border-b border-line">
                    <th className="th">Time</th>
                    <th className="th">Service</th>
                    <th className="th">Source IP</th>
                    <th className="th">Attempted Username</th>
                    <th className="th">Password Field</th>
                    <th className="th">Classification</th>
                  </tr>
                </thead>
                <tbody>
                  {honeypot.events.map((h: any) => (
                    <tr key={h.id} className="border-b border-line last:border-0">
                      <td className="td whitespace-nowrap text-xs">{new Date(h.timestamp).toLocaleString()}</td>
                      <td className="td text-xs font-bold">
                        {h.service} :{h.port}
                      </td>
                      <td className="td font-mono text-xs">{h.sourceIp}</td>
                      <td className="td font-mono text-xs">{h.attemptedUsername}</td>
                      <td className="td text-[11px] font-semibold text-emerald-500">{h.passwordCaptured}</td>
                      <td className="td text-xs">{h.classification}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!honeypot.events.length && (
                <p className="py-8 text-center text-sm text-muted">
                  No honeypot interactions yet. Visit /honeypot/login or run a simulation.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'Detection Engine Rules' && cfg && (
        <form onSubmit={saveConfig} className="card max-w-2xl space-y-4">
          <div className="flex items-center gap-2 font-extrabold">
            <Settings2 size={18} className="text-royal" />
            Configurable Detection Thresholds &amp; Rate Limiting
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Admin Brute Force Threshold (attempts)</span>
              <input
                type="number"
                min={2}
                max={20}
                className="input"
                value={cfg.adminBruteForceThreshold}
                onChange={e => setCfg({ ...cfg, adminBruteForceThreshold: Number(e.target.value) })}
              />
            </label>
            <label className="block">
              <span className="label">Honeypot Burst Threshold (attempts)</span>
              <input
                type="number"
                min={2}
                max={20}
                className="input"
                value={cfg.honeypotBruteForceThreshold}
                onChange={e => setCfg({ ...cfg, honeypotBruteForceThreshold: Number(e.target.value) })}
              />
            </label>
            <label className="block">
              <span className="label">Port Scan Threshold (distinct ports)</span>
              <input
                type="number"
                min={2}
                max={20}
                className="input"
                value={cfg.portScanThreshold}
                onChange={e => setCfg({ ...cfg, portScanThreshold: Number(e.target.value) })}
              />
            </label>
            <label className="block">
              <span className="label">Detection Sliding Window (seconds)</span>
              <input
                type="number"
                min={15}
                max={3600}
                className="input"
                value={cfg.windowSeconds}
                onChange={e => setCfg({ ...cfg, windowSeconds: Number(e.target.value) })}
              />
            </label>
            <label className="block">
              <span className="label">Login Rate Limit Max Attempts</span>
              <input
                type="number"
                min={3}
                max={50}
                className="input"
                value={cfg.rateLimitMaxAttempts}
                onChange={e => setCfg({ ...cfg, rateLimitMaxAttempts: Number(e.target.value) })}
              />
            </label>
            <label className="block">
              <span className="label">Rate Limit Window (minutes)</span>
              <input
                type="number"
                min={1}
                max={120}
                className="input"
                value={cfg.rateLimitWindowMinutes}
                onChange={e => setCfg({ ...cfg, rateLimitWindowMinutes: Number(e.target.value) })}
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={cfg.autoAlertOnHoneypot}
              onChange={e => setCfg({ ...cfg, autoAlertOnHoneypot: e.target.checked })}
            />
            Trigger real-time Admin Alert Popup on every honeypot interaction
          </label>
          <button disabled={savingCfg} className="btn-primary">
            <CheckCircle2 size={16} />
            {savingCfg ? 'Saving…' : 'Save Detection Rules'}
          </button>
        </form>
      )}

      {/* Security Event Inspector Modal */}
      {selectedEvent && (
        <Modal onClose={() => setSelectedEvent(null)}>
          <h2 className="text-lg font-extrabold">Security Event: {selectedEvent.id}</h2>
          <p className="mt-1 text-xs text-muted">{new Date(selectedEvent.timestamp).toLocaleString()}</p>
          <dl className="mt-4 space-y-2 text-xs">
            {[
              ['Attack Type', selectedEvent.attackType],
              ['Category', selectedEvent.category],
              ['Target', selectedEvent.target],
              ['Source IP', selectedEvent.sourceIp],
              ['GeoIP', selectedEvent.geoLocation],
              ['Severity', selectedEvent.severity],
              ['Rule Triggered', selectedEvent.ruleTriggered],
              ['Attempted Username', selectedEvent.attemptedUsername || '—'],
              ['Detail', selectedEvent.detail],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line pb-1.5">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <button className="btn-primary mt-4 w-full" onClick={() => setSelectedEvent(null)}>
            Close
          </button>
        </Modal>
      )}

      {/* Incident Investigation & History Modal */}
      {selectedAlert && (
        <Modal onClose={() => setSelectedAlert(null)}>
          <h2 className="text-lg font-extrabold">Incident Investigation · {selectedAlert.id}</h2>
          <p className="mt-1 text-xs text-muted">
            {selectedAlert.attackType} · {selectedAlert.target} · {selectedAlert.sourceIp}
          </p>
          <p className="mt-2 rounded-xl bg-app p-3 text-xs font-semibold">{selectedAlert.message}</p>

          <div className="mt-3">
            <span className="label">Investigation / Resolution Note</span>
            <textarea
              className="input"
              rows={2}
              placeholder="Document investigation findings or resolution actions..."
              value={note}
              onChange={e => setNote(e.target.value)}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {selectedAlert.status === 'New' && (
              <button className="btn-ghost flex-1 text-xs" onClick={() => updateAlert(selectedAlert.id, 'Acknowledged', note)}>
                Acknowledge
              </button>
            )}
            {selectedAlert.status !== 'Resolved' && (
              <>
                <button className="btn-primary flex-1 text-xs" onClick={() => updateAlert(selectedAlert.id, 'Investigating', note)}>
                  Mark Investigating
                </button>
                <button
                  className="btn flex-1 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                  onClick={() => updateAlert(selectedAlert.id, 'Resolved', note)}
                >
                  Resolve Incident
                </button>
              </>
            )}
          </div>

          <div className="mt-4 border-t border-line pt-3">
            <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted">
              Incident Investigation History
            </h3>
            <div className="max-h-40 space-y-2 overflow-y-auto text-xs">
              {(selectedAlert.history || []).map((h: any, i: number) => (
                <div key={i} className="rounded-lg bg-app p-2">
                  <div className="flex justify-between font-bold">
                    <span>{h.status}</span>
                    <span className="text-muted">{new Date(h.at).toLocaleString()}</span>
                  </div>
                  <div className="text-muted">
                    By {h.actor}
                    {h.note ? ` — ${h.note}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button className="btn-ghost mt-4 w-full" onClick={() => setSelectedAlert(null)}>
            Close
          </button>
        </Modal>
      )}
    </div>
  );
}
