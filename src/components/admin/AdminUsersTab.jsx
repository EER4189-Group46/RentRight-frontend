import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  Ban,
  CheckCircle2,
  PauseCircle,
  RefreshCw,
  AlertCircle,
  X,
} from 'lucide-react';
import AdminVerifyModal from './AdminVerifyModal';

const STATUS_BADGES = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  suspended: 'bg-amber-50 text-amber-700 border-amber-200',
  banned: 'bg-red-50 text-red-700 border-red-200',
};

const ROLE_BADGES = {
  renter: 'bg-blue-50 text-blue-700 border-blue-200',
  provider: 'bg-purple-50 text-purple-700 border-purple-200',
  admin: 'bg-slate-100 text-slate-800 border-slate-300',
};

/**
 * FR-7.1, FR-7.2, FR-7.3: User Management Tab
 */
export default function AdminUsersTab({ token }) {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Elevated admin verification state (FR-7.2)
  const [adminVerifyToken, setAdminVerifyToken] = useState('');
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  // Suspend / Ban modal state (FR-7.3)
  const [actionModal, setActionModal] = useState(null); // { user, targetStatus }
  const [actionReason, setActionReason] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter) params.set('status', statusFilter);

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message || 'Failed to load users');
      }
      setUsers(data.data.users || []);
      setTotal(data.data.total || 0);
      setTotalPages(data.data.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Failed to fetch users.');
    } finally {
      setLoading(false);
    }
  }, [token, page, search, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const executeStatusChange = async (userId, targetStatus, reason, verifyTok) => {
    setActionSubmitting(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'X-Admin-Verify-Token': verifyTok,
        },
        body: JSON.stringify({ status: targetStatus, reason }),
      });
      const data = await res.json();

      if (res.status === 403 && data.code === 'ADMIN_VERIFICATION_REQUIRED') {
        setAdminVerifyToken('');
        setPendingAction({ userId, targetStatus, reason });
        setShowVerifyModal(true);
        return;
      }

      if (!data.success) {
        throw new Error(data.message || 'Failed to update user status');
      }

      setActionModal(null);
      setActionReason('');
      setToast(`User status updated to "${targetStatus}".`);
      setTimeout(() => setToast(''), 3500);
      fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to update user status.');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleRequestAction = (user, targetStatus) => {
    if (targetStatus === 'active') {
      if (!adminVerifyToken) {
        setPendingAction({ userId: user.id, targetStatus: 'active', reason: null });
        setShowVerifyModal(true);
        return;
      }
      executeStatusChange(user.id, 'active', null, adminVerifyToken);
      return;
    }

    setActionReason('');
    setActionModal({ user, targetStatus });
  };

  const handleConfirmSuspendOrBan = (e) => {
    e.preventDefault();
    if (!actionModal) return;
    if (!actionReason.trim()) {
      setError('Please provide a policy violation reason.');
      return;
    }

    if (!adminVerifyToken) {
      setPendingAction({
        userId: actionModal.user.id,
        targetStatus: actionModal.targetStatus,
        reason: actionReason.trim(),
      });
      setActionModal(null);
      setShowVerifyModal(true);
      return;
    }

    executeStatusChange(
      actionModal.user.id,
      actionModal.targetStatus,
      actionReason.trim(),
      adminVerifyToken
    );
  };

  const handleVerified = (newVerifyToken) => {
    setAdminVerifyToken(newVerifyToken);
    if (pendingAction) {
      const { userId, targetStatus, reason } = pendingAction;
      setPendingAction(null);
      executeStatusChange(userId, targetStatus, reason, newVerifyToken);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Verification Badge + Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">User Account Management</h2>
            <p className="text-xs text-slate-500">
              View, suspend, ban, or reactivate Renter and Item Provider accounts ({total} total)
            </p>
          </div>

          <div className="flex items-center gap-2">
            {adminVerifyToken ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-4 h-4" />
                Credentials Verified
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setShowVerifyModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition"
              >
                <ShieldAlert className="w-4 h-4" />
                Verify Admin Credentials
              </button>
            )}
            <button
              type="button"
              onClick={fetchUsers}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
              title="Refresh users"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, business..."
              className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Roles</option>
            <option value="renter">Renter</option>
            <option value="provider">Item Provider</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="banned">Banned</option>
          </select>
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

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Activity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading user accounts...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No user accounts match your filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                      {u.business_name && (
                        <div className="text-[11px] text-slate-400">{u.business_name}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block text-[11px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                          ROLE_BADGES[u.role] || ROLE_BADGES.renter
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <div>{u.items_count || 0} listings</div>
                      <div className="text-slate-400">{u.requests_count || 0} requests</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block text-[11px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                          STATUS_BADGES[u.status] || STATUS_BADGES.active
                        }`}
                      >
                        {u.status}
                      </span>
                      {u.status_reason && (
                        <p className="text-[11px] text-slate-500 mt-1 max-w-[200px] truncate" title={u.status_reason}>
                          {u.status_reason}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {u.role === 'admin' ? (
                        <span className="text-xs text-slate-400 italic">Protected</span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          {u.status !== 'active' && (
                            <button
                              type="button"
                              onClick={() => handleRequestAction(u, 'active')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Reactivate
                            </button>
                          )}
                          {u.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => handleRequestAction(u, 'suspended')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition"
                            >
                              <PauseCircle className="w-3.5 h-3.5" />
                              Suspend
                            </button>
                          )}
                          {u.status !== 'banned' && (
                            <button
                              type="button"
                              onClick={() => handleRequestAction(u, 'banned')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Ban
                            </button>
                          )}
                        </div>
                      )}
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
                className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Suspend / Ban Reason Modal (FR-7.3) */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {actionModal.targetStatus === 'banned'
                  ? 'Permanently Ban Account'
                  : 'Suspend User Account'}
              </h3>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              You are about to{' '}
              <strong className="text-slate-900">
                {actionModal.targetStatus === 'banned' ? 'permanently ban' : 'suspend'}
              </strong>{' '}
              <span className="font-semibold">{actionModal.user.name}</span> ({actionModal.user.email}).
            </p>

            <form onSubmit={handleConfirmSuspendOrBan} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                  Policy Violation Reason
                </label>
                <textarea
                  required
                  rows={3}
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="Describe the policy violation..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionSubmitting}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-sm transition disabled:opacity-50 ${
                    actionModal.targetStatus === 'banned'
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  {actionSubmitting
                    ? 'Updating...'
                    : actionModal.targetStatus === 'banned'
                    ? 'Confirm Ban'
                    : 'Confirm Suspend'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminVerifyModal
        isOpen={showVerifyModal}
        onClose={() => {
          setShowVerifyModal(false);
          setPendingAction(null);
        }}
        token={token}
        onVerified={handleVerified}
      />
    </div>
  );
}
