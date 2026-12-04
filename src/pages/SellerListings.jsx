import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  PlusCircle,
  Trash2,
  Edit3,
  X,
  Info
} from 'lucide-react';

export default function SellerListings() {
  const { currentUser, navigate, showToast, refreshTrigger, triggerRefresh, platformSettings } = useApp();
  const [materials, setMaterials] = useState([]);
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [newListing, setNewListing] = useState({
    title: '',
    category: 'Polymers',
    price: '',
    unit: 'kg',
    moq: 1000,
    stock: 10000,
    leadTime: '5–10 days',
    description: '',
    grade: 'Industrial Prime Grade',
  });

  useEffect(() => {
    if (currentUser) {
      loadMaterials();
    } else {
      setLoading(false);
    }
  }, [refreshTrigger, currentUser]);

  const loadMaterials = async () => {
    setLoading(true);
    try {
      const data = await api.getMyMaterials();
      setMaterials(data || []);
    } catch (err) {
      showToast('Error loading your inventory: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser || (currentUser.role !== 'seller' && currentUser.role !== 'admin')) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2>Seller Account Required</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '8px', marginBottom: '20px' }}>
          Sign in as a Seller to manage your own material catalog inventory.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('login')}>
          Sign In
        </button>
      </div>
    );
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewListing((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateListing = async (e) => {
    e.preventDefault();
    if (!newListing.title || !newListing.price) {
      showToast('Please specify material title and price', 'danger');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createMaterial({
        ...newListing,
        price: Number(newListing.price),
        moq: Number(newListing.moq),
        stock: Number(newListing.stock),
        specs: {
          grade: newListing.grade,
          packaging: 'Standard industrial packaging',
          compliance: 'ISO 9001 certified',
          origin: currentUser.location || 'India',
        },
      });
      triggerRefresh();
      setIsModalOpen(false);
      setNewListing({
        title: '',
        category: 'Polymers',
        price: '',
        unit: 'kg',
        moq: 1000,
        stock: 10000,
        leadTime: '5–10 days',
        description: '',
        grade: 'Industrial Prime Grade',
      });
      showToast(
        created.status === 'Published'
          ? 'Material listing published directly to Marketplace!'
          : 'Material created and queued in Admin Moderation for compliance approval!',
        'success'
      );
    } catch (err) {
      showToast('Failed to create listing: ' + err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.updateMaterial(editingListing.id, {
        title: editingListing.title,
        price: Number(editingListing.price),
        stock: Number(editingListing.stock),
        moq: Number(editingListing.moq),
        leadTime: editingListing.leadTime,
        description: editingListing.description,
      });
      triggerRefresh();
      setEditingListing(null);
      showToast('Material listing updated in PostgreSQL!', 'success');
    } catch (err) {
      showToast('Failed to update listing: ' + err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteListing = async (id) => {
    if (!window.confirm('Are you sure you want to permanently remove this listing from your catalog?')) return;
    try {
      await api.deleteMaterial(id);
      triggerRefresh();
      showToast('Listing removed from catalog', 'info');
    } catch (err) {
      showToast('Failed to delete listing: ' + err.message, 'danger');
    }
  };

  const filteredMaterials = materials.filter((m) => {
    if (filterStatus === 'All') return true;
    return m.status?.toLowerCase() === filterStatus.toLowerCase();
  });

  const willAutoPublish = Boolean(platformSettings?.autoApproveVerifiedSellers && currentUser.verified);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <div className="breadcrumb">Seller Workspace / {currentUser.company || currentUser.name} / Inventory</div>
          <h1 className="page-title">My Material Inventory Listings</h1>
          <p className="page-subtitle">
            Only listings owned by <b>{currentUser.name}</b> appear here. Update spot rates, warehouse stock, or submit new products.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <PlusCircle size={16} /> ＋ Create New Listing
        </button>
      </div>

      <div
        style={{
          marginBottom: '18px',
          padding: '12px 16px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--primary-blue-light)',
          color: '#1e40af',
          fontSize: '12.5px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <Info size={16} />
        <span>
          {willAutoPublish
            ? 'Auto-Publish Enabled: As a KYC-verified supplier, your new listings publish immediately to the Marketplace.'
            : 'Governance Policy Active: New listings enter "Pending review" and automatically appear in the Admin Moderation Queue until approved by an Administrator.'}
        </span>
      </div>

      <div className="card card-pad">
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
          {['All', 'Published', 'Pending review', 'Suspended'].map((st) => (
            <button
              key={st}
              className={`btn btn-sm ${filterStatus === st ? 'btn-primary' : ''}`}
              onClick={() => setFilterStatus(st)}
            >
              {st} {st === 'All' ? `(${materials.length})` : ''}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading your inventory from PostgreSQL...
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No material listings match this filter. Click <b>Create New Listing</b> to add stock.
          </div>
        ) : (
          <div className="table-container">
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Material Specification</th>
                  <th>SKU</th>
                  <th>Spot Price</th>
                  <th>Available Stock</th>
                  <th>MOQ</th>
                  <th>Catalog Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMaterials.map((mat) => (
                  <tr key={mat.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{mat.title}</div>
                      <small style={{ color: 'var(--text-muted)' }}>{mat.category} · {mat.leadTime}</small>
                    </td>
                    <td>
                      <code style={{ fontSize: '11.5px', background: 'var(--bg-subtle)', padding: '2px 6px', borderRadius: '4px' }}>
                        {mat.sku}
                      </code>
                    </td>
                    <td>
                      <b style={{ color: 'var(--primary-blue)', fontSize: '14px' }}>
                        ₹{mat.price}/{mat.unit}
                      </b>
                    </td>
                    <td>{mat.stock?.toLocaleString()} {mat.unit}</td>
                    <td>{mat.moq?.toLocaleString()} {mat.unit}</td>
                    <td>
                      <span
                        className={`badge ${
                          mat.status === 'Published'
                            ? 'badge-emerald'
                            : mat.status === 'Suspended'
                            ? 'badge-rose'
                            : 'badge-amber'
                        }`}
                      >
                        {mat.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          title="Edit stock & pricing"
                          onClick={() => setEditingListing({ ...mat })}
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        <button
                          className="btn btn-sm btn-ghost"
                          title="Delete listing"
                          onClick={() => handleDeleteListing(mat.id)}
                        >
                          <Trash2 size={15} color="var(--accent-rose)" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE NEW LISTING MODAL */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Material Listing ({currentUser.name})</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setIsModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateListing}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Material Name & Grade *</label>
                  <input
                    type="text"
                    name="title"
                    className="form-control"
                    placeholder="e.g. Polypropylene Random Copolymer, Blow Grade"
                    value={newListing.title}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select name="category" className="form-control" value={newListing.category} onChange={handleInputChange}>
                      <option value="Polymers">Polymers & Resins</option>
                      <option value="Metals">Metals & Alloys</option>
                      <option value="Chemicals">Industrial Chemicals</option>
                      <option value="Construction">Construction Materials</option>
                      <option value="Textiles">Textiles & Fibers</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Price per Unit (₹) *</label>
                    <input
                      type="number"
                      name="price"
                      min="1"
                      className="form-control"
                      placeholder="e.g. 115"
                      value={newListing.price}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Unit of Measure *</label>
                    <select name="unit" className="form-control" value={newListing.unit} onChange={handleInputChange}>
                      <option value="kg">kg (Kilograms)</option>
                      <option value="tonnes">Tonnes</option>
                      <option value="L">Litres</option>
                      <option value="bag">Bags (50 kg)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Minimum Order Qty (MOQ) *</label>
                    <input
                      type="number"
                      name="moq"
                      min="1"
                      className="form-control"
                      value={newListing.moq}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Available Inventory Stock *</label>
                    <input
                      type="number"
                      name="stock"
                      min="0"
                      className="form-control"
                      value={newListing.stock}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Standard Lead Time</label>
                    <input
                      type="text"
                      name="leadTime"
                      className="form-control"
                      value={newListing.leadTime}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Product Description</label>
                  <textarea
                    name="description"
                    rows="2"
                    className="form-control"
                    placeholder="Technical datasheet summary and industrial applications..."
                    value={newListing.description}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving to PostgreSQL...' : 'Submit Material Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT LISTING MODAL */}
      {editingListing && (
        <div className="modal-backdrop" onClick={() => setEditingListing(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Listing — {editingListing.sku}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingListing(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Material Title *</label>
                  <input
                    className="form-control"
                    required
                    value={editingListing.title}
                    onChange={(e) => setEditingListing({ ...editingListing, title: e.target.value })}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Spot Price (₹/{editingListing.unit}) *</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control"
                      required
                      value={editingListing.price}
                      onChange={(e) => setEditingListing({ ...editingListing, price: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Available Stock *</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      required
                      value={editingListing.stock}
                      onChange={(e) => setEditingListing({ ...editingListing, stock: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">MOQ *</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control"
                      required
                      value={editingListing.moq}
                      onChange={(e) => setEditingListing({ ...editingListing, moq: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Standard Lead Time</label>
                  <input
                    className="form-control"
                    value={editingListing.leadTime || ''}
                    onChange={(e) => setEditingListing({ ...editingListing, leadTime: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    rows="2"
                    className="form-control"
                    value={editingListing.description || ''}
                    onChange={(e) => setEditingListing({ ...editingListing, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setEditingListing(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
