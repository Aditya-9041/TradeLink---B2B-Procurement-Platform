import React, { useState } from 'react';
import {
  Users,
  Package,
  FileText,
  ShoppingBag,
  ShieldAlert,
  TrendingUp,
  Database,
  ArrowRight,
  CheckCircle2,
  Activity,
  ExternalLink,
  KeyRound
} from 'lucide-react';
import { adminApi, getAdminApiBase } from '../../services/adminApi';

export default function OverviewSection({ overview, stats, onNavigate, showToast }) {
  const [healthStatus, setHealthStatus] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [launchingRole, setLaunchingRole] = useState('');

  const apiBase = getAdminApiBase();

  const handleCheckHealth = async () => {
    setCheckingHealth(true);
    try {
      const [h, r] = await Promise.all([adminApi.getHealth(), adminApi.getReady()]);
      setHealthStatus({ ok: Boolean(r?.ready), driver: h?.driver, database: r?.database || h?.database });
    } catch (err) {
      setHealthStatus({ ok: false, error: err.message });
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleLaunchDemoPortal = async (role) => {
    setLaunchingRole(role);
    try {
      const res = await adminApi.demoLogin(role);
      if (res?.token && res?.user) {
        localStorage.setItem('tradelink-token', res.token);
        localStorage.setItem('tradelink-user', JSON.stringify(res.user));
        localStorage.setItem('tradelink-role', res.user.role);
        showToast?.(`Opened ${role.toUpperCase()} demo portal session in a new tab`, 'success');
        window.open('/', '_blank');
      }
    } catch (err) {
      showToast?.(err.message || `Could not launch ${role} portal`, 'danger');
    } finally {
      setLaunchingRole('');
    }
  };
  const counts = overview?.counts || {};
  const financials = overview?.financials || {};
  const categoryBreakdown = overview?.categoryBreakdown || [];
  const recentLogs = overview?.recentAuditLogs || [];
  const chart = stats?.rfqVolumeChart || [
    { month: 'May', volume: 38 },
    { month: 'Jun', volume: 52 },
    { month: 'Jul', volume: 68 },
    { month: 'Aug', volume: 84 },
    { month: 'Sep', volume: 92 },
    { month: 'Oct', volume: 110 },
  ];

  const maxCatCount = Math.max(1, ...categoryBreakdown.map((c) => c.count));

  return (
    <div>
      {/* TOP KPI GRID */}
      <div className="metric-grid">
        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Registered Accounts</span>
            <div className="metric-card-icon"><Users size={18} /></div>
          </div>
          <div className="metric-card-value">{counts.users ?? 0}</div>
          <div className="metric-card-foot">
            <span className="badge badge-blue">{counts.buyers ?? 0} Buyers</span>
            <span className="badge badge-amber">{counts.sellers ?? 0} Sellers</span>
            <span className="badge badge-purple">{counts.admins ?? 0} Admins</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Catalog Listings</span>
            <div className="metric-card-icon"><Package size={18} /></div>
          </div>
          <div className="metric-card-value">{counts.materials ?? 0}</div>
          <div className="metric-card-foot">
            <span className="badge badge-emerald">{counts.publishedMaterials ?? 0} Published</span>
            <span>{counts.pendingMaterials ?? 0} pending review</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">RFQs & Quotations</span>
            <div className="metric-card-icon"><FileText size={18} /></div>
          </div>
          <div className="metric-card-value">{counts.rfqs ?? 0}</div>
          <div className="metric-card-foot">
            <span className="badge badge-blue">{counts.activeRfqs ?? 0} Active</span>
            <span>{counts.quotations ?? 0} sealed bids</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Escrow Order Volume</span>
            <div className="metric-card-icon"><TrendingUp size={18} /></div>
          </div>
          <div className="metric-card-value">
            ₹{Number(financials.totalOrderVolume || 0).toLocaleString('en-IN')}
          </div>
          <div className="metric-card-foot">
            <span className="badge badge-emerald">{counts.orders ?? 0} Orders</span>
            <span>Est. Fee: ₹{Number(financials.estimatedPlatformFee || 0).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* CHARTS & ENGINE CARD */}
      <div className="admin-grid-2" style={{ marginBottom: '20px' }}>
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 800 }}>RFQ Procurement Velocity</h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Monthly sourcing requests across verified buyers</p>
            </div>
            <span className="badge badge-emerald">+34% Growth</span>
          </div>

          <div style={{ height: '185px', display: 'flex', alignItems: 'flex-end', gap: '16px', padding: '16px 8px 0', borderBottom: '1px solid var(--border-light)' }}>
            {chart.map((bar, idx) => (
              <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>{bar.volume}</span>
                <div
                  style={{
                    width: '100%',
                    height: `${Math.max(16, (bar.volume / 120) * 130)}px`,
                    background: 'linear-gradient(180deg, #1d68ed 0%, #93c5fd 100%)',
                    borderRadius: '6px 6px 0 0',
                  }}
                />
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>{bar.month}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 800 }}>Inventory by Material Sector</h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Live breakdown from PostgreSQL `materials` table</p>
            </div>
            <button className="btn btn-sm btn-outline-primary" onClick={() => onNavigate('catalog')}>
              Manage <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {categoryBreakdown.map((item) => (
              <div key={item.category}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>
                  <span>{item.category}</span>
                  <span style={{ color: 'var(--primary-blue)' }}>{item.count} listings</span>
                </div>
                <div style={{ height: '8px', background: 'var(--bg-subtle)', borderRadius: '99px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.round((item.count / maxCatCount) * 100)}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #1d68ed, #06b6d4)',
                      borderRadius: '99px',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS & AUDIT STREAM */}
      <div className="admin-grid-2">
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} color="var(--accent-amber)" /> Governance Action Center
            </h3>
            <span className="badge badge-amber">{counts.pendingModeration ?? 0} Pending Cases</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
            <button className="btn" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('users')}>
              <span>Manage Users & KYC</span>
              <ArrowRight size={14} />
            </button>
            <button className="btn" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('moderation')}>
              <span>Review Moderation Queue</span>
              <ArrowRight size={14} />
            </button>
            <button className="btn" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('rfqs-orders')}>
              <span>Oversee RFQs & Orders</span>
              <ArrowRight size={14} />
            </button>
            <button className="btn" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('feedbacks')}>
              <span>Seller Feedbacks ({counts.pendingFeedbacks ?? 0} pending)</span>
              <ArrowRight size={14} />
            </button>
            <button className="btn btn-primary" style={{ justifyContent: 'space-between', gridColumn: '1 / -1' }} onClick={() => onNavigate('postgres')}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Database size={14} /> PostgreSQL Console
              </span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ marginTop: '16px', padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-subtle)', fontSize: '12.5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--primary-navy)' }}>
                PostgreSQL Backend Target: {overview?.databaseEngine?.database || 'tradelink_db'}
              </div>
              <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                Host: {overview?.databaseEngine?.host || 'localhost'}:{overview?.databaseEngine?.port || 5432} · Mode: {overview?.databaseEngine?.activeMode || 'postgresql-rest-mirror'}
              </div>
            </div>
            <span className="badge badge-emerald"><CheckCircle2 size={12} /> Ready</span>
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={18} color="var(--primary-blue)" /> Recent Admin Activity
            </h3>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('settings-logs')}>
              View All <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {recentLogs.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No recent audit logs recorded yet.</div>
            ) : (
              recentLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '10px 12px',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '12.5px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                    <span className="badge badge-blue">{log.action}</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, color: 'var(--primary-navy)', marginTop: '4px' }}>
                    {log.target} <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>— {log.details}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* POSTGRESQL ARCHITECTURE, HEALTH ENDPOINTS & DEMO PORTAL ACCESS */}
      <div className="admin-grid-2" style={{ marginTop: '20px' }}>
        <div className="card card-pad" style={{ borderLeft: '4px solid var(--primary-blue)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Database size={18} color="var(--primary-blue)" />
              <h3 style={{ fontSize: '17px', fontWeight: 800 }}>PostgreSQL &amp; Security Architecture</h3>
            </div>
            <button className="btn btn-sm btn-outline-primary" onClick={handleCheckHealth} disabled={checkingHealth}>
              {checkingHealth ? 'Checking...' : 'Test /api/health & /api/ready'}
            </button>
          </div>

          <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '14px' }}>
            Accounts, bcrypt password hashes, catalogs, sealed quotations, Escrow orders, and audit logs persist in PostgreSQL (<code>server/schema.sql</code>).
          </p>

          {healthStatus && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 'var(--radius-sm)',
                background: healthStatus.ok ? 'var(--accent-emerald-light)' : 'var(--accent-rose-light)',
                color: healthStatus.ok ? '#065f46' : 'var(--accent-rose)',
                fontSize: '12px',
                fontWeight: 700,
                marginBottom: '12px',
              }}
            >
              {healthStatus.ok
                ? `✓ Live & Connected · Driver: ${healthStatus.driver} · Database: ${healthStatus.database}`
                : `✗ Health probe error: ${healthStatus.error}`}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
            <div style={{ background: '#f8fafc', border: '1px solid var(--border-light)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Live API Readiness Endpoints:</span>
              <div style={{ fontWeight: 700, marginTop: '4px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <a href={`${apiBase}/health`} target="_blank" rel="noreferrer" style={{ color: 'var(--primary-blue)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  /api/health <ExternalLink size={12} />
                </a>
                <a href={`${apiBase}/ready`} target="_blank" rel="noreferrer" style={{ color: 'var(--primary-blue)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  /api/ready <ExternalLink size={12} />
                </a>
              </div>
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid var(--border-light)', padding: '10px 12px', borderRadius: 'var(--radius-sm)', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Admin Database Console:</span>
              <div style={{ marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => onNavigate('postgres')}
                  style={{ background: 'none', border: 'none', padding: 0, color: 'var(--primary-blue)', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
                >
                  Open PostgreSQL Manager <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ fontSize: '17px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <KeyRound size={17} color="var(--primary-blue)" /> Pre-Configured Demo Accounts
            </h3>
            <span className="badge badge-gray">Admin Only</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
            <div style={{ padding: '10px 12px', background: 'var(--primary-blue-light)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--primary-blue)' }}>Buyer Account (Apex Corp)</div>
                <div><b>Email:</b> buyer@apexcorp.in · <b>Password:</b> password123</div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                disabled={launchingRole === 'buyer'}
                onClick={() => handleLaunchDemoPortal('buyer')}
              >
                {launchingRole === 'buyer' ? 'Opening...' : 'Launch Buyer'} <ExternalLink size={12} />
              </button>
            </div>

            <div style={{ padding: '10px 12px', background: 'var(--accent-amber-light)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 700, color: '#b45309' }}>Seller Account (Atlas Polymers)</div>
                <div><b>Email:</b> seller@atlaspolymers.com · <b>Password:</b> password123</div>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                disabled={launchingRole === 'seller'}
                onClick={() => handleLaunchDemoPortal('seller')}
              >
                {launchingRole === 'seller' ? 'Opening...' : 'Launch Seller'} <ExternalLink size={12} />
              </button>
            </div>

            <div style={{ padding: '10px 12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontWeight: 700, color: 'var(--primary-navy)' }}>Admin Portal (Anvi)</div>
              <div><b>Email:</b> anvi@admin.in · <b>Password:</b> 12345678</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
