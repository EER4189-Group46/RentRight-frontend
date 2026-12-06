import { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Users,
  Package,
  Calendar,
  MessageSquare,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

/**
 * FR-7.9: Analyze general platform activity records independent of financial data
 */
export default function AdminPlatformTab({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchPlatformAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/platform/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (!result.success) {
        throw new Error(result.message || 'Failed to load platform analytics');
      }
      setData(result.data);
    } catch (err) {
      setError(err.message || 'Failed to load platform analytics.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPlatformAnalytics();
  }, [fetchPlatformAnalytics]);

  const sumCounts = (arr) => (arr || []).reduce((acc, item) => acc + (item.count || 0), 0);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Activity className="w-5 h-5 text-emerald-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">Platform Activity Analytics</h2>
            <p className="text-xs text-slate-500">
              Non-financial operational metrics: user growth, listings, rental requests, and messaging
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchPlatformAnalytics}
          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Total Users</span>
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {sumCounts(data.users.by_role)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {data.users.by_role.map((r) => `${r.count} ${r.role}`).join(' • ')}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Total Listings</span>
                <Package className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {sumCounts(data.listings.by_status)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {data.listings.by_status.map((s) => `${s.count} ${s.status}`).join(' • ')}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Rental Requests</span>
                <Calendar className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {sumCounts(data.rental_requests.by_status)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {data.rental_requests.by_status.map((s) => `${s.count} ${s.status}`).join(' • ')}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Messages Exchanged</span>
                <MessageSquare className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {data.messaging.total_messages}
              </div>
              <div className="text-xs text-slate-500 mt-1">Renter ↔ Provider chat</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* User Growth */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Monthly User Registrations</h3>
              {data.users.monthly_growth.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No user registration data.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {data.users.monthly_growth.map((m) => (
                    <div key={m.month} className="py-2.5 flex items-center justify-between">
                      <span className="font-semibold text-slate-800">{m.month}</span>
                      <div className="text-slate-600">
                        <span className="font-bold text-slate-900">{m.new_users}</span> total (
                        {m.new_renters} renters, {m.new_providers} providers)
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Listings by Category */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Listings by Category</h3>
              <div className="divide-y divide-slate-100 text-xs">
                {data.listings.by_category.map((c) => (
                  <div key={c.category_id} className="py-2.5 flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{c.category_name}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                      {c.item_count} items
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Rental Request Monthly Trends */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Rental Request Activity Trends</h3>
            {data.rental_requests.monthly_trends.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No rental requests yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {data.rental_requests.monthly_trends.map((r) => (
                  <div key={r.month} className="py-2.5 flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{r.month}</span>
                    <div className="text-slate-600">
                      <span className="font-bold text-slate-900">{r.request_count}</span> requests •{' '}
                      <span className="text-emerald-700 font-semibold">
                        {r.approved_count} approved/completed
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
