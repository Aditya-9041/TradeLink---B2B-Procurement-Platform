import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  ShieldAlert,
  Database,
  Settings,
  LogOut,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Info,
  Star
} from 'lucide-react';
import {
  adminApi,
  getAdminApiBase,
  getSavedAdminSession,
  saveAdminSession
} from '../services/adminApi';
import AdminLogin from './AdminLogin';
import OverviewSection from './sections/OverviewSection';
import UsersSection from './sections/UsersSection';
import CatalogSection from './sections/CatalogSection';
import RfqsOrdersSection from './sections/RfqsOrdersSection';
import ModerationAuditSection from './sections/ModerationAuditSection';
import FeedbackSection from './sections/FeedbackSection';
import PostgresSection from './sections/PostgresSection';
import SettingsLogsSection from './sections/SettingsLogsSection';

const NAV_GROUPS = [
  {
    label: 'Command Center',
    items: [
      { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
      { id: 'users', label: 'Users & KYC', icon: Users, countKey: 'users' },
      { id: 'catalog', label: 'Materials Catalog', icon: Package, countKey: 'materials' },
    ],
  },
  {
    label: 'Procurement & Trust',
    items: [
      { id: 'rfqs-orders', label: 'RFQs & Orders', icon: FileText, countKey: 'orders' },
      { id: 'moderation', label: 'Moderation & Messages', icon: ShieldAlert, countKey: 'pendingModeration' },
      { id: 'feedbacks', label: 'Seller Feedbacks', icon: Star, countKey: 'feedbacks' },
    ],
  },
  {
    label: 'Database & System',
    items: [
      { id: 'postgres', label: 'PostgreSQL Manager', icon: Database },
      { id: 'settings-logs', label: 'Settings & Audit Logs', icon: Settings },
    ],
  },
];

const SECTION_TITLES = {
  overview: 'Executive Overview',
  users: 'User Directory & KYC Governance',
  catalog: 'Marketplace Materials Catalog',
  'rfqs-orders': 'RFQs, Sealed Bids & Purchase Orders',
  moderation: 'Moderation Queue & B2B Messages',
  feedbacks: 'Seller Feedback & Rating Reviews',
  postgres: 'PostgreSQL Database Console',
  'settings-logs': 'Platform Settings & Audit Logs',
};

export default function AdminApp() {
  const [adminUser, setAdminUser] = useState(() => getSavedAdminSession());
  const [activeSection, setActiveSection] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const [overview, setOverview] = useState(null);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [moderation, setModeration] = useState([]);
  const [messages, setMessages] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [settings, setSettings] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);

  const showToast = (message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => setToast(null), 3400);
  };

  useEffect(() => {
    if (adminUser) {
      loadAllData();
    }
  }, [adminUser]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [
        ovData,
        stData,
        uData,
        mData,
        rData,
        qData,
        oData,
        modData,
        msgData,
        fbData,
        setData,
        logData,
      ] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getStats(),
        adminApi.getUsers(),
        adminApi.getMaterials(),
        adminApi.getRfqs(),
        adminApi.getQuotations(),
        adminApi.getOrders(),
        adminApi.getModeration(),
        adminApi.getMessages(),
        adminApi.getFeedbacks(),
        adminApi.getSettings(),
        adminApi.getAuditLogs(),
      ]);
      setOverview(ovData);
      setStats(stData);
      setUsers(uData || []);
      setMaterials(mData || []);
      setRfqs(rData || []);
      setQuotations(qData || []);
      setOrders(oData || []);
      setModeration(modData || []);
      setMessages(msgData || []);
      setFeedbacks(fbData || []);
      setSettings(setData || null);
      setAuditLogs(logData || []);
    } catch (err) {
      showToast('Backend connection error: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = (user) => {
    saveAdminSession(user);
    setAdminUser(user);
    showToast(`Signed in to Admin Portal as ${user.name}`, 'success');
  };

  const handleLogout = () => {
    saveAdminSession(null);
    setAdminUser(null);
  };

  if (!adminUser) {
    return <AdminLogin onSuccess={handleLoginSuccess} />;
  }

  const counts = overview?.counts || {};

  return (
    <div className="admin-shell">
      {/* LEFT SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="admin-brand-box">
          <div className="brand-badge">TL</div>
          <div>
            <div className="admin-brand-title">TradeLink Admin</div>
            <span className="admin-brand-tag">PostgreSQL Control Plane</span>
          </div>
        </div>

        <nav className="admin-nav-scroll" aria-label="Admin Navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="admin-nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const count = item.countKey ? counts[item.countKey] : null;
                return (
                  <button
                    key={item.id}
                    className={`admin-nav-btn ${activeSection === item.id ? 'active' : ''}`}
                    onClick={() => setActiveSection(item.id)}
                  >
                    <span className="admin-nav-btn-left">
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </span>
                    {count !== null && count !== undefined && (
                      <span className="admin-nav-count">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <div className="user-avatar-badge avatar-admin">
              {adminUser.name ? adminUser.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {adminUser.name}
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {adminUser.email}
              </div>
            </div>
          </div>
          <button
            className="btn btn-sm btn-danger"
            style={{ width: '100%' }}
            onClick={handleLogout}
          >
            <LogOut size={13} /> Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              TradeLink Operations · /admin
            </div>
            <div className="admin-topbar-title">{SECTION_TITLES[activeSection]}</div>
          </div>

          <div className="admin-topbar-actions">
            <span className="badge badge-blue" title="Configured REST API Base">
              <Database size={12} /> API: {getAdminApiBase()}
            </span>

            <button className="btn btn-sm" onClick={loadAllData} disabled={loading}>
              <RefreshCw size={13} className={loading ? 'spin' : ''} /> {loading ? 'Syncing...' : 'Sync Data'}
            </button>

            <a href="/" className="btn btn-sm btn-outline-primary">
              Storefront <ExternalLink size={13} />
            </a>
          </div>
        </header>

        <main className="admin-content">
          {activeSection === 'overview' && (
            <OverviewSection overview={overview} stats={stats} onNavigate={setActiveSection} showToast={showToast} />
          )}
          {activeSection === 'users' && (
            <UsersSection users={users} onRefresh={loadAllData} showToast={showToast} />
          )}
          {activeSection === 'catalog' && (
            <CatalogSection materials={materials} onRefresh={loadAllData} showToast={showToast} />
          )}
          {activeSection === 'rfqs-orders' && (
            <RfqsOrdersSection
              rfqs={rfqs}
              quotations={quotations}
              orders={orders}
              onRefresh={loadAllData}
              showToast={showToast}
            />
          )}
          {activeSection === 'moderation' && (
            <ModerationAuditSection
              moderation={moderation}
              messages={messages}
              onRefresh={loadAllData}
              showToast={showToast}
            />
          )}
          {activeSection === 'feedbacks' && (
            <FeedbackSection
              feedbacks={feedbacks}
              onRefresh={loadAllData}
              showToast={showToast}
            />
          )}
          {activeSection === 'postgres' && (
            <PostgresSection showToast={showToast} onRefresh={loadAllData} />
          )}
          {activeSection === 'settings-logs' && (
            <SettingsLogsSection
              settings={settings}
              auditLogs={auditLogs}
              onRefresh={loadAllData}
              showToast={showToast}
            />
          )}
        </main>
      </div>

      {toast && (
        <div className="toast-container">
          <div
            className={`toast-msg ${
              toast.type === 'success'
                ? 'toast-success'
                : toast.type === 'danger'
                ? 'toast-danger'
                : 'toast-info'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 size={18} color="var(--accent-emerald)" />
            ) : toast.type === 'danger' ? (
              <AlertCircle size={18} color="var(--accent-rose)" />
            ) : (
              <Info size={18} color="var(--primary-blue)" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
