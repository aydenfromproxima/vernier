import { useEffect, useState } from 'react';
import { API_URL } from './config';

export default function Dashboard() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem('vernier-token'));

  const fetchHistory = async () => {
    const token = localStorage.getItem('vernier-token');
    if (!token) {
      setLoggedIn(false);
      setHistory([]);
      setLoading(false);
      return;
    }

    setLoggedIn(true);
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/history?limit=30`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        setLoggedIn(false);
        setHistory([]);
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (data.status === 'ok') {
        setHistory(data.history || []);
      } else {
        setError(data.error || 'Could not load measurement history.');
      }
    } catch {
      setError('Could not load measurement history. Please try again.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const exportCSV = () => {
    if (!history.length) return;
    const headers = [
      'Date & Time',
      'Width (cm)',
      'Height (cm)',
      'Depth (cm)',
      'Reference (cm)',
      'Status',
    ];

    const rows = history.map((row) => [
      row.timestamp ? new Date(row.timestamp).toLocaleString() : '',
      row.predicted_cm?.width ?? '',
      row.predicted_cm?.height ?? '',
      row.predicted_cm?.depth ?? '',
      row.reference_cm ? `${row.reference_cm.width} x ${row.reference_cm.height}` : '',
      row.error ? 'Failed' : 'OK',
    ]);

    const csvContent = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vernier-history-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!loggedIn) {
    return (
      <div className="max-w-xl mx-auto p-8 mt-12 text-center">
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Log in to view your history
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Your saved measurements are private to your account. Use the Login button in the top right to access your history.
          </p>
        </div>
      </div>
    );
  }

  const validRuns = history.filter((r) => !r.error && r.predicted_cm?.width);
  const latest = validRuns[0];

  return (
    <div className="max-w-5xl mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Measurement History
          </h2>
          <p className="text-xs text-slate-500">
            Your saved 2D & 3D measurements
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            disabled={!history.length}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            Export CSV
          </button>
          <button
            onClick={fetchHistory}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">SAVED MEASUREMENTS</p>
          <p className="text-2xl font-bold mt-1 text-slate-900 dark:text-white">
            {history.length}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Showing latest 30 scans
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">LATEST MEASUREMENT</p>
          <p className="text-2xl font-bold mt-1 text-indigo-500">
            {latest
              ? `${latest.predicted_cm.width} × ${latest.predicted_cm.height} cm`
              : '—'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {latest?.predicted_cm?.depth != null
              ? `3D Depth: ${latest.predicted_cm.depth} cm`
              : 'Measure an object to see it here'}
          </p>
        </div>
      </div>

      {/* History Table */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">
          Recent Scans
        </h3>

        {history.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No measurements recorded yet. Head to Measure to scan your first object.
          </p>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-3">Date & Time</th>
                <th className="py-2 pr-3">Width × Height (cm)</th>
                <th className="py-2 pr-3">Depth (3D)</th>
                <th className="py-2">Reference Used</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {history.map((row) => {
                const pred = row.predicted_cm;
                const ref = row.reference_cm;
                const timeStr = row.timestamp
                  ? new Date(row.timestamp).toLocaleString(undefined, {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '—';

                return (
                  <tr key={row._id} className="text-slate-700 dark:text-slate-300">
                    <td className="py-2.5 pr-3 whitespace-nowrap text-slate-400">{timeStr}</td>
                    <td className="py-2.5 pr-3 font-medium">
                      {row.error ? (
                        <span className="text-red-400">Failed</span>
                      ) : pred?.width ? (
                        `${pred.width} × ${pred.height} cm`
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {pred?.depth != null ? `${pred.depth} cm` : <span className="text-slate-500">—</span>}
                    </td>
                    <td className="py-2.5 text-slate-400">
                      {ref?.width ? `${ref.width} × ${ref.height} cm` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}