import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Eye, EyeOff, Lock, ShieldAlert, Terminal } from 'lucide-react';
import { api, errMsg } from '../services/api';

interface BannerItem {
  service: 'SSH' | 'FTP' | 'Telnet' | 'HTTP Mock Banking Login';
  port: number;
  banner: string;
  isolation: string;
}

export default function HoneypotLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [err, setErr] = useState('');

  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [svc, setSvc] = useState<'SSH' | 'FTP' | 'Telnet'>('SSH');
  const [svcUser, setSvcUser] = useState('root');
  const [svcCmd, setSvcCmd] = useState('whoami');
  const [svcOut, setSvcOut] = useState<any>(null);

  useEffect(() => {
    api
      .get('/honeypot/banners')
      .then(r => setBanners(r.data.services || []))
      .catch(() => {});
  }, []);

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setResponse(null);
    if (!username.trim()) return setErr('Enter a dummy username or banking ID.');
    setBusy(true);
    try {
      await api.post('/honeypot/login', { username, password });
    } catch (x: any) {
      if (x?.response?.status === 401 && x?.response?.data) {
        setResponse(x.response.data);
      } else {
        setErr(errMsg(x));
      }
    } finally {
      setPassword(''); // Clear password immediately from component state
      setBusy(false);
    }
  };

  const probeService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSvcOut(null);
    try {
      await api.post('/honeypot/service', { service: svc, username: svcUser, command: svcCmd });
    } catch (x: any) {
      if (x?.response?.data) setSvcOut(x.response.data);
    }
  };

  return (
    <div className="min-h-screen bg-[#071024] text-white">
      {/* Mandatory Controlled Security Demonstration Banner */}
      <div className="border-b border-amber-400/40 bg-amber-500/15 px-4 py-3 text-center text-xs font-semibold text-amber-200">
        <span className="inline-flex items-center gap-2">
          <AlertTriangle size={15} className="shrink-0 text-amber-400" />
          CONTROLLED SECURITY DEMONSTRATION — Low-Interaction Banking Honeypot (DMZ-VLAN-40 Isolated).
          Do not enter real banking credentials. Raw submitted passwords are NEVER stored.
        </span>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 p-6 lg:grid-cols-2 lg:py-12">
        {/* Left: Mock Banking Login Portal */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0d1936] p-6 shadow-2xl">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-gold font-extrabold text-navy">C</div>
                <div>
                  <h1 className="text-lg font-extrabold">Citris Online Banking</h1>
                  <p className="text-xs text-white/60">Legacy Corporate Portal · Decoy Endpoint (:8080)</p>
                </div>
              </div>
              <span className="rounded-full border border-red-400/40 bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300">
                HONEYPOT DECOY
              </span>
            </div>

            <form onSubmit={submitLogin} className="mt-6 space-y-4" noValidate>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-white/70">Dummy Customer ID / Username</span>
                <input
                  className="w-full rounded-xl border border-white/15 bg-[#071024] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-royal"
                  placeholder="e.g., admin_vault or dummy.user"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-white/70">Dummy Password (never stored)</span>
                <div className="relative">
                  <input
                    className="w-full rounded-xl border border-white/15 bg-[#071024] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-royal"
                    type={show ? 'text' : 'password'}
                    placeholder="Enter any dummy test value"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-3 text-white/50 hover:text-white"
                  >
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {err && <p className="text-xs font-semibold text-red-400">{err}</p>}

              <button
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-royal px-4 py-2.5 text-sm font-bold text-white hover:bg-royal/90 disabled:opacity-50"
              >
                <Lock size={16} />
                {busy ? 'Processing…' : 'Sign In to Legacy Portal'}
              </button>
            </form>

            {response && (
              <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs">
                <div className="flex items-center gap-2 font-bold text-red-300">
                  <ShieldAlert size={16} />
                  {response.message}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-white/80">
                  <div>Event ID: <span className="font-mono font-bold">{response.eventId}</span></div>
                  <div>Severity: <span className="font-bold text-amber-300">{response.severity}</span></div>
                  <div className="col-span-2">Classification: <b>{response.classification}</b></div>
                  <div className="col-span-2 text-emerald-300">Password handling: [REDACTED — NOT STORED]</div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-white/60">
            <span>Isolation: No route to real banking DB or OS</span>
            <Link to="/admin/security" className="font-semibold text-gold hover:underline">
              Open Cybersecurity Center →
            </Link>
          </div>
        </div>

        {/* Right: Emulated Low-Interaction Decoy Services (SSH, FTP, Telnet) */}
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#0d1936] p-6 shadow-2xl">
          <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
            <Terminal size={20} className="text-gold" />
            <div>
              <h2 className="text-lg font-extrabold">Low-Interaction Decoy Service Emulators</h2>
              <p className="text-xs text-white/60">Fake SSH (22), FTP (21), and Telnet (23) protocol banners</p>
            </div>
          </div>

          <div className="space-y-2">
            {banners.map(b => (
              <div key={b.service} className="rounded-xl border border-white/10 bg-[#071024] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gold">
                    {b.service} · Port {b.port}
                  </span>
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    EMULATED
                  </span>
                </div>
                <div className="mt-1 font-mono text-white/85">{b.banner}</div>
                <div className="mt-1 text-[11px] text-white/50">{b.isolation}</div>
              </div>
            ))}
          </div>

          <form onSubmit={probeService} className="space-y-3 rounded-xl border border-white/10 bg-[#071024] p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-white/70">
              Test Controlled Decoy Interaction
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs text-white/60">Target Decoy Service</span>
                <select
                  className="w-full rounded-xl border border-white/15 bg-[#0d1936] px-3 py-2 text-xs text-white"
                  value={svc}
                  onChange={e => setSvc(e.target.value as any)}
                >
                  <option value="SSH">SSH (Port 22)</option>
                  <option value="FTP">FTP (Port 21)</option>
                  <option value="Telnet">Telnet (Port 23)</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-white/60">Dummy Username</span>
                <input
                  className="w-full rounded-xl border border-white/15 bg-[#0d1936] px-3 py-2 text-xs text-white"
                  value={svcUser}
                  onChange={e => setSvcUser(e.target.value)}
                />
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs text-white/60">Dummy Command / Probe String (never executed)</span>
              <input
                className="w-full rounded-xl border border-white/15 bg-[#0d1936] px-3 py-2 font-mono text-xs text-white"
                value={svcCmd}
                onChange={e => setSvcCmd(e.target.value)}
              />
            </label>
            <button className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-navy hover:bg-amber-400">
              Send Decoy Probe
            </button>

            {svcOut && (
              <div className="rounded-lg border border-amber-400/30 bg-amber-500/10 p-3 font-mono text-xs text-amber-200">
                <div>&gt; {svcOut.decoyResponse}</div>
                <div className="mt-1 text-white/70">
                  Logged: {svcOut.eventId} · {svcOut.classification} ({svcOut.severity})
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
