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
  AlertTriangle,
  Star,
  CheckCircle2
} from 'lucide-react';

export default function BuyerDashboard() {
  const { currentUser, navigate, showToast, refreshTrigger, platformSettings } = useApp();
  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [sellerFeedbacks, setSellerFeedbacks] = useState([]);
  const [sellerSummaries, setSellerSummaries] = useState([]);
  const [myFeedbackOrderIds, setMyFeedbackOrderIds] = useState(new Set());
  const [selectedSellerFilter, setSelectedSellerFilter] = useState('All');
  const [feedbackSearch, setFeedbackSearch] = useState('');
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
      const [rfqList, quoteList, orderList, fbList, fbSummaries, myFbList] = await Promise.all([
        api.getRfqs(),
        api.getQuotations(),
        api.getOrders(),
        api.getFeedbacks().catch(() => []),
        api.getSellerFeedbackSummaries().catch(() => []),
        api.getFeedbacks({ mine: true }).catch(() => []),
      ]);
      setRfqs(rfqList || []);
      setQuotations(quoteList || []);
      setOrders(orderList || []);
      setSellerFeedbacks(fbList || []);
      setSellerSummaries(fbSummaries || []);
      setMyFeedbackOrderIds(new Set((myFbList || []).map((f) => f.orderId)));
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
  const awaitingReviewCount = orders.filter((o) => o.status === 'Delivered' && !myFeedbackOrderIds.has(o.id)).length;
  const totalSpend = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const filteredFeedbacks = sellerFeedbacks.filter((fb) => {
    if (selectedSellerFilter !== 'All' && fb.sellerName !== selectedSellerFilter) return false;
    if (feedbackSearch.trim()) {
      const q = feedbackSearch.toLowerCase();
      return (
        fb.sellerName?.toLowerCase().includes(q) ||
        fb.materialTitle?.toLowerCase().includes(q) ||
        fb.title?.toLowerCase().includes(q) ||
        fb.comment?.toLowerCase().includes(q)
      );
    }
    return true;
  });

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

      {/* SELLER FEEDBACK & VERIFIED SUPPLIER RATINGS ON BUYER DASHBOARD */}
      <section className="card card-pad" style={{ marginTop: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '18px' }}>
          <div>
            <h3 style={{ fontSize: '20px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Star size={19} fill="#f59e0b" color="#f59e0b" /> Seller Feedback &amp; Verified Ratings
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Compare verified purchase ratings and delivery feedback across marketplace suppliers before awarding RFQs or ordering.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            {awaitingReviewCount > 0 && (
              <button className="btn btn-sm btn-primary" onClick={() => navigate('orders')}>
                <Star size={13} /> Rate Delivered Order ({awaitingReviewCount})
              </button>
            )}
            <span className="badge badge-blue">{sellerFeedbacks.length} Verified Reviews</span>
          </div>
        </div>

        {/* SELLER RATING SUMMARY CARDS */}
        {sellerSummaries.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '18px' }}>
            <button
              type="button"
              onClick={() => setSelectedSellerFilter('All')}
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                border: selectedSellerFilter === 'All' ? '2px solid var(--primary-blue)' : '1px solid var(--border-light)',
                background: selectedSellerFilter === 'All' ? 'var(--primary-blue-light)' : '#f8fafc',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--primary-navy)' }}>All Suppliers</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                {sellerSummaries.length} rated sellers · {sellerFeedbacks.length} total reviews
              </div>
            </button>

            {sellerSummaries.map((s) => {
              const active = selectedSellerFilter === s.sellerName;
              return (
                <button
                  key={s.sellerName}
                  type="button"
                  onClick={() => setSelectedSellerFilter(active ? 'All' : s.sellerName)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    border: active ? '2px solid var(--primary-blue)' : '1px solid var(--border-light)',
                    background: active ? 'var(--primary-blue-light)' : '#ffffff',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--primary-navy)' }}>{s.sellerName}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 800, fontSize: '12.5px', color: '#b45309' }}>
                      <Star size={13} fill="#f59e0b" color="#f59e0b" /> {Number(s.avgRating).toFixed(1)}
                    </span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {s.reviewCount} review{s.reviewCount === 1 ? '' : 's'} · {s.approvedCount} admin verified
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* SEARCH & FILTER BAR */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: '36px' }}
              placeholder="Search feedback by seller, material, or comment..."
              value={feedbackSearch}
              onChange={(e) => setFeedbackSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            style={{ width: 'auto', minWidth: '200px' }}
            value={selectedSellerFilter}
            onChange={(e) => setSelectedSellerFilter(e.target.value)}
          >
            <option value="All">All Suppliers</option>
            {sellerSummaries.map((s) => (
              <option key={s.sellerName} value={s.sellerName}>
                {s.sellerName} (★ {Number(s.avgRating).toFixed(1)})
              </option>
            ))}
          </select>
        </div>

        {/* FEEDBACK CARDS LIST */}
        {filteredFeedbacks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)', background: '#f8fafc', borderRadius: 'var(--radius-md)' }}>
            No seller feedbacks match the current filter. Complete a purchase in Orders to leave a review!
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
            {filteredFeedbacks.map((fb) => (
              <div
                key={fb.id}
                style={{
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  padding: '16px',
                  background: '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--primary-navy)' }}>
                        {fb.sellerName}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {fb.materialTitle} · <code>{fb.orderNumber}</code>
                      </div>
                    </div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fffbeb', color: '#b45309', padding: '4px 8px', borderRadius: '999px', fontWeight: 800, fontSize: '12px' }}>
                      <Star size={12} fill="#f59e0b" color="#f59e0b" /> {fb.rating}.0
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '2px', marginBottom: '6px' }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={13}
                        fill={n <= fb.rating ? '#f59e0b' : 'none'}
                        color={n <= fb.rating ? '#f59e0b' : '#cbd5e1'}
                      />
                    ))}
                  </div>

                  {fb.title && (
                    <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--primary-navy)', marginBottom: '4px' }}>
                      {fb.title}
                    </div>
                  )}
                  <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {fb.comment}
                  </p>

                  {fb.tags?.length > 0 && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                      {fb.tags.map((tag) => (
                        <span key={tag} className="badge badge-blue" style={{ fontSize: '10.5px' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border-light)', fontSize: '11.5px', color: 'var(--text-muted)', gap: '8px', flexWrap: 'wrap' }}>
                  <span>
                    By <strong style={{ color: 'var(--text-main)' }}>{fb.buyerName}</strong> · {new Date(fb.createdAt).toLocaleDateString()}
                  </span>
                  <span className={`badge ${fb.status === 'Approved' ? 'badge-emerald' : 'badge-gray'}`} style={{ fontSize: '10.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    {fb.status === 'Approved' && <CheckCircle2 size={11} />}
                    {fb.status === 'Approved' ? 'Admin Verified' : 'Pending Admin Review'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
