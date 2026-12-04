import React, { useState } from 'react';
import {
  Search,
  UserPlus,
  CheckCircle2,
  Ban,
  Trash2,
  Shield,
  X
} from 'lucide-react';
import { adminApi } from '../../services/adminApi';

export default function UsersSection({ users, onRefresh, showToast }) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'buyer',
    company: '',
    location: '',
  });

  const filtered = (users || []).filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.company?.toLowerCase().includes(q) ||
        u.location?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createUser(newUser);
      showToast(`Created account for ${newUser.email}`, 'success');
      setNewUser({ name: '', email: '', password: '', role: 'buyer', company: '', location: '' });
      setShowCreate(false);
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  const handleUpdate = async (user, updates, msg) => {
    setBusyId(user.id);
    try {
      await adminApi.updateUser(user.id, updates);
      showToast(msg, 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Delete user ${user.email}? This action cannot be undone.`)) return;
    setBusyId(user.id);
    try {
      await adminApi.deleteUser(user.id);
      showToast(`Removed user ${user.email}`, 'info');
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
          <h2 style={{ fontSize: '19px', fontWeight: 800 }}>Users, Roles & KYC Governance</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Verify enterprise KYC, assign roles, suspend accounts, or provision new administrators.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="admin-search-box">
            <Search size={15} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search name, email, company..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: 'auto', padding: '8px 12px', fontSize: '13px' }}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="buyer">Buyers</option>
            <option value="seller">Sellers</option>
            <option value="admin">Admins</option>
          </select>

          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
            <UserPlus size={14} /> Add User
          </button>
        </div>
      </div>

      <div className="table-container">
        <table className="tl-table">
          <thead>
            <tr>
              <th>Account & Organization</th>
              <th>Email</th>
              <th>Role</th>
              <th>KYC Status</th>
              <th>Account State</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => {
              const isAnvi = u.email?.toLowerCase() === 'anvi@admin.in';
              return (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--primary-navy)' }}>
                      {u.name} {isAnvi && <span className="badge badge-purple" style={{ marginLeft: '6px' }}>Owner</span>}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                      {u.company || 'Enterprise Member'} · {u.location || 'India'}
                    </div>
                  </td>
                  <td>
                    <code style={{ fontSize: '12px', background: 'var(--bg-subtle)', padding: '2px 7px', borderRadius: '4px' }}>
                      {u.email}
                    </code>
                  </td>
                  <td>
                    <select
                      className="form-control"
                      style={{ width: 'auto', padding: '5px 8px', fontSize: '12px', fontWeight: 700 }}
                      value={u.role}
                      disabled={busyId === u.id || isAnvi}
                      onChange={(e) => handleUpdate(u, { role: e.target.value }, `Updated ${u.email} role to ${e.target.value}`)}
                    >
                      <option value="buyer">BUYER</option>
                      <option value="seller">SELLER</option>
                      <option value="admin">ADMIN</option>
                    </select>
                  </td>
                  <td>
                    {u.verified ? (
                      <span className="badge badge-emerald"><CheckCircle2 size={12} /> Verified</span>
                    ) : (
                      <span className="badge badge-amber">Pending KYC</span>
                    )}
                  </td>
                  <td>
                    {u.suspended ? (
                      <span className="badge badge-rose">Suspended</span>
                    ) : (
                      <span className="badge badge-blue">Active</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        disabled={busyId === u.id}
                        onClick={() => handleUpdate(u, { verified: !u.verified }, `${u.email} KYC ${u.verified ? 'revoked' : 'verified'}`)}
                      >
                        <Shield size={12} /> {u.verified ? 'Revoke KYC' : 'Verify KYC'}
                      </button>

                      {!isAnvi && (
                        <>
                          <button
                            className={`btn btn-sm ${u.suspended ? 'btn-emerald' : ''}`}
                            disabled={busyId === u.id}
                            onClick={() => handleUpdate(u, { suspended: !u.suspended }, `${u.email} ${u.suspended ? 'activated' : 'suspended'}`)}
                          >
                            <Ban size={12} /> {u.suspended ? 'Activate' : 'Suspend'}
                          </button>

                          <button
                            className="btn btn-sm btn-danger"
                            disabled={busyId === u.id}
                            onClick={() => handleDelete(u)}
                            title="Delete user"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Provision New Platform User</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input className="form-control" required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role *</label>
                    <select className="form-control" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                      <option value="buyer">Buyer</option>
                      <option value="seller">Seller</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input type="email" className="form-control" required value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <input type="password" className="form-control" required value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Company / Organization</label>
                    <input className="form-control" value={newUser.company} onChange={(e) => setNewUser({ ...newUser, company: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input className="form-control" value={newUser.location} onChange={(e) => setNewUser({ ...newUser, location: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Account</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
