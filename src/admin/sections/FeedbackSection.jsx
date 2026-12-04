import React, { useState } from 'react';
import {
  Star,
  Search,
  CheckCircle2,
  Flag,
  Trash2,
  MessageSquare,
  X
} from 'lucide-react';
import { adminApi } from '../../services/adminApi';

export default function FeedbackSection({ feedbacks, onRefresh, showToast }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [editingFeedback, setEditingFeedback] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: 'Approved', adminNote: '' });

  const list = feedbacks || [];
  const pendingCount = list.filter((f) => f.status === 'Pending Review').length;
  const approvedCount = list.filter((f) => f.status === 'Approved').length;
  const flaggedCount = list.filter((f) => f.status === 'Flagged').length;
  const avgRating =
    list.length > 0
      ? (list.reduce((sum, f) => sum + Number(f.rating || 0), 0) / list.length).toFixed(2)
      : '0.00';

  const filtered = list.filter((f) => {
    if (statusFilter !== 'all' && f.status !== statusFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        f.sellerName?.toLowerCase().includes(q) ||
        f.buyerName?.toLowerCase().includes(q) ||
        f.orderNumber?.toLowerCase().includes(q) ||
        f.materialTitle?.toLowerCase().includes(q) ||
        f.title?.toLowerCase().includes(q) ||
        f.comment?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleQuickStatus = async (fb, nextStatus) => {
    setBusyId(fb.id);
    try {
      await adminApi.reviewFeedback(fb.id, { status: nextStatus });
      showToast(`Feedback ${fb.id} marked ${nextStatus}`, 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const openReviewModal = (fb) => {
    setEditingFeedback(fb);
    setReviewForm({
      status: fb.status || 'Approved',
      adminNote: fb.adminNote || '',
    });
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!editingFeedback) return;
    setBusyId(editingFeedback.id);
    try {
      await adminApi.reviewFeedback(editingFeedback.id, {
        status: reviewForm.status,
        adminNote: reviewForm.adminNote.trim(),
      });
      showToast(`Saved admin review for ${editingFeedback.orderNumber}`, 'success');
      setEditingFeedback(null);
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (fb) => {
    if (!window.confirm(`Permanently delete feedback ${fb.id} for ${fb.sellerName}?`)) return;
    setBusyId(fb.id);
    try {
      await adminApi.deleteFeedback(fb.id);
      showToast(`Removed feedback ${fb.id}`, 'info');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="metric-grid">
        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Total Buyer Feedbacks</span>
            <div className="metric-card-icon"><MessageSquare size={18} /></div>
          </div>
          <div className="metric-card-value">{list.length}</div>
          <div className="metric-card-foot">
            <span className="badge badge-blue">Avg ★ {avgRating} / 5</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Pending Admin Review</span>
            <div className="metric-card-icon"><Star size={18} /></div>
          </div>
          <div className="metric-card-value">{pendingCount}</div>
          <div className="metric-card-foot">
            <span className="badge badge-amber">Awaiting Verification</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Approved Reviews</span>
            <div className="metric-card-icon"><CheckCircle2 size={18} /></div>
          </div>
          <div className="metric-card-value">{approvedCount}</div>
          <div className="metric-card-foot">
            <span className="badge badge-emerald">Visible on Buyer Hub</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Flagged / Hidden</span>
            <div className="metric-card-icon"><Flag size={18} /></div>
          </div>
          <div className="metric-card-value">{flaggedCount}</div>
          <div className="metric-card-foot">
            <span className="badge badge-rose">Hidden from Marketplace</span>
          </div>
        </div>
      </div>

      <div className="card card-pad">
        <div className="admin-toolbar">
          <div>
            <h2 style={{ fontSize: '19px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Star size={18} fill="#f59e0b" color="#f59e0b" /> Buyer-Submitted Seller Feedbacks
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Verify authentic purchase reviews, add compliance notes, or flag inappropriate seller feedback.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="admin-search-box">
              <Search size={15} color="var(--text-muted)" />
              <input
                type="text"
                placeholder="Search seller, buyer, order..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <select
              className="form-control"
              style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="Flagged">Flagged</option>
            </select>
          </div>
        </div>

        <div className="table-container">
          <table className="tl-table">
            <thead>
              <tr>
                <th>Order &amp; Material</th>
                <th>Buyer → Seller</th>
                <th>Rating</th>
                <th>Feedback &amp; Admin Note</th>
                <th>Status</th>
                <th>Review Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No feedback records match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((fb) => (
                  <tr key={fb.id}>
                    <td>
                      <b style={{ color: 'var(--primary-blue)' }}>{fb.orderNumber}</b>
                      <div style={{ fontSize: '12px', fontWeight: 600 }}>{fb.materialTitle}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {new Date(fb.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td style={{ fontSize: '12.5px' }}>
                      <div><b>Buyer:</b> {fb.buyerName}</div>
                      <div><b>Seller:</b> {fb.sellerName}</div>
                    </td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 800, color: '#b45309' }}>
                        <Star size={14} fill="#f59e0b" color="#f59e0b" /> {fb.rating}/5
                      </div>
                      {fb.tags?.length > 0 && (
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px', maxWidth: '150px' }}>
                          {fb.tags.map((tag) => (
                            <span key={tag} className="badge badge-blue" style={{ fontSize: '10px' }}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td style={{ maxWidth: '340px', fontSize: '12.5px' }}>
                      {fb.title && <div style={{ fontWeight: 700, marginBottom: '2px' }}>{fb.title}</div>}
                      <div style={{ color: 'var(--text-secondary)', lineHeight: 1.45 }}>{fb.comment}</div>
                      {fb.adminNote && (
                        <div style={{ marginTop: '6px', padding: '5px 8px', background: '#f8fafc', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: 'var(--text-muted)', border: '1px solid var(--border-light)' }}>
                          <b>Admin Note:</b> {fb.adminNote}
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          fb.status === 'Approved'
                            ? 'badge-emerald'
                            : fb.status === 'Flagged'
                            ? 'badge-rose'
                            : 'badge-amber'
                        }`}
                      >
                        {fb.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          className="btn btn-sm btn-emerald"
                          disabled={busyId === fb.id || fb.status === 'Approved'}
                          onClick={() => handleQuickStatus(fb, 'Approved')}
                        >
                          Approve
                        </button>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          disabled={busyId === fb.id}
                          onClick={() => openReviewModal(fb)}
                        >
                          Review
                        </button>
                        <button
                          className="btn btn-sm"
                          style={{ color: 'var(--accent-rose)' }}
                          disabled={busyId === fb.id || fb.status === 'Flagged'}
                          onClick={() => handleQuickStatus(fb, 'Flagged')}
                        >
                          Flag
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={busyId === fb.id}
                          onClick={() => handleDelete(fb)}
                          title="Delete feedback"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingFeedback && (
        <div className="modal-backdrop" onClick={() => setEditingFeedback(null)}>
          <div className="modal-dialog" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Review Feedback — {editingFeedback.orderNumber}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingFeedback(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveReview}>
              <div className="modal-body">
                <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 'var(--radius-sm)', fontSize: '12.5px', marginBottom: '14px', border: '1px solid var(--border-light)' }}>
                  <div><b>Seller:</b> {editingFeedback.sellerName} · <b>Rating:</b> ★ {editingFeedback.rating}/5</div>
                  <div style={{ marginTop: '4px', color: 'var(--text-secondary)' }}>{editingFeedback.comment}</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Moderation Decision</label>
                  <select
                    className="form-control"
                    value={reviewForm.status}
                    onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value })}
                  >
                    <option value="Pending Review">Pending Review</option>
                    <option value="Approved">Approved (Verified Purchase Review)</option>
                    <option value="Flagged">Flagged (Hide from Buyer Dashboard)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Admin Review Note</label>
                  <textarea
                    rows={3}
                    className="form-control"
                    placeholder="e.g. Verified delivery & COA compliance before publishing..."
                    value={reviewForm.adminNote}
                    onChange={(e) => setReviewForm({ ...reviewForm, adminNote: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setEditingFeedback(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={busyId === editingFeedback.id}>
                  Save Review Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
