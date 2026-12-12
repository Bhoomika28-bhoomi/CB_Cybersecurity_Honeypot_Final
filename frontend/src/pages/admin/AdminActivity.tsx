import { useEffect, useState } from 'react';
import { api, errMsg, fdate, inr } from '../../services/api';
import { PageHead, Tabs } from '../../components/ui';

export default function AdminActivity() {
  const [tab, setTab] = useState('Activity log');
  const [logs, setLogs] = useState<any[]>([]);
  const [suspicious, setSuspicious] = useState<any[]>([]);
  const [tx, setTx] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api
      .get('/admin/activity')
      .then(r => setLogs(r.data))
      .catch(e => setErr(errMsg(e)));
    api
      .get('/admin/suspicious-logins')
      .then(r => setSuspicious(r.data))
      .catch(e => setErr(errMsg(e)));
  }, []);

  useEffect(() => {
    const t = setTimeout(
      () =>
        api
          .get('/admin/transactions', { params: { q } })
          .then(r => setTx(r.data.transactions || []))
          .catch(e => setErr(errMsg(e))),
      250
    );
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div>
      <PageHead title="Activity Logs" sub="Audit trail of admin actions, suspicious logins, and customer transactions." />
      <Tabs tabs={['Activity log', 'Suspicious Logins', 'Transactions']} value={tab} onChange={setTab} />
      {err && <p className="mb-3 text-red-500">{err}</p>}

      {tab === 'Activity log' && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-line">
                <th className="th">When</th>
                <th className="th">Who</th>
                <th className="th">Action</th>
                <th className="th">Detail</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id} className="border-b border-line last:border-0">
                  <td className="td whitespace-nowrap text-xs">{new Date(l.date).toLocaleString()}</td>
                  <td className="td">
                    {l.actorName}
                    <div className="text-xs capitalize text-muted">{l.role}</div>
                  </td>
                  <td className="td font-semibold">{l.action}</td>
                  <td className="td text-xs text-muted">{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!logs.length && <p className="py-8 text-center text-sm text-muted">No activity yet.</p>}
        </div>
      )}

      {tab === 'Suspicious Logins' && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-line">
                <th className="th">Time</th>
                <th className="th">Target</th>
                <th className="th">Attempted Account</th>
                <th className="th">Source IP</th>
                <th className="th">Severity</th>
                <th className="th">Detail</th>
              </tr>
            </thead>
            <tbody>
              {suspicious.map(s => (
                <tr key={s.id} className="border-b border-line last:border-0">
                  <td className="td whitespace-nowrap text-xs">{new Date(s.timestamp).toLocaleString()}</td>
                  <td className="td font-semibold">{s.target}</td>
                  <td className="td font-mono text-xs">{s.attemptedUsername || '—'}</td>
                  <td className="td font-mono text-xs">{s.sourceIp}</td>
                  <td className="td">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        s.severity === 'HIGH'
                          ? 'bg-red-500/15 text-red-500'
                          : s.severity === 'MEDIUM'
                          ? 'bg-amber-500/20 text-amber-500'
                          : 'bg-sky-500/15 text-sky-500'
                      }`}
                    >
                      {s.severity}
                    </span>
                  </td>
                  <td className="td text-xs text-muted">{s.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!suspicious.length && <p className="py-8 text-center text-sm text-muted">No suspicious login events detected yet.</p>}
        </div>
      )}

      {tab === 'Transactions' && (
        <div className="card">
          <input
            className="input mb-3"
            placeholder="Search by customer, ID, description or reference"
            value={q}
            onChange={e => setQ(e.target.value)}
            aria-label="Search transactions"
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-line">
                  <th className="th">Date</th>
                  <th className="th">Customer</th>
                  <th className="th">Description</th>
                  <th className="th">Reference</th>
                  <th className="th text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {tx.map(t => (
                  <tr key={t.id} className="border-b border-line last:border-0">
                    <td className="td whitespace-nowrap">{fdate(t.date)}</td>
                    <td className="td">
                      {t.customerName}
                      <div className="text-xs text-muted">{t.customerId}</div>
                    </td>
                    <td className="td">{t.desc}</td>
                    <td className="td text-xs text-muted">{t.ref}</td>
                    <td className="td text-right font-bold">
                      {t.type === 'credit' ? '+' : '-'}
                      {inr(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!tx.length && <p className="py-8 text-center text-sm text-muted">No transactions found.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
