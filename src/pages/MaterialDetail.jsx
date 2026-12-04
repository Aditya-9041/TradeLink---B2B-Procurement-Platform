import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  ArrowLeft,
  CheckCircle,
  ShieldCheck,
  ShoppingBag,
  Building2,
  Award,
  MessageSquare,
  PlusCircle
} from 'lucide-react';

export default function MaterialDetail() {
  const {
    selectedMaterialId,
    navigate,
    addToCart,
    showToast,
    openMessageThread,
    platformSettings,
    currentUser,
    role
  } = useApp();

  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [procureQty, setProcureQty] = useState(1000);

  const isSeller = (currentUser?.role || role) === 'seller';

  useEffect(() => {
    loadMaterial();
  }, [selectedMaterialId]);

  const loadMaterial = async () => {
    setLoading(true);
    try {
      const data = await api.getMaterialById(selectedMaterialId || 'MAT-101');
      setMaterial(data);
      if (data) setProcureQty(data.moq || 1000);
    } catch (err) {
      showToast('Error loading material: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
        Loading material technical dossier...
      </div>
    );
  }

  if (!material) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2>Material not found</h2>
        <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => navigate('marketplace')}>
          Back to Marketplace
        </button>
      </div>
    );
  }

  const gstRate = platformSettings?.gstRatePercent ?? 18;
  const calculatedTotal = procureQty * material.price;
  const outOfStock = Number(material.stock) <= 0;

  const handleRaiseRfqFromMaterial = () => {
    navigate('create-rfq', {
      rfqDraft: {
        title: `${material.title} — Custom Contract Supply`,
        materialName: material.title,
        category: material.category,
        quantity: Math.max(material.moq * 5, 5000),
        unit: material.unit,
        grade: material.specs?.grade || 'Industrial Prime Grade',
        targetPrice: Math.round(material.price * 0.96),
      },
    });
  };

  const handleMessageSupplier = () => {
    if (!currentUser) {
      showToast('Please sign in to message this supplier', 'info');
      navigate('login');
      return;
    }
    openMessageThread({
      threadId: `TH-MAT-${material.id}`,
      threadTitle: `${material.sellerName} — ${material.title}`,
      recipient: material.sellerName,
      materialRef: material.id,
    });
  };

  return (
    <div className="container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('marketplace')}>
          <ArrowLeft size={16} /> Back to Marketplace
        </button>
        <span style={{ color: 'var(--border-light)' }}>/</span>
        <span className="breadcrumb" style={{ margin: 0 }}>
          {material.category} / {material.sku}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '28px' }}>
        <div>
          <div className="card card-pad" style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', flexWrap: 'wrap' }}>
              <span className="badge badge-blue">{material.category}</span>
              <span className="badge badge-gray">SKU: {material.sku}</span>
              <span className={`badge ${outOfStock ? 'badge-rose' : 'badge-emerald'}`}>
                {outOfStock ? 'Out of Stock' : `In Stock (${material.stock.toLocaleString()} ${material.unit})`}
              </span>
            </div>

            <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--primary-navy)', marginBottom: '8px' }}>
              {material.title}
            </h1>

            <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '20px' }}>
              {material.description}
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '14px',
                padding: '16px',
                background: 'var(--bg-subtle)',
                borderRadius: 'var(--radius-md)',
                marginBottom: '24px'
              }}
            >
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Unit Spot Price
                </span>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--primary-navy)' }}>
                  ₹{material.price} <small style={{ fontSize: '13px', color: 'var(--text-muted)' }}>/{material.unit}</small>
                </div>
              </div>

              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Minimum Order (MOQ)
                </span>
                <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary-navy)', marginTop: '4px' }}>
                  {material.moq.toLocaleString()} {material.unit}
                </div>
              </div>

              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Standard Lead Time
                </span>
                <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary-navy)', marginTop: '4px' }}>
                  {material.leadTime}
                </div>
              </div>
            </div>

            <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px', color: 'var(--primary-navy)' }}>
              Technical Datasheet & Parameters
            </h3>

            <div className="table-container">
              <table className="tl-table">
                <tbody>
                  {Object.entries(material.specs || {}).map(([key, val]) => (
                    <tr key={key}>
                      <td style={{ fontWeight: 700, width: '38%', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                        {key.replace(/([A-Z])/g, ' $1')}
                      </td>
                      <td style={{ fontWeight: 600 }}>{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card card-pad">
            <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>Volume Discount Tiers</h3>
            <div className="table-container">
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>Procurement Tier</th>
                    <th>Unit Rate</th>
                    <th>Commercial Savings</th>
                    <th>Terms</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><b>{material.moq.toLocaleString()} – {(material.moq * 4).toLocaleString()} {material.unit}</b></td>
                    <td>₹{material.price}/{material.unit}</td>
                    <td><span className="badge badge-gray">Standard Spot</span></td>
                    <td>Escrow / Net 15</td>
                  </tr>
                  <tr>
                    <td><b>{(material.moq * 5).toLocaleString()} – {(material.moq * 14).toLocaleString()} {material.unit}</b></td>
                    <td>₹{Math.round(material.price * 0.96)}/{material.unit}</td>
                    <td><span className="badge badge-emerald">4% Bulk Benchmark</span></td>
                    <td>Net 30</td>
                  </tr>
                  <tr>
                    <td><b>{(material.moq * 15).toLocaleString()}+ {material.unit}</b></td>
                    <td><b style={{ color: 'var(--primary-blue)' }}>RFQ Negotiated</b></td>
                    <td><span className="badge badge-blue">Custom Contract</span></td>
                    <td>Tailored Net 30/45</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div>
          {!isSeller && (
            <div className="card card-pad" style={{ marginBottom: '24px', borderTop: '4px solid var(--primary-blue)' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>Direct Procurement</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '18px' }}>
                Order spot inventory directly with atomic stock locking and {platformSettings?.escrowEnabled ? 'Escrow protection' : 'invoice settlement'}.
              </p>

              <div className="form-group">
                <label className="form-label">Procurement Quantity ({material.unit})</label>
                <input
                  type="number"
                  min={material.moq}
                  max={material.stock}
                  step={100}
                  className="form-control"
                  value={procureQty}
                  onChange={(e) => setProcureQty(Math.max(Number(e.target.value), 1))}
                />
                <small style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                  MOQ: {material.moq.toLocaleString()} {material.unit} · Available: {material.stock.toLocaleString()} {material.unit}
                </small>
              </div>

              <div
                style={{
                  background: 'var(--bg-subtle)',
                  padding: '14px',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '18px'
                }}
              >
                <div>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Estimated Spot Total</span>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--primary-blue)' }}>
                    ₹{calculatedTotal.toLocaleString('en-IN')}
                  </div>
                </div>
                <span className="badge badge-blue">+ {gstRate}% GST</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  disabled={outOfStock || procureQty < material.moq || procureQty > material.stock}
                  onClick={() => addToCart(material, procureQty)}
                >
                  <ShoppingBag size={16} />
                  {outOfStock
                    ? 'Currently Out of Stock'
                    : procureQty < material.moq
                    ? `Below MOQ (${material.moq})`
                    : procureQty > material.stock
                    ? `Exceeds Stock (${material.stock})`
                    : 'Add to Procurement Cart'}
                </button>

                <button
                  className="btn btn-outline-primary"
                  style={{ width: '100%' }}
                  onClick={handleRaiseRfqFromMaterial}
                >
                  <PlusCircle size={16} /> Raise RFQ for Custom Bids
                </button>
              </div>
            </div>
          )}

          <div className="card card-pad">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--primary-navy)',
                  color: 'white',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  fontSize: '18px'
                }}
              >
                {material.sellerName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h4 style={{ fontSize: '16px', fontWeight: 800 }}>{material.sellerName}</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
                  {material.sellerVerified ? (
                    <span style={{ color: 'var(--accent-emerald)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <CheckCircle size={13} /> KYC Verified Supplier
                    </span>
                  ) : (
                    <span className="badge badge-amber">KYC Under Review</span>
                  )}
                  <span>· ★ {material.rating} ({material.reviewsCount} reviews)</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Building2 size={16} color="var(--text-muted)" />
                <span>Manufacturing facility: {material.specs?.origin || 'India'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={16} color="var(--text-muted)" />
                <span>Quality Compliance: {material.specs?.compliance || 'ISO 9001:2015'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={16} color="var(--accent-emerald)" />
                <span>Escrow Protected Fulfillment</span>
              </div>
            </div>

            {!isSeller && (
              <button
                className="btn btn-sm"
                style={{ width: '100%' }}
                onClick={handleMessageSupplier}
              >
                <MessageSquare size={14} /> Message Supplier Representative
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
