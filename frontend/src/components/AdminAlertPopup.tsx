import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertOctagon, AlertTriangle, CheckCircle2, Eye, Search, ShieldAlert, X } from 'lucide-react';
import { api, errMsg } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal } from './ui';

export interface SecurityAlertItem {
  id: string;
  eventId: string;
  title: string;
  message: string;
  attackType: string;
  target: string;
  sourceIp: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  timestamp: string;
  status: 'New' | 'Acknowledged' | 'Investigating' | 'Resolved';
  isSimulation?: boolean;
}

export default function AdminAlertPopup({ onAlertCountChange }: { onAlertCountChange?: (count: number) => void }) {
  const { toast } = useApp();
  const nav = useNavigate();
  const [queue, setQueue] = useState<SecurityAlertItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [noteModal, setNoteModal] = useState<{ alert: SecurityAlertItem; action: 'Investigating' | 'Resolved' } | null>(null);
  const [note, setNote] = useState('');
  const dismissedIds = useRef<Set<string>>(new Set());

  const syncNewAlerts = useCallback(async () => {
    try {
      const r = await api.get('/security/alerts', { params: { status: 'New' } });
      const fresh: SecurityAlertItem[] = (r.data || []).filter((a: SecurityAlertItem) => !dismissedIds.current.has(a.id));
      setQueue(fresh);
      onAlertCountChange?.(fresh.length);
    } catch {
      // Ignore transient polling errors
    }
  }, [onAlertCountChange]);

  useEffect(() => {
    syncNewAlerts();
    const token = localStorage.getItem('cb_token');
    let es: EventSource | null = null;
    if (token && typeof EventSource !== 'undefined') {
      es = new EventSource(`/api/security/stream?token=${encodeURIComponent(token)}`);
      es.addEventListener('security-alert', (ev: MessageEvent) => {
        try {
          const alert: SecurityAlertItem = JSON.parse(ev.data);
          if (alert.status === 'New' && !dismissedIds.current.has(alert.id)) {
            setQueue(prev => {
              if (prev.some(x => x.id === alert.id)) return prev;
              const next = [alert, ...prev];
              onAlertCountChange?.(next.length);
              return next;
            });
            setIdx(0);
          }
        } catch {
          // ignore malformed event
        }
      });
      es.addEventListener('security-alert-updated', (ev: MessageEvent) => {
        try {
          const updated: SecurityAlertItem = JSON.parse(ev.data);
          if (updated.status !== 'New') {
            dismissedIds.current.add(updated.id);
            setQueue(prev => {
              const next = prev.filter(x => x.id !== updated.id);
              onAlertCountChange?.(next.length);
              return next;
            });
          }
        } catch {
          // ignore
        }
      });
    }

    const timer = setInterval(syncNewAlerts, 4000);
    return () => {
      clearInterval(timer);
      es?.close();
    };
  }, [syncNewAlerts, onAlertCountChange]);

  useEffect(() => {
    if (idx >= queue.length && queue.length > 0) setIdx(0);
  }, [queue.length, idx]);

  const act = async (alert: SecurityAlertItem, status: 'Acknowledged' | 'Investigating' | 'Resolved', actionNote?: string) => {
    setBusy(true);
    try {
      await api.patch(`/security/alerts/${alert.id}`, { status, note: actionNote });
      dismissedIds.current.add(alert.id);
      setQueue(prev => {
        const next = prev.filter(x => x.id !== alert.id);
        onAlertCountChange?.(next.length);
        return next;
      });
      toast(`Alert ${alert.id} marked as ${status}`);
      if (status === 'Investigating') {
        nav(`/admin/security?investigate=${encodeURIComponent(alert.id)}`);
      }
    } catch (e) {
      toast(errMsg(e), true);
    } finally {
      setBusy(false);
    }
  };

  if (!queue.length && !noteModal) return null;
  const current = queue[idx] || queue[0];

  const themeBySeverity = (sev: SecurityAlertItem['severity']) => {
    if (sev === 'HIGH') {
      return {
        wrap: 'border-red-500 bg-[#0b132b] text-white shadow-2xl shadow-red-950/60',
        head: 'bg-red-600 text-white',
        badge: 'bg-red-500/20 text-red-300 border border-red-400/40',
        Icon: AlertOctagon,
      };
    }
    if (sev === 'MEDIUM') {
      return {
        wrap: 'border-amber-400 bg-[#0b132b] text-white shadow-2xl shadow-amber-950/50',
        head: 'bg-amber-500 text-navy',
        badge: 'bg-amber-400/20 text-amber-300 border border-amber-400/40',
        Icon: AlertTriangle,
      };
    }
    return {
      wrap: 'border-sky-400 bg-[#0b132b] text-white shadow-2xl',
      head: 'bg-sky-600 text-white',
      badge: 'bg-sky-500/20 text-sky-300 border border-sky-400/40',
      Icon: ShieldAlert,
    };
  };

  return (
    <>
      {current && (
        <div
          role="alertdialog"
          aria-live="assertive"
          aria-label={current.title}
          className="fixed bottom-5 right-5 z-50 w-[420px] max-w-[calc(100vw-2rem)]"
        >
          {(() => {
            const th = themeBySeverity(current.severity);
            const Icon = th.Icon;
            return (
              <div className={`overflow-hidden rounded-2xl border-2 ${th.wrap}`}>
                <div className={`flex items-center justify-between gap-2 px-4 py-2.5 ${th.head}`}>
                  <div className="flex items-center gap-2 font-extrabold tracking-wide text-sm">
                    <Icon size={18} className="shrink-0 animate-pulse" />
                    <span>{current.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {queue.length > 1 && (
                      <div className="flex items-center gap-1 rounded-lg bg-black/20 px-2 py-0.5 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setIdx((idx - 1 + queue.length) % queue.length)}
                          className="px-1 hover:opacity-75"
                          aria-label="Previous alert"
                        >
                          ‹
                        </button>
                        <span>
                          {idx + 1}/{queue.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIdx((idx + 1) % queue.length)}
                          className="px-1 hover:opacity-75"
                          aria-label="Next alert"
                        >
                          ›
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => act(current, 'Acknowledged', 'Dismissed from live alert popup')}
                      aria-label="Acknowledge and close alert"
                      className="rounded-lg p-0.5 hover:bg-black/20"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                <div className="space-y-3 p-4 text-sm">
                  <p className="font-semibold text-white/95">{current.message}</p>

                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-xl bg-white/5 p-3 text-xs">
                    <div>
                      <dt className="text-white/55">Attack Type</dt>
                      <dd className="font-bold text-white">{current.attackType}</dd>
                    </div>
                    <div>
                      <dt className="text-white/55">Target</dt>
                      <dd className="font-bold text-white">{current.target}</dd>
                    </div>
                    <div>
                      <dt className="text-white/55">Source IP</dt>
                      <dd className="font-mono font-semibold text-white">{current.sourceIp}</dd>
                    </div>
                    <div>
                      <dt className="text-white/55">Severity & Status</dt>
                      <dd className="flex items-center gap-1.5">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${th.badge}`}>
                          {current.severity}
                        </span>
                        <span className="text-white/80">{current.status}</span>
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-white/55">Time</dt>
                      <dd className="text-white/85">{new Date(current.timestamp).toLocaleString()}</dd>
                    </div>
                  </dl>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => nav(`/admin/security?alert=${encodeURIComponent(current.id)}`)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
                    >
                      <Eye size={14} />
                      View Incident
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => act(current, 'Acknowledged')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-navy hover:bg-amber-400"
                    >
                      <CheckCircle2 size={14} />
                      Acknowledge
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setNote('');
                        setNoteModal({ alert: current, action: 'Investigating' });
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-royal px-3 py-2 text-xs font-bold text-white hover:bg-royal/90"
                    >
                      <Search size={14} />
                      Investigate
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setNote('');
                        setNoteModal({ alert: current, action: 'Resolved' });
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <CheckCircle2 size={14} />
                      Resolve
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {noteModal && (
        <Modal onClose={() => setNoteModal(null)}>
          <h2 className="text-lg font-extrabold">
            {noteModal.action === 'Investigating' ? 'Start Incident Investigation' : 'Resolve Security Incident'}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {noteModal.alert.id} · {noteModal.alert.attackType} ({noteModal.alert.sourceIp})
          </p>
          <label className="mt-3 block">
            <span className="label">
              {noteModal.action === 'Investigating' ? 'Investigation notes (optional)' : 'Resolution summary (optional)'}
            </span>
            <textarea
              className="input"
              rows={3}
              maxLength={300}
              placeholder={
                noteModal.action === 'Investigating'
                  ? 'e.g., Inspecting source IP logs and honeypot session telemetry...'
                  : 'e.g., Confirmed controlled simulation / blocked malicious probe.'
              }
              value={note}
              onChange={e => setNote(e.target.value)}
            />
          </label>
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => setNoteModal(null)}>
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              className="btn-primary flex-1"
              onClick={async () => {
                const target = noteModal;
                setNoteModal(null);
                await act(target.alert, target.action, note);
              }}
            >
              Confirm {noteModal.action}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
