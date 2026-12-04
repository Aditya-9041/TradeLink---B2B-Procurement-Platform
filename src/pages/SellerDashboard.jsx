import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  Package,
  FileText,
  Award,
  ShoppingBag,
  Building2,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

export default function SellerDashboard() {
  const { currentUser, navigate, showToast, refreshTrigger } = useApp();
  const [rfqs, setRfqs] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      loadSellerData();
    } else {
      setLoading(false);
    }
  }, [refreshTrigger, currentUser]);

  const loadSellerData = async () => {
    setLoading(true);
    try {
      const [rfqList, matList, quoteList, orderList] = await Promise.all([
        api.getRfqs(),
        api.getMyMaterials(),
        api.getQuotations(),
        api.getOrders()
      ]);
      setRfqs(rfqList || []);
      setMaterials(matList || []);
      setQuotations(quoteList || []);
      setOrders(orderList || []);
    } catch (err) {
      showToast('Error loading seller dashboard: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser || (currentUser.role !== 'seller' && currentUser.role !== 'admin')) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2>Seller Authentication Required</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '8px', marginBottom: '20px' }}>
          Please sign in with an Industrial Manufacturer / Seller account to access the Supplier Command Center.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('login')}>
          Sign In to Seller Portal
        </button>
      </div>
    );
  }

  const publishedCount = materials.filter((m) => m.status === 'Published').length;
  const pendingCount = materials.filter((m) => m.status === 'Pending review').length;
  const openRfqs = rfqs.filter((r) => ['Receiving responses', 'Under review'].includes(r.status));
  const shortlistedBids = quotations.filter((q) => q.status === 'Shortlisted').length;
  const awardedBids = quotations.filter((q) => q.status === 'Awarded').length;
  const pendingFulfillment = orders.filter((o) => ['Processing', 'Confirmed'].includes(o.status)).length;
  const inTransitCount = orders.filter((o) => o.status === 'Dispatched').length;

  const myQuoteByRfq = new Map(quotations.map((q) => [q.rfqId, q]));

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <div className="breadcrumb">Seller Workspace / {currentUser.company || currentUser.name}</div>
          <h1 className="page-title">Supplier Command Center</h1>
          <p className="page-subtitle">
            Manage your product catalog, respond to enterprise RFQ leads with sealed bids, and dispatch confirmed sales orders.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className="btn btn-outline-primary" onClick={() => navigate('orders')}>
            <ShoppingBag size={16} /> Sales Orders ({orders.length})
          </button>
          <button className="btn btn-primary" onClick={() => navigate('seller-listings')}>
            <Package size={16} /> Manage My Inventory
          </button>
        </div>
      </div>

      {!currentUser.verified && (
        <div
          className="card card-pad"
          style={{
            marginBottom: '20px',
            background: '#fffbeb',
            borderLeft: '4px solid #f59e0b',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle size={20} color="#d97706" />
            <div style={{ fontSize: '13px', color: '#92400e' }}>
              <b>Supplier KYC Verification Pending:</b> New material listings you publish will enter Admin Moderation Queue (<code>Pending review</code>) until an administrator approves your business KYC.
            </div>
          </div>
          <span className="badge badge-amber">KYC Under Review</span>
        </div>
      )}

      {/* LIVE METRIC KPIS */}
      <div className="metric-grid">
        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">My Catalog Listings</span>
            <div className="metric-card-icon"><Package size={18} /></div>
          </div>
          <div className="metric-card-value">{materials.length}</div>
          <div className="metric-card-foot">
            <span className="badge badge-emerald">{publishedCount} published</span>
            <span>{pendingCount} pending audit</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Open RFQ Leads</span>
            <div className="metric-card-icon"><FileText size={18} /></div>
          </div>
          <div className="metric-card-value">{openRfqs.length}</div>
          <div className="metric-card-foot">
            <span className="badge badge-amber">{rfqs.length} total visible</span>
            <span>Ready to bid</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">My Submitted Bids</span>
            <div className="metric-card-icon"><Award size={18} /></div>
          </div>
          <div className="metric-card-value">{quotations.length}</div>
          <div className="metric-card-foot">
            <span className="badge badge-blue">{shortlistedBids} shortlisted</span>
            <span>{awardedBids} awarded</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Orders in Fulfillment</span>
            <div className="metric-card-icon"><ShoppingBag size={18} /></div>
          </div>
          <div className="metric-card-value">{orders.length}</div>
          <div className="metric-card-foot">
            <span className="badge badge-amber">{pendingFulfillment} to dispatch</span>
            <span>{inTransitCount} in transit</span>
          </div>
        </div>
      </div>

      {/* OPEN RFQ OPPORTUNITIES TABLE */}
      <div className="card card-pad" style={{ marginTop: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Open RFQ Opportunities</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Verified enterprise buyers soliciting sealed-bid commercial quotations. Competitor bids remain confidential.
            </p>
          </div>
          <span className="badge badge-blue">{openRfqs.length} Active Tenders</span>
        </div>

        {loading ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading RFQ leads...</div>
        ) : openRfqs.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>No open RFQs available right now.</div>
        ) : (
          <div className="table-container">
            <table className="tl-table">
              <thead>
                <tr>
                  <th>RFQ Code</th>
                  <th>Required Material</th>
                  <th>Procuring Buyer</th>
                  <th>Volume</th>
                  <th>Target Rate</th>
                  <th>Deadline</th>
                  <th>My Bid Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {openRfqs.map((rfq) => {
                  const existingQuote = myQuoteByRfq.get(rfq.id);
                  return (
                    <tr key={rfq.id}>
                      <td><b style={{ color: 'var(--primary-blue)' }}>{rfq.id}</b></td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{rfq.materialName}</div>
                        <small style={{ color: 'var(--text-muted)' }}>{rfq.category} · {rfq.grade || 'Standard'}</small>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Building2 size={13} color="var(--text-muted)" />
                          <span>{rfq.buyerName}</span>
                        </div>
                      </td>
                      <td><b>{rfq.quantity.toLocaleString()} {rfq.unit}</b></td>
                      <td>₹{Number(rfq.targetPrice || 0).toLocaleString('en-IN')}/{rfq.unit}</td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '12.5px' }}>{rfq.deadline}</td>
                      <td>
                        {existingQuote ? (
                          <span
                            className={`badge ${
                              existingQuote.status === 'Shortlisted'
                                ? 'badge-blue'
                                : existingQuote.status === 'Awarded'
                                ? 'badge-emerald'
                                : 'badge-gray'
                            }`}
                          >
                            {existingQuote.status} (₹{existingQuote.unitPrice}/{rfq.unit})
                          </span>
                        ) : (
                          <span className="badge badge-amber">Not Quoted</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => navigate('submit-quotation', { rfqId: rfq.id })}
                          >
                            {existingQuote ? 'Revise Bid' : 'Quote Bid →'}
                          </button>
                          <button
                            className="btn btn-sm"
                            onClick={() => navigate('rfq-details', { rfqId: rfq.id })}
                          >
                            Dossier
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MY SUBMITTED BIDS & ESCROW PIPELINE */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px', marginTop: '24px' }}>
        <div className="card card-pad">
          <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px' }}>My Submitted Quotations Tracker</h3>
          {quotations.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>You have not submitted any quotations yet.</p>
          ) : (
            <div className="table-container">
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>Quote ID</th>
                    <th>RFQ Ref</th>
                    <th>Total Offer</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {quotations.map((q) => (
                    <tr key={q.id}>
                      <td><b>{q.id}</b></td>
                      <td><span className="badge badge-blue">{q.rfqId}</span></td>
                      <td><b>₹{Number(q.totalAmount).toLocaleString('en-IN')}</b></td>
                      <td>
                        <span
                          className={`badge ${
                            q.status === 'Awarded'
                              ? 'badge-emerald'
                              : q.status === 'Shortlisted'
                              ? 'badge-blue'
                              : q.status === 'Not selected' || q.status === 'Rejected'
                              ? 'badge-rose'
                              : 'badge-gray'
                          }`}
                        >
                          {q.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => navigate('rfq-details', { rfqId: q.rfqId })}
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card card-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 800 }}>Live Escrow Payout Pipeline</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('orders')}>Manage →</button>
            </div>
            {orders.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No incoming sales orders yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
                {orders.slice(0, 4).map((o) => (
                  <div
                    key={o.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      background: 'var(--bg-subtle)',
                      borderRadius: 'var(--radius-sm)'
                    }}
                  >
                    <div>
                      <b>{o.orderNumber} ({o.buyerName})</b>
                      <div style={{ color: 'var(--text-muted)', fontSize: '11.5px' }}>
                        {o.materialTitle} · {o.status}
                      </div>
                    </div>
                    <span className={`badge ${o.status === 'Delivered' ? 'badge-emerald' : o.status === 'Disputed' ? 'badge-rose' : 'badge-amber'}`}>
                      ₹{Number(o.totalAmount).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} color="var(--primary-blue)" /> Supplier Compliance Profile
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Organization:</span>
                <b>{currentUser.company || currentUser.name}</b>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>KYC & GSTIN Verification:</span>
                <span className={`badge ${currentUser.verified ? 'badge-emerald' : 'badge-amber'}`}>
                  {currentUser.verified ? 'Verified ✓' : 'Pending Review'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Registered GSTIN:</span>
                <code>{currentUser.gstin || 'Not provided'}</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
