import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  DollarSign,
  TrendingUp,
  Package,
  Calendar,
  CheckCheck,
  RefreshCw,
  Info,
  Building2,
  User,
  Clock,
  Hash
} from 'lucide-react';

const EMPTY_EARNINGS = {
  total_earnings: 0,
  completed_rentals_count: 0,
  avg_booking_value: 0,
  earnings_by_item: [],
  awaiting_completion: { count: 0, amount: 0 },
  payments: [],
};

const formatRs = (n) =>
  `Rs. ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : '—');

/**
 * FR-6.8: Item Provider earnings summary.
 * Only rentals marked "completed" with a successful payment are counted.
 */
export default function EarningsPage({ onNavigate }) {
  const { user, token, isAuthenticated } = useAuth();
  const [earningsData, setEarningsData] = useState(EMPTY_EARNINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchEarnings = async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/payments/earnings', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (data.success && data.data) {
        setEarningsData({ ...EMPTY_EARNINGS, ...data.data });
      } else {
        setError(data.message || 'Failed to load provider earnings');
      }
    } catch (err) {
      setError(err.message || 'Network error loading earnings data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && user?.role === 'provider') {
      fetchEarnings();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, user, token]);

  if (!isAuthenticated || user?.role !== 'provider') {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
          <Building2 className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Item Provider Access Only</h2>
        <p className="text-sm text-slate-500">Please sign in as an Item Provider to view earnings and revenue reports.</p>
        <button
          onClick={() => onNavigate && onNavigate('login')}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition"
        >
          Sign In
        </button>
      </div>
    );
  }

  const { payments, earnings_by_item: byItem, awaiting_completion: awaiting } = earningsData;
  const maxItemEarned = byItem.length > 0 ? byItem[0].total_earned : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Earnings & Revenue Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Income generated from your completed rentals
          </p>
        </div>

        <button
          onClick={fetchEarnings}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* How earnings are calculated */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-emerald-900">
        <Info className="w-5 h-5 text-emerald-600 shrink-0" />
        <div>
          <span className="font-bold">How earnings are calculated:</span> only rentals that you have marked as{' '}
          <strong>Completed</strong> and that have a successful payment are counted. Pending, rejected,
          cancelled and in-progress rentals are not included.
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Earnings</p>
            <h3 className="text-2xl font-black text-emerald-700 mt-1">{formatRs(earningsData.total_earnings)}</h3>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Completed Rentals</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{earningsData.completed_rentals_count}</h3>
          </div>
          <div className="p-3 bg-slate-100 text-slate-700 rounded-xl">
            <Package className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Avg per Rental</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{formatRs(earningsData.avg_booking_value)}</h3>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Awaiting Completion</p>
            <h3 className="text-2xl font-black text-slate-500 mt-1">{formatRs(awaiting.amount)}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {awaiting.count} paid rental{awaiting.count === 1 ? '' : 's'} in progress · not included
            </p>
          </div>
          <div className="p-3 bg-white text-slate-400 rounded-xl border border-slate-200">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Earnings by item */}
      {!loading && byItem.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">Earnings by Item</h3>
            <span className="text-xs font-medium text-slate-400">
              {byItem.length} item{byItem.length === 1 ? '' : 's'}
            </span>
          </div>
          <ul className="space-y-3">
            {byItem.map((it) => (
              <li key={it.item_id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-slate-800 truncate">{it.item_name}</span>
                  <span className="font-black text-emerald-700 shrink-0">{formatRs(it.total_earned)}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${maxItemEarned > 0 ? Math.max(2, (it.total_earned / maxItemEarned) * 100) : 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  {it.rentals_count} completed rental{it.rentals_count === 1 ? '' : 's'} · {it.rental_days} rental day
                  {it.rental_days === 1 ? '' : 's'}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Completed rentals */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Completed Rentals</h3>
          <span className="text-xs font-medium text-slate-400">
            {payments.length} rental{payments.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-500 space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-emerald-600" />
            <p className="text-sm">Loading earnings history...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <DollarSign className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-800 text-sm">No completed earnings yet</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Once a renter has paid and you mark the rental as completed in Requests, the earnings will appear here.
              </p>
            </div>
            <button
              onClick={() => onNavigate && onNavigate(awaiting.count > 0 ? 'requests' : 'my-items')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition"
            >
              {awaiting.count > 0 ? 'Go to Requests' : 'Manage My Listings'}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {payments.map((p) => (
              <div key={p.payment_id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold text-slate-900 text-sm">{p.item_name}</h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-100 text-purple-800 border border-purple-200 flex items-center gap-1">
                      <CheckCheck className="w-3 h-3" /> Completed
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Renter: <strong className="text-slate-700">{p.renter_name}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatDate(p.start_date)} – {formatDate(p.end_date)} ({p.rental_days} day{p.rental_days === 1 ? '' : 's'})
                    </span>
                    <span className="flex items-center gap-1">
                      <CheckCheck className="w-3.5 h-3.5 text-slate-400" />
                      Completed {formatDate(p.completed_at)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Hash className="w-3 h-3" />
                      REQ-{p.rental_request_id}
                    </span>
                    <span>Paid {formatDate(p.paid_at)}</span>
                    <span className="truncate max-w-[220px]" title={p.transaction_id}>TXN {p.transaction_id}</span>
                  </div>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <span className="text-xs text-slate-400">Earned</span>
                  <div className="text-lg font-black text-emerald-700">+{formatRs(p.amount)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
