import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import AdminUserManagementTab from '../components/admin/AdminUserManagementTab';
import AdminNicVerificationTab from '../components/admin/AdminNicVerificationTab';
import AdminReportsTab from '../components/admin/AdminReportsTab';
import AdminFinanceTab from '../components/admin/AdminFinanceTab';
import AdminActivityTab from '../components/admin/AdminActivityTab';
import {
  ShieldCheck,
  Users,
  BarChart3,
  CreditCard,
  Activity,
  Lock,
  UserCheck,
} from 'lucide-react';

export default function AdminDashboardPage({ onNavigate }) {
  const { user, token, isAuthenticated } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState('users'); // 'users' | 'nic' | 'reports' | 'finance' | 'activity'
  const [pendingNicCount, setPendingNicCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin' || !token) return;
    fetch('/api/admin/nic-verifications?nicStatus=pending', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setPendingNicCount(data.data.length);
        }
      })
      .catch(() => {});
  }, [isAuthenticated, user?.role, token, activeSubTab]);

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Administrator Access Required</h2>
        <p className="text-sm text-slate-500">
          Please sign in with an Administrator account to manage users, view platform reports, and analyze financial records.
        </p>
        <button
          onClick={() => onNavigate && onNavigate('login')}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition"
        >
          Sign In as Admin
        </button>
      </div>
    );
  }

  const tabs = [
    {
      id: 'users',
      label: 'Manage Users',
      subtitle: 'FR-7.1 · FR-7.2 · FR-7.3',
      icon: Users,
    },
    {
      id: 'nic',
      label: 'NIC Verification',
      subtitle: 'Renter Security KYC',
      icon: UserCheck,
      badge: pendingNicCount,
    },
    {
      id: 'reports',
      label: 'Platform Reports',
      subtitle: 'FR-7.4 · FR-7.5',
      icon: BarChart3,
    },
    {
      id: 'finance',
      label: 'Financial Records',
      subtitle: 'FR-7.6 · FR-7.7 · FR-7.8',
      icon: CreditCard,
    },
    {
      id: 'activity',
      label: 'Platform Activity',
      subtitle: 'FR-7.9',
      icon: Activity,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>RentRight Control Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Platform Administration Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Manage platform user accounts with elevated verification, generate revenue reports, inspect financial transaction ledgers, and monitor marketplace activity.
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 text-xs space-y-1 shrink-0">
          <div className="text-slate-300">Active Administrator</div>
          <div className="font-bold text-white text-sm">{user.name}</div>
          <div className="text-emerald-300 font-mono text-[11px]">{user.email}</div>
        </div>
      </div>

      {/* Admin Sub-Navigation Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`p-4 rounded-2xl border text-left transition flex items-start gap-3 ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30'
              }`}
            >
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-emerald-700'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold flex items-center justify-between gap-1.5">
                  <span className="truncate">{tab.label}</span>
                  {tab.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <div
                  className={`text-[10px] font-semibold mt-0.5 ${
                    active ? 'text-emerald-100' : 'text-slate-400'
                  }`}
                >
                  {tab.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div>
        {activeSubTab === 'users' && <AdminUserManagementTab />}
        {activeSubTab === 'nic' && (
          <AdminNicVerificationTab onPendingCountChange={setPendingNicCount} />
        )}
        {activeSubTab === 'reports' && <AdminReportsTab />}
        {activeSubTab === 'finance' && <AdminFinanceTab />}
        {activeSubTab === 'activity' && <AdminActivityTab />}
      </div>
    </div>
  );
}
