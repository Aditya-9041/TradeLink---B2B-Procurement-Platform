import React, { useState, useEffect } from 'react';
import { Settings, Activity, RotateCcw, Save } from 'lucide-react';
import { adminApi } from '../../services/adminApi';

export default function SettingsLogsSection({ settings, auditLogs, onRefresh, showToast }) {
  const [form, setForm] = useState(settings || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings({
        ...form,
        platformFeePercent: Number(form.platformFeePercent || 1.5),
        gstRatePercent: Number(form.gstRatePercent || 18),
      });
      showToast('Platform settings saved to database!', 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset the TradeLink database back to initial demonstration baseline?')) return;
    try {
      await adminApi.resetDatabase();
      showToast('Database restored to clean baseline (Anvi super admin preserved)!', 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  return (
    <div className="admin-grid-2">
      <div className="card card-pad">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings size={18} color="var(--primary-blue)" /> Platform Governance Settings
          </h2>
          <button className="btn btn-sm btn-danger" onClick={handleReset}>
            <RotateCcw size={13} /> Reset Demo DB
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">Platform Display Name</label>
            <input
              className="form-control"
              value={form.platformName || ''}
              onChange={(e) => setForm({ ...form, platformName: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Platform Fee (%)</label>
              <input
                type="number"
                step="0.1"
                className="form-control"
                value={form.platformFeePercent ?? 1.5}
                onChange={(e) => setForm({ ...form, platformFeePercent: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">GST Rate (%)</label>
              <input
                type="number"
                className="form-control"
                value={form.gstRatePercent ?? 18}
                onChange={(e) => setForm({ ...form, gstRatePercent: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Support Email</label>
            <input
              type="email"
              className="form-control"
              value={form.supportEmail || ''}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(form.escrowEnabled)}
                onChange={(e) => setForm({ ...form, escrowEnabled: e.target.checked })}
              />
              Enable Escrow Payment Protection on Orders
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(form.requireKycForRfqs)}
                onChange={(e) => setForm({ ...form, requireKycForRfqs: e.target.checked })}
              />
              Require KYC Verification for Sealed-Bid RFQs
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(form.autoApproveVerifiedSellers)}
                onChange={(e) => setForm({ ...form, autoApproveVerifiedSellers: e.target.checked })}
              />
              Auto-Publish Listings from Verified Suppliers
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', fontWeight: 600, color: 'var(--accent-rose)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(form.maintenanceMode)}
                onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
              />
              Maintenance Mode (Restrict Buyer/Seller Checkout)
            </label>
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </form>
      </div>

      <div className="card card-pad">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={18} color="var(--accent-emerald)" /> Immutable Admin Audit Log
          </h2>
          <span className="badge badge-blue">{(auditLogs || []).length} Events</span>
        </div>

        <div className="table-container" style={{ maxHeight: '520px', overflowY: 'auto' }}>
          <table className="tl-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor</th>
                <th>Target & Details</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {(auditLogs || []).map((log) => (
                <tr key={log.id}>
                  <td><span className="badge badge-blue">{log.action}</span></td>
                  <td style={{ fontSize: '12px', fontWeight: 600 }}>{log.actor}</td>
                  <td style={{ fontSize: '12px' }}>
                    <b>{log.target}</b>
                    <div style={{ color: 'var(--text-muted)' }}>{log.details}</div>
                  </td>
                  <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
