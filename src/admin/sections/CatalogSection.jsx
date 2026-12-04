import React, { useState } from 'react';
import { Search, CheckCircle2, PauseCircle, Trash2, Edit3, X } from 'lucide-react';
import { adminApi } from '../../services/adminApi';

export default function CatalogSection({ materials, onRefresh, showToast }) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const categories = ['All', ...new Set((materials || []).map((m) => m.category))];

  const filtered = (materials || []).filter((m) => {
    if (categoryFilter !== 'All' && m.category !== categoryFilter) return false;
    if (statusFilter !== 'All' && m.status !== statusFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        m.title?.toLowerCase().includes(q) ||
        m.sku?.toLowerCase().includes(q) ||
        m.sellerName?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStatusChange = async (mat, status) => {
    setBusyId(mat.id);
    try {
      await adminApi.updateMaterialStatus(mat.id, status);
      showToast(`${mat.title} set to ${status}`, 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await adminApi.updateMaterial(editing.id, {
        title: editing.title,
        price: Number(editing.price),
        stock: Number(editing.stock),
        moq: Number(editing.moq),
        status: editing.status,
      });
      showToast(`Updated listing ${editing.id}`, 'success');
      setEditing(null);
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleDelete = async (mat) => {
    if (!window.confirm(`Delete material "${mat.title}" (${mat.id})?`)) return;
    setBusyId(mat.id);
    try {
      await adminApi.deleteMaterial(mat.id);
      showToast(`Deleted ${mat.title}`, 'info');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card card-pad">
      <div className="admin-toolbar">
        <div>
          <h2 style={{ fontSize: '19px', fontWeight: 800 }}>Marketplace Materials Governance</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Approve pending supplier materials, adjust price/stock overrides, or suspend non-compliant listings.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div className="admin-search-box">
            <Search size={15} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search material, SKU, seller..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Sectors' : c}</option>)}
          </select>

          <select
            className="form-control"
            style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Published">Published</option>
            <option value="Pending review">Pending review</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        <table className="tl-table">
          <thead>
            <tr>
              <th>Material & SKU</th>
              <th>Sector</th>
              <th>Supplier</th>
              <th>Spot Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.id}>
                <td>
                  <div style={{ fontWeight: 700, color: 'var(--primary-navy)' }}>{m.title}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{m.id} · SKU: {m.sku}</div>
                </td>
                <td><span className="badge badge-blue">{m.category}</span></td>
                <td>{m.sellerName}</td>
                <td><b>₹{Number(m.price).toLocaleString('en-IN')}</b> / {m.unit}</td>
                <td>{Number(m.stock).toLocaleString()} {m.unit}</td>
                <td>
                  <span
                    className={`badge ${
                      m.status === 'Published'
                        ? 'badge-emerald'
                        : m.status === 'Suspended'
                        ? 'badge-rose'
                        : 'badge-amber'
                    }`}
                  >
                    {m.status}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {m.status !== 'Published' && (
                      <button
                        className="btn btn-sm btn-emerald"
                        disabled={busyId === m.id}
                        onClick={() => handleStatusChange(m, 'Published')}
                      >
                        <CheckCircle2 size={12} /> Publish
                      </button>
                    )}
                    {m.status !== 'Suspended' && (
                      <button
                        className="btn btn-sm"
                        disabled={busyId === m.id}
                        onClick={() => handleStatusChange(m, 'Suspended')}
                      >
                        <PauseCircle size={12} /> Suspend
                      </button>
                    )}
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => setEditing({ ...m })}
                    >
                      <Edit3 size={12} /> Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      disabled={busyId === m.id}
                      onClick={() => handleDelete(m)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Listing — {editing.id}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Material Title</label>
                  <input className="form-control" required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Spot Price (₹)</label>
                    <input type="number" className="form-control" required value={editing.price} onChange={(e) => setEditing({ ...editing, price: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Available Stock</label>
                    <input type="number" className="form-control" required value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">MOQ</label>
                    <input type="number" className="form-control" required value={editing.moq} onChange={(e) => setEditing({ ...editing, moq: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Listing Status</label>
                  <select className="form-control" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                    <option value="Published">Published</option>
                    <option value="Pending review">Pending review</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
