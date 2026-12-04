import React, { useState } from 'react';
import { ShieldAlert, PlusCircle, MessageSquare, Trash2, X } from 'lucide-react';
import { adminApi } from '../../services/adminApi';

export default function ModerationAuditSection({ moderation, messages, onRefresh, showToast }) {
  const [busyId, setBusyId] = useState(null);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [ticket, setTicket] = useState({ type: 'Report', entity: '', seller: '', reason: '' });

  const handleModerationAction = async (id, status) => {
    setBusyId(id);
    try {
      await adminApi.updateModeration(id, status);
      showToast(`Case ${id} marked ${status}`, 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createModeration(ticket);
      showToast('Created compliance ticket', 'success');
      setTicket({ type: 'Report', entity: '', seller: '', reason: '' });
      setShowNewTicket(false);
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleDeleteMsg = async (id) => {
    if (!window.confirm(`Remove message ${id} from communication thread?`)) return;
    setBusyId(id);
    try {
      await adminApi.deleteMessage(id);
      showToast(`Removed message ${id}`, 'info');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="card card-pad">
        <div className="admin-toolbar">
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldAlert size={18} color="var(--accent-amber)" /> Compliance, KYC & Dispute Queue
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Approve new listings, audit GSTIN/MSME verification tickets, and resolve order disputes.
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowNewTicket(true)}>
            <PlusCircle size={14} /> Open Audit Case
          </button>
        </div>

        <div className="table-container">
          <table className="tl-table">
            <thead>
              <tr>
                <th>ID & Type</th>
                <th>Entity / Subject</th>
                <th>Applicant / Seller</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {(moderation || []).map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="badge badge-blue">{item.type}</span>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>{item.id}</div>
                  </td>
                  <td><b>{item.entity}</b></td>
                  <td>{item.seller}</td>
                  <td style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{item.reason}</td>
                  <td>
                    <span
                      className={`badge ${
                        item.status === 'Approved'
                          ? 'badge-emerald'
                          : item.status === 'Rejected'
                          ? 'badge-rose'
                          : 'badge-amber'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        className="btn btn-sm btn-emerald"
                        disabled={busyId === item.id || item.status === 'Approved'}
                        onClick={() => handleModerationAction(item.id, 'Approved')}
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        disabled={busyId === item.id || item.status === 'Rejected'}
                        onClick={() => handleModerationAction(item.id, 'Rejected')}
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card card-pad">
        <div className="admin-toolbar">
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={18} color="var(--primary-blue)" /> B2B Messaging Audit Log
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Monitor buyer–supplier communications linked to RFQs and active orders.
            </p>
          </div>
          <span className="badge badge-blue">{(messages || []).length} Messages</span>
        </div>

        <div className="table-container">
          <table className="tl-table">
            <thead>
              <tr>
                <th>Thread</th>
                <th>Sender ➔ Recipient</th>
                <th>Message Content</th>
                <th>Time</th>
                <th>Moderate</th>
              </tr>
            </thead>
            <tbody>
              {(messages || []).map((m) => (
                <tr key={m.id}>
                  <td><code style={{ fontSize: '11.5px' }}>{m.threadId}</code></td>
                  <td style={{ fontSize: '12.5px' }}>
                    <b>{m.sender}</b> <span style={{ color: 'var(--text-muted)' }}>({m.senderRole})</span>
                    <div style={{ color: 'var(--text-muted)' }}>to {m.recipient}</div>
                  </td>
                  <td style={{ maxWidth: '420px', fontSize: '12.5px' }}>{m.text}</td>
                  <td style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    {new Date(m.timestamp).toLocaleDateString()}
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-danger"
                      disabled={busyId === m.id}
                      onClick={() => handleDeleteMsg(m.id)}
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showNewTicket && (
        <div className="modal-backdrop" onClick={() => setShowNewTicket(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Open Moderation / Audit Case</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowNewTicket(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateTicket}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Case Type</label>
                    <select className="form-control" value={ticket.type} onChange={(e) => setTicket({ ...ticket, type: e.target.value })}>
                      <option value="Report">Report</option>
                      <option value="Business">Business KYC</option>
                      <option value="Listing">Listing Compliance</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Seller / Account</label>
                    <input className="form-control" required value={ticket.seller} onChange={(e) => setTicket({ ...ticket, seller: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Subject / Entity *</label>
                  <input className="form-control" required value={ticket.entity} onChange={(e) => setTicket({ ...ticket, entity: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Audit Reason</label>
                  <textarea className="form-control" rows={3} value={ticket.reason} onChange={(e) => setTicket({ ...ticket, reason: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowNewTicket(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Case</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
