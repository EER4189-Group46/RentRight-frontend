import { useState, useEffect, useCallback } from 'react';
import {
  FileBarChart2,
  Calendar,
  Download,
  RefreshCw,
  TrendingUp,
  DollarSign,
  Receipt,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';

function formatLKR(val) {
  return `LKR ${Number(val || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * FR-7.4 & FR-7.5: Central Reporting Screen & Selectable Date-Range Revenue Report
 */
export default function AdminReportsTab({ token }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [groupBy, setGroupBy] = useState('day');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchReport = useCallback(
    async (sDate = startDate, eDate = endDate, gBy = groupBy) => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({ groupBy: gBy });
        if (sDate) params.set('startDate', sDate);
        if (eDate) params.set('endDate', eDate);

        const res = await fetch(`/api/admin/reports/revenue?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!data.success) {
          throw new Error(data.message || 'Failed to generate revenue report');
        }
        setReport(data.data);
      } catch (err) {
        setError(err.message || 'Failed to generate revenue report.');
      } finally {
        setLoading(false);
      }
    },
    [token, startDate, endDate, groupBy]
  );

  useEffect(() => {
    fetchReport('', '', 'day');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyPreset = (days) => {
    if (!days) {
      setStartDate('');
      setEndDate('');
      fetchReport('', '', groupBy);
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    const s = start.toISOString().slice(0, 10);
    const e = end.toISOString().slice(0, 10);
    setStartDate(s);
    setEndDate(e);
    fetchReport(s, e, groupBy);
  };

  const handleExportCSV = () => {
    if (!report) return;
    const rows = [
      ['Period', 'Transactions', 'Revenue (LKR)', 'Refunded (LKR)'],
      ...report.by_period.map((p) => [
        p.period,
        p.transaction_count,
        p.revenue.toFixed(2),
        p.refunded.toFixed(2),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rentright-revenue-report-${startDate || 'all'}-to-${endDate || 'now'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const maxPeriodRevenue = report?.by_period?.length
    ? Math.max(...report.by_period.map((p) => p.revenue), 1)
    : 1;

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileBarChart2 className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">Platform Revenue Reports</h2>
              <p className="text-xs text-slate-500">
                Generate platform-wide revenue reports over a selectable date range
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPreset(7)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => applyPreset(30)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              Last 30 Days
            </button>
            <button
              type="button"
              onClick={() => applyPreset(null)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              All Time
            </button>
            {report && (
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchReport();
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Start Date
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
              End Date
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Group By
            </label>
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="day">Daily</option>
              <option value="month">Monthly</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
        </form>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                <span>Total Revenue</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {formatLKR(report.summary.total_revenue)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {report.summary.completed_count} completed payments
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                <span>Avg Transaction</span>
                <TrendingUp className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {formatLKR(report.summary.avg_transaction_value)}
              </div>
              <div className="text-xs text-slate-500 mt-1">Per completed rental</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                <span>Total Transactions</span>
                <Receipt className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {report.summary.total_transactions}
              </div>
              <div className="text-xs text-slate-500 mt-1">All statuses in range</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                <span>Refunded</span>
                <RotateCcw className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {formatLKR(report.summary.refunded_amount)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {report.summary.refunded_count} refunded transactions
              </div>
            </div>
          </div>

          {/* Period Breakdown & Category Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Revenue Over Time</h3>
              {report.by_period.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No payment records found in this date range.
                </p>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {report.by_period.map((p) => (
                    <div key={p.period} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700">{p.period}</span>
                        <span className="text-slate-600">
                          {formatLKR(p.revenue)} ({p.transaction_count} tx)
                        </span>
                      </div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${Math.max(4, (p.revenue / maxPeriodRevenue) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Revenue by Category</h3>
              {report.by_category.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No category revenue data in this range.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {report.by_category.map((c) => (
                    <div key={c.category_id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-800">{c.category_name}</div>
                        <div className="text-slate-400">{c.transaction_count} transactions</div>
                      </div>
                      <div className="font-bold text-emerald-700">{formatLKR(c.revenue)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Top Earning Items */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Top Earning Rental Items</h3>
            {report.top_items.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No item revenue recorded in this date range.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2 pr-4">Item</th>
                      <th className="py-2 pr-4">Provider</th>
                      <th className="py-2 pr-4">Rentals</th>
                      <th className="py-2 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.top_items.map((item) => (
                      <tr key={item.item_id}>
                        <td className="py-2.5 pr-4 font-semibold text-slate-800">{item.item_name}</td>
                        <td className="py-2.5 pr-4 text-slate-600">{item.provider_name}</td>
                        <td className="py-2.5 pr-4 text-slate-600">{item.rental_count}</td>
                        <td className="py-2.5 text-right font-bold text-emerald-700">
                          {formatLKR(item.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
