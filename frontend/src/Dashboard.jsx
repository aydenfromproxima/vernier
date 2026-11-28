import { useEffect, useState } from 'react';

import { API_URL } from './config';

export default function Dashboard() {
  const [stats, setStats] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('vernier-token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const [statsRes, histRes] = await Promise.all([
        fetch(`${API_URL}/stats`, { headers }),
        fetch(`${API_URL}/history?limit=25`, { headers }),
      ]);
      const statsData = await statsRes.json();
      const histData = await histRes.json();

      if (statsData.status === 'ok') setStats(statsData.stats || []);
      if (histData.status === 'ok') setHistory(histData.history || []);
    } catch (err) {
      setError('Could not load analytics. Make sure Flask and MongoDB are running.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const exportCSV = () => {
    if (!history.length) return;
    const headers = [
      'Timestamp',
      'Pipeline Version',
      'Predicted Width (cm)',
      'Predicted Height (cm)',
      'Actual Width (cm)',
      'Actual Height (cm)',
      'Accuracy (%)',
      '3D Flat',
      'Status',
    ];

    const rows = history.map((row) => [
      row.timestamp || '',
      row.pipeline_version || '',
      row.predicted_cm?.width ?? '',
      row.predicted_cm?.height ?? '',
      row.ground_truth_cm?.width ?? '',
      row.ground_truth_cm?.height ?? '',
      row.accuracy_pct ?? '',
      row.perspective_corrected ? 'Yes' : 'No',
      row.error ? 'Failed' : 'OK',
    ]);

    const csvContent = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vernier-measurements-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };



  const totalSamples = stats.reduce((sum, s) => sum + (s.samples || 0), 0);
  const overallAvg =
    totalSamples > 0
      ? (
          stats.reduce((sum, s) => sum + s.avg_accuracy_pct * s.samples, 0) /
          totalSamples
        ).toFixed(1)
      : '—';
  const latestVersion = stats.length > 0 ? stats[stats.length - 1] : null;

  return (
    <div className="max-w-5xl mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Analytics & Measurement History
          </h2>
          <p className="text-xs text-slate-500">
            Track real-world accuracy across CV pipeline upgrades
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
            onClick={fetchData}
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

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">OVERALL ACCURACY</p>
          <p className="text-2xl font-bold mt-1 text-emerald-500">
            {overallAvg === '—' ? '—' : `${overallAvg}%`}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Across {totalSamples} ground-truth verified runs
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">LATEST PIPELINE</p>
          <p className="text-lg font-bold mt-1 text-indigo-400 truncate">
            {latestVersion ? latestVersion._id : 'No verified runs yet'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {latestVersion
              ? `Avg ${latestVersion.avg_accuracy_pct.toFixed(1)}% (${latestVersion.samples} samples)`
              : 'Log actual ruler sizes to populate'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">TOTAL LOGGED RUNS</p>
          <p className="text-2xl font-bold mt-1 text-slate-900 dark:text-white">
            {history.length}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Showing latest 30 from MongoDB
          </p>
        </div>
      </div>

      {/* Accuracy by Pipeline Version */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Accuracy by Pipeline Version
        </h3>
        {stats.length === 0 ? (
          <p className="text-xs text-slate-500">
            No ground-truth accuracy logged yet. Measure an object and submit its actual ruler size.
          </p>
        ) : (
          <div className="space-y-3">
            {stats.map((s) => {
              const pct = Math.min(100, Math.max(0, s.avg_accuracy_pct));
              return (
                <div key={s._id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {s._id} <span className="text-slate-400">({s.samples} runs)</span>
                    </span>
                    <span
                      className={`font-semibold ${
                        pct >= 90 ? 'text-emerald-500' : 'text-amber-500'
                      }`}
                    >
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct >= 90 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Measurements Table */}
      <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">
          Recent Measurements
        </h3>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-2 pr-3">Time</th>
              <th className="py-2 pr-3">Version</th>
              <th className="py-2 pr-3">Predicted (cm)</th>
              <th className="py-2 pr-3">Actual (cm)</th>
              <th className="py-2 pr-3">Accuracy</th>
              <th className="py-2">3D Flat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {history.map((row) => {
              const pred = row.predicted_cm;
              const gt = row.ground_truth_cm;
              const timeStr = row.timestamp
                ? new Date(row.timestamp).toLocaleString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '—';

              return (
                <tr key={row._id} className="text-slate-700 dark:text-slate-300">
                  <td className="py-2 pr-3 whitespace-nowrap text-slate-400">{timeStr}</td>
                  <td className="py-2 pr-3 font-mono text-[11px]">{row.pipeline_version}</td>
                  <td className="py-2 pr-3">
                    {row.error ? (
                      <span className="text-red-400">Failed</span>
                    ) : pred?.width ? (
                      `${pred.width} × ${pred.height}`
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-2 pr-3">
                    {gt?.width ? `${gt.width} × ${gt.height}` : <span className="text-slate-500">—</span>}
                  </td>
                  <td className="py-2 pr-3 font-semibold">
                    {row.accuracy_pct !== null && row.accuracy_pct !== undefined ? (
                      <span
                        className={
                          row.accuracy_pct >= 90 ? 'text-emerald-500' : 'text-amber-500'
                        }
                      >
                        {row.accuracy_pct}%
                      </span>
                    ) : (
                      <span className="text-slate-500">Pending</span>
                    )}
                  </td>
                  <td className="py-2">
                    {row.perspective_corrected ? (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400 text-[10px]">
                        Yes
                      </span>
                    ) : (
                      <span className="text-slate-500">No</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}