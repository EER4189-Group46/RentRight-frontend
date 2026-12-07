import { useState } from 'react';
import {
  Shield,
  Users,
  FileBarChart2,
  CreditCard,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import AdminReportsTab from '../components/admin/AdminReportsTab';
import AdminFinanceTab from '../components/admin/AdminFinanceTab';
import AdminPlatformTab from '../components/admin/AdminPlatformTab';

const TABS = [
  { id: 'users', label: 'Users', icon: Users },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'finance', label: 'Finance & Transactions', icon: CreditCard },
  { id: 'platform', label: 'Platform Analytics', icon: Activity },
];

export default function AdminDashboardPage({ onNavigate }) {
  const { user, token, isAuthenticated, loading } = useAuth();
  const [activeTab, setActiveTab] = useState(
    () => sessionStorage.getItem('rentright_admin_tab') || 'users'
  );

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    sessionStorage.setItem('rentright_admin_tab', tabId);
  };

  if (loading) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-3xl p-8 text-center text-sm text-slate-500 shadow-sm">
        Restoring admin session...
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          <Shield className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Admin Access Required</h2>
        <p className="text-sm text-slate-500">
          Please sign in with an administrator account to access the Admin Panel.
        </p>
        <button
          onClick={() => onNavigate && onNavigate('login')}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Control Panel</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Manage users, revenue reports, financial records, and platform analytics
            </p>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'users' && <AdminUsersTab token={token} />}
      {activeTab === 'reports' && <AdminReportsTab token={token} />}
      {activeTab === 'finance' && <AdminFinanceTab token={token} />}
      {activeTab === 'platform' && <AdminPlatformTab token={token} />}
    </div>
  );
}
