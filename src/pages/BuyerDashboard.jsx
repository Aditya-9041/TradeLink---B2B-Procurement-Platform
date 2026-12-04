import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  FileText,
  PlusCircle,
  ShoppingBag,
  MessageSquare,
  Search,
  TrendingUp,
  Award,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

export default function BuyerDashboard() {
  const { currentUser, navigate, showToast, refreshTrigger, platformSettings } = useApp();
  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      loadDashboardData();
    } else {
      setLoading(false);
    }
  }, [refreshTrigger, currentUser]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [rfqList, quoteList, orderList] = await Promise.all([
        api.getRfqs(),
        api.getQuotations(),
        api.getOrders()
      ]);
      setRfqs(rfqList || []);
      setQuotations(quoteList || []);
      setOrders(orderList || []);
    } catch (err) {
      showToast('Error loading buyer data: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser || (currentUser.role !== 'buyer' && currentUser.role !== 'admin')) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2>Buyer Authentication Required</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '8px', marginBottom: '20px' }}>
          Please sign in with an Enterprise Buyer account to access your procurement workspace.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('login')}>
          Sign In to Buyer Portal
        </button>
      </div>
    );
  }

  const activeRfqsCount = rfqs.filter((r) => !['Awarded', 'Closed'].includes(r.status)).length;
  const awardedRfqsCount = rfqs.filter((r) => r.status === 'Awarded').length;
  const shortlistedQuotes = quotations.filter((q) => q.status === 'Shortlisted').length;
  const inTransitOrders = orders.filter((o) => ['Processing', 'Confirmed', 'Dispatched'].includes(o.status)).length;
  const deliveredOrders = orders.filter((o) => o.status === 'Delivered').length;
  const totalSpend = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  // Build dynamic activity stream from real database records
  const activityFeed = [
    ...quotations.slice(0, 3).map((q) => ({
      id: `act-q-${q.id}`,
      color: 'var(--primary-blue)',
      title: `${q.sellerName} submitted quotation (${q.status})`,
      detail: `${q.rfqId} · ₹${q.unitPrice}/${rfqs.find((r) => r.id === q.rfqId)?.unit || 'unit'} (Total ₹${Number(q.totalAmount).toLocaleString('en-IN')})`,
      time: q.submittedAt,
    })),
    ...orders.slice(0, 3).map((o) => ({
      id: `act-o-${o.id}`,
      color: o.status === 'Delivered' ? 'var(--accent-emerald)' : 'var(--accent-amber)',
      title: `Order ${o.orderNumber} — ${o.status}`,
      detail: `${o.quantity.toLocaleString()} ${o.unit} ${o.materialTitle} (${o.sellerName})`,
      time: o.placedAt,
    })),
  ]
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, 5);

  const kycBlocked = platformSettings?.requireKycForRfqs && !currentUser.verified;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <div className="breadcrumb">Buyer Workspace / {currentUser.company || currentUser.name}</div>
          <h1 className="page-title">Enterprise Buyer Dashboard</h1>
          <p className="page-subtitle">
            Manage your sourcing RFQs, compare sealed quotations, and track Escrow-protected purchase orders.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('create-rfq')}>
          <PlusCircle size={16} /> ＋ Create New RFQ
        </button>
      </div>

      {/* KYC GOVERNANCE BANNER */}
      {kycBlocked ? (
        <div
          className="card card-pad"
          style={{
            marginBottom: '20px',
            background: '#fffbeb',
            borderLeft: '4px solid #f59e0b',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AlertTriangle size={22} color="#d97706" />
            <div>
              <div style={{ fontWeight: 800, color: '#92400e', fontSize: '14.5px' }}>
                KYC Verification Pending — RFQ Publishing Restricted
              </div>
              <div style={{ fontSize: '12.5px', color: '#b45309' }}>
                Platform settings require KYC verification before publishing new RFQs. An administrator can verify your organization in the Admin Portal (/admin).
              </div>
            </div>
          </div>
          <span className="badge badge-amber">Pending Admin KYC</span>
        </div>
      ) : (
        <div
          style={{
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '12.5px',
            color: 'var(--accent-emerald)',
            fontWeight: 700,
          }}
        >
          <ShieldCheck size={16} />
          <span>
            KYC Verified Buyer ({currentUser.company || currentUser.name})
            {currentUser.gstin ? ` · GSTIN: ${currentUser.gstin}` : ''}
          </span>
        </div>
      )}

      {/* LIVE METRIC CARDS */}
      <div className="metric-grid">
        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">My Sourcing RFQs</span>
            <div className="metric-card-icon"><FileText size={18} /></div>
          </div>
          <div className="metric-card-value">{rfqs.length}</div>
          <div className="metric-card-foot">
            <span className="badge badge-blue">{activeRfqsCount} open</span>
            <span>{awardedRfqsCount} awarded</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Sealed Bids Received</span>
            <div className="metric-card-icon"><Award size={18} /></div>
          </div>
          <div className="metric-card-value">{quotations.length}</div>
          <div className="metric-card-foot">
            <span className="badge badge-emerald">{shortlistedQuotes} shortlisted</span>
            <span>Confidential matrix</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Purchase Orders</span>
            <div className="metric-card-icon"><ShoppingBag size={18} /></div>
          </div>
          <div className="metric-card-value">{orders.length}</div>
          <div className="metric-card-foot">
            <span className="badge badge-amber">{inTransitOrders} active</span>
            <span>{deliveredOrders} delivered</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Total Sourcing Spend</span>
            <div className="metric-card-icon"><TrendingUp size={18} /></div>
          </div>
          <div className="metric-card-value">
            ₹{totalSpend >= 100000 ? `${(totalSpend / 100000).toFixed(2)}L` : totalSpend.toLocaleString('en-IN')}
          </div>
          <div className="metric-card-foot">
            <span className="badge badge-emerald">
              {platformSettings?.escrowEnabled ? 'Escrow Protected' : 'Direct Invoicing'}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '24px', marginTop: '12px' }}>
        {/* RECENT RFQS TABLE */}
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>My Requests for Quotation (RFQs)</h3>
            <span className="badge badge-gray">{rfqs.length} Total</span>
          </div>

          {loading ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading your RFQs from PostgreSQL...
            </div>
          ) : rfqs.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <p>You haven't created any RFQs yet.</p>
              <button className="btn btn-primary btn-sm" style={{ marginTop: '12px' }} onClick={() => navigate('create-rfq')}>
                Raise Your First RFQ
              </button>
            </div>
          ) : (
            <div className="table-container">
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>RFQ Ref</th>
                    <th>Material & Quantity</th>
                    <th>Bids</th>
                    <th>Status</th>
                    <th>Deadline</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rfqs.map((rfq) => {
                    const bidCount = rfq.bidsCount ?? quotations.filter((q) => q.rfqId === rfq.id).length;
                    return (
                      <tr key={rfq.id}>
                        <td>
                          <b style={{ color: 'var(--primary-blue)' }}>{rfq.id}</b>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{rfq.materialName}</div>
                          <small style={{ color: 'var(--text-muted)' }}>
                            {rfq.quantity.toLocaleString()} {rfq.unit} · {rfq.category}
                          </small>
                        </td>
                        <td>
                          <span className="badge badge-blue">{bidCount} bid{bidCount === 1 ? '' : 's'}</span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              rfq.status === 'Awarded'
                                ? 'badge-emerald'
                                : rfq.status === 'Receiving responses'
                                ? 'badge-blue'
                                : 'badge-amber'
                            }`}
                          >
                            {rfq.status}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                          {rfq.deadline}
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => navigate('rfq-details', { rfqId: rfq.id })}
                          >
                            Compare Bids →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* QUICK ACTIONS & REAL ACTIVITY */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card card-pad">
            <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>Quick Procurement Actions</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <button className="btn" style={{ justifyContent: 'flex-start' }} onClick={() => navigate('marketplace')}>
                <Search size={16} color="var(--primary-blue)" /> Search Catalog
              </button>
              <button className="btn btn-primary" style={{ justifyContent: 'flex-start' }} onClick={() => navigate('create-rfq')}>
                <PlusCircle size={16} /> Raise New RFQ
              </button>
              <button className="btn" style={{ justifyContent: 'flex-start' }} onClick={() => navigate('orders')}>
                <ShoppingBag size={16} color="var(--accent-emerald)" /> My Orders ({orders.length})
              </button>
              <button className="btn" style={{ justifyContent: 'flex-start' }} onClick={() => navigate('messages')}>
                <MessageSquare size={16} color="var(--accent-purple)" /> Open Messages
              </button>
            </div>
          </div>

          <div className="card card-pad">
            <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>Live Procurement Activity</h3>
            {activityFeed.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                No procurement activity recorded yet for your account.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px' }}>
                {activityFeed.map((item) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <div
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: item.color,
                        marginTop: '6px',
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <strong>{item.title}</strong>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{item.detail}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
                        {new Date(item.time).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
