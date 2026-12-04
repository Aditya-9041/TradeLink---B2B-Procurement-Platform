import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Mail,
  LogIn,
  Database,
  AlertCircle,
  ArrowLeft,
  Server,
  Zap
} from 'lucide-react';
import { adminApi, getAdminApiBase, setAdminApiBase } from '../services/adminApi';

export default function AdminLogin({ onSuccess }) {
  const [email, setEmail] = useState('anvi@admin.in');
  const [password, setPassword] = useState('');
  const [apiBaseInput, setApiBaseInput] = useState(getAdminApiBase());
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const performLogin = async (creds) => {
    setError('');
    setLoading(true);
    try {
      setAdminApiBase(apiBaseInput);
      const res = await adminApi.login(creds);
      if (!res?.user || res.user.role !== 'admin') {
        throw new Error('Access denied: This standalone portal requires an Administrator account.');
      }
      onSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin({ email, password });
  };

  const handleAnviQuickLogin = () => {
    setEmail('anvi@admin.in');
    setPassword('12345678');
    performLogin({ email: 'anvi@admin.in', password: '12345678' });
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="brand-badge">TL</div>
            <div>
              <div style={{ fontFamily: 'Space Grotesk, var(--font-family)', fontSize: '20px', fontWeight: 700, color: 'var(--primary-navy)' }}>
                TradeLink Admin
              </div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--primary-blue)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                Dedicated Governance Portal
              </div>
            </div>
          </div>
          <span className="badge badge-blue">
            <Database size={12} /> PostgreSQL API
          </span>
        </div>

        <h1 style={{ fontFamily: 'Space Grotesk, var(--font-family)', fontSize: '24px', fontWeight: 700, color: 'var(--primary-navy)', marginBottom: '6px' }}>
          Administrator Sign In
        </h1>
        <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '20px' }}>
          Restricted control plane for managing users, marketplace catalog, RFQs, orders, and PostgreSQL tables.
        </p>

        {error && (
          <div
            style={{
              background: 'var(--accent-rose-light)',
              color: 'var(--accent-rose)',
              padding: '11px 14px',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              fontWeight: 600,
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Admin Email</label>
            <div style={{ position: 'relative' }}>
              <input
                type="email"
                className="form-control"
                placeholder="anvi@admin.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px' }}
            disabled={loading}
          >
            <LogIn size={16} /> {loading ? 'Authenticating...' : 'Enter Admin Portal'}
          </button>
        </form>

        <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Zap size={13} color="var(--accent-amber)" /> Primary Admin Account (Anvi)
          </div>
          <div
            style={{
              background: 'var(--bg-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
              fontSize: '12.5px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: 'var(--primary-navy)' }}>Anvi · Super Admin</div>
              <div style={{ color: 'var(--text-secondary)' }}>
                <code>anvi@admin.in</code> / <code>12345678</code>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              disabled={loading}
              onClick={handleAnviQuickLogin}
            >
              <ShieldCheck size={14} /> Quick Sign In
            </button>
          </div>
        </div>

        <div style={{ marginTop: '14px' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ paddingLeft: 0, fontSize: '12px' }}
            onClick={() => setShowApiConfig(!showApiConfig)}
          >
            <Server size={13} /> {showApiConfig ? 'Hide Backend Endpoint Setting' : 'Configure Teammate PostgreSQL Backend URL'}
          </button>

          {showApiConfig && (
            <div style={{ marginTop: '8px', background: '#f8fafc', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
              <label className="form-label" style={{ fontSize: '12px' }}>REST API Base URL</label>
              <input
                type="text"
                className="form-control"
                style={{ padding: '8px 10px', fontSize: '12.5px' }}
                value={apiBaseInput}
                onChange={(e) => setApiBaseInput(e.target.value)}
                placeholder="/api or http://localhost:5000/api"
              />
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '5px' }}>
                Defaults to <code>/api</code>. Point this to your teammate's PostgreSQL Express server when running remotely.
              </div>
            </div>
          )}
        </div>

        <div style={{ marginTop: '18px', textAlign: 'center' }}>
          <a
            href="/"
            style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ArrowLeft size={14} /> Back to TradeLink Storefront
          </a>
        </div>
      </div>
    </div>
  );
}
