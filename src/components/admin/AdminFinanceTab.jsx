import { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';

const TX_STATUS_BADGES = {
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-slate-100 text-slate-700 border-slate-300',
};

function formatLKR(val) {
  return `LKR ${Number(val || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * FR-7.6, FR-7.7, FR-7.8: Financial Records, All Transactions, and Finance Analytics
 */
export default function AdminFinanceTab({ token }) {
  const [subView, setSubView] = useState('transactions'); // 'transactions' | 'analytics'
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);

      const res = await fetch(`/api/admin/finance/transactions?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Failed to load transactions');

      setTransactions(data.data.transactions || []);
      setTotal(data.data.total || 0);
      setTotalPages(data.data.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [token, page, search, statusFilter]);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/finance/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Failed to load finance analytics');
      setAnalytics(data.data);
    } catch (err) {
      setError(err.message || 'Failed to load finance analytics.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (subView === 'transactions') {
      fetchTransactions();
    } else {
      fetchAnalytics();
    }
  }, [subView, fetchTransactions, fetchAnalytics]);

  const handleStatusUpdate = async (txId, newStatus) => {
    setError('');
    try {
      const res = await fetch(`/api/admin/finance/transactions/${txId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Failed to update transaction');

      setToast(`Transaction #${txId} marked as ${newStatus}.`);
      setTimeout(() => setToast(''), 3000);
      fetchTransactions();
    } catch (err) {
      setError(err.message || 'Failed to update transaction status.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Financial Records & Analytics</h2>
          <p className="text-xs text-slate-500">
            View all platform payment transactions, manage statuses, and analyze financial trends
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView('transactions')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              subView === 'transactions'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            All Transactions ({total})
          </button>
          <button
            type="button"
            onClick={() => setSubView('analytics')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              subView === 'analytics'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Finance Analytics
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {toast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {subView === 'transactions' ? (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search transaction ID, renter, email, or item..."
                className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
                <option value="failed">Failed</option>
              </select>
              <button
                type="button"
                onClick={fetchTransactions}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                    <th className="py-3 px-4">Transaction</th>
                    <th className="py-3 px-4">Item & Category</th>
                    <th className="py-3 px-4">Renter / Provider</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading && transactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        Loading transactions...
                      </td>
                    </tr>
                  ) : transactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No transactions found.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-mono font-semibold text-slate-800">
                            {tx.transaction_id}
                          </div>
                          <div className="text-slate-400">
                            {new Date(tx.created_at).toLocaleString()} • {tx.payment_method}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{tx.item_name}</div>
                          <div className="text-slate-400">{tx.category_name}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-slate-800">Renter: {tx.renter_name}</div>
                          <div className="text-slate-400">Provider: {tx.provider_name}</div>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {formatLKR(tx.amount)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                              TX_STATUS_BADGES[tx.status] || TX_STATUS_BADGES.pending
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <select
                            value={tx.status}
                            onChange={(e) => handleStatusUpdate(tx.id, e.target.value)}
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          >
                            <option value="completed">completed</option>
                            <option value="pending">pending</option>
                            <option value="refunded">refunded</option>
                            <option value="failed">failed</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* FR-7.8: Finance Analytics */
        analytics && (
          <div className="space-y-6">
            {/* Totals by Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {analytics.by_status.map((s) => (
                <div key={s.status} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <div className="text-xs font-semibold uppercase text-slate-500">{s.status}</div>
                  <div className="text-xl font-black text-slate-900 mt-1.5">
                    {formatLKR(s.total_amount)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{s.count} transactions</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Monthly Trends */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Monthly Financial Trends</h3>
                {analytics.monthly_trends.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No monthly data yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {analytics.monthly_trends.map((m) => (
                      <div key={m.month} className="py-2.5 flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-slate-800">{m.month}</div>
                          <div className="text-slate-400">{m.transaction_count} transactions</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-emerald-700">
                            {formatLKR(m.completed_amount)}
                          </div>
                          {m.refunded_amount > 0 && (
                            <div className="text-red-500">
                              -{formatLKR(m.refunded_amount)} refunded
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Category Totals */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Totals by Category</h3>
                <div className="divide-y divide-slate-100 text-xs">
                  {analytics.by_category.map((c) => (
                    <div key={c.category_id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-800">{c.category_name}</div>
                        <div className="text-slate-400">{c.transaction_count} payments</div>
                      </div>
                      <div className="font-bold text-slate-900">{formatLKR(c.total_amount)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Top Providers */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Top Earning Providers</h3>
              {analytics.top_providers.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No provider revenue yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {analytics.top_providers.map((p) => (
                    <div key={p.provider_id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-800">{p.provider_name}</div>
                        <div className="text-slate-400">
                          {p.provider_email} • {p.transaction_count} completed rentals
                        </div>
                      </div>
                      <div className="font-bold text-emerald-700">{formatLKR(p.total_revenue)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
