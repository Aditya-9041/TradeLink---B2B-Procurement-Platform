import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import RfqPdfModal from '../components/RfqPdfModal';
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  ShieldCheck,
  Award,
  MessageSquare,
  Sparkles,
  Building2,
  Download,
  Lock
} from 'lucide-react';

export default function RfqDetails() {
  const {
    currentUser,
    role,
    selectedRfqId,
    navigate,
    showToast,
    triggerRefresh,
    refreshTrigger,
    openMessageThread
  } = useApp();

  const [rfq, setRfq] = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionInProgress, setActionInProgress] = useState(null);
  const [showPdfModal, setShowPdfModal] = useState(false);

  const effectiveRole = currentUser?.role || role;
  const isSeller = effectiveRole === 'seller';
  const isBuyerOrAdmin = effectiveRole === 'buyer' || effectiveRole === 'admin';

  useEffect(() => {
    loadRfqData();
  }, [selectedRfqId, refreshTrigger, currentUser]);

  const loadRfqData = async () => {
    setLoading(true);
    try {
      const id = selectedRfqId || 'RFQ-1048';
      const rfqData = await api.getRfqById(id);
      setRfq(rfqData);
      setQuotations(rfqData?.quotations || []);
    } catch (err) {
      showToast('Error loading RFQ details: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleAward = async (quote) => {
    if (!window.confirm(`Award RFQ contract to ${quote.sellerName} for ₹${quote.totalAmount.toLocaleString('en-IN')}? This atomically generates a confirmed purchase order in PostgreSQL.`)) {
      return;
    }
    setActionInProgress(quote.id);
    try {
      const result = await api.awardQuotation(quote.id);
      triggerRefresh();
      showToast(`🎉 Contract awarded to ${quote.sellerName}! Order ${result.order.orderNumber} confirmed.`, 'success');
      navigate('orders');
    } catch (err) {
      showToast('Failed to award quotation: ' + err.message, 'danger');
    } finally {
      setActionInProgress(null);
    }
  };

  const handleShortlist = async (quoteId) => {
    setActionInProgress(quoteId);
    try {
      await api.shortlistQuotation(quoteId);
      triggerRefresh();
      showToast('Quotation shortlisted for final comparison', 'info');
    } catch (err) {
      showToast('Failed to shortlist: ' + err.message, 'danger');
    } finally {
      setActionInProgress(null);
    }
  };

  const handleOpenClarification = (sellerName = null) => {
    if (!currentUser) {
      navigate('login');
      return;
    }
    const targetParty = isSeller ? rfq.buyerName : sellerName || 'Supplier Clarification';
    openMessageThread({
      threadId: `TH-${rfq.id}`,
      threadTitle: `${targetParty} — ${rfq.id} (${rfq.materialName})`,
      recipient: targetParty,
      rfqRef: rfq.id,
    });
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
        Loading RFQ details and sealed bids...
      </div>
    );
  }

  if (!rfq) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2>RFQ not found</h2>
        <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => navigate(isSeller ? 'seller' : 'buyer')}>
          Back to Workspace
        </button>
      </div>
    );
  }

  const totalBidsReceived = rfq.bidsCount ?? quotations.length;
  const isRfqClosed = ['Awarded', 'Closed'].includes(rfq.status);

  // Build real dynamic timeline from RFQ + Quotations
  const timelineEvents = [
    {
      color: 'var(--accent-emerald)',
      title: `RFQ Published by ${rfq.buyerName}`,
      sub: `${new Date(rfq.createdAt).toLocaleString()} · Distributed to ${rfq.invitedSellers || 5} verified suppliers`,
    },
    ...quotations.map((q) => ({
      color: q.status === 'Awarded' ? 'var(--accent-emerald)' : 'var(--primary-blue)',
      title: `${q.sellerName} submitted quotation (${q.status})`,
      sub: `${new Date(q.submittedAt).toLocaleString()} · ₹${q.unitPrice}/${rfq.unit}`,
    })),
  ];

  return (
    <div className="container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(isSeller ? 'seller' : 'buyer')}>
          <ArrowLeft size={16} /> Back to {isSeller ? 'Seller Hub' : 'Buyer Hub'}
        </button>
        <span style={{ color: 'var(--border-light)' }}>/</span>
        <span className="breadcrumb" style={{ margin: 0 }}>
          RFQs / {rfq.id}
        </span>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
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
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Issued {new Date(rfq.createdAt).toLocaleDateString()} · Deadline {rfq.deadline}
            </span>
          </div>
          <h1 className="page-title">{rfq.id} · {rfq.materialName}</h1>
          <p className="page-subtitle">{rfq.title} · Buyer: <b>{rfq.buyerName}</b></p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button className="btn btn-sm btn-outline-primary" onClick={() => setShowPdfModal(true)}>
            <Download size={14} /> Download PDF Dossier
          </button>
          <button className="btn btn-sm" onClick={() => handleOpenClarification()}>
            <MessageSquare size={14} /> Clarification Chat
          </button>
          {isSeller && !isRfqClosed && (
            <button className="btn btn-primary btn-sm" onClick={() => navigate('submit-quotation', { rfqId: rfq.id })}>
              {quotations.length > 0 ? 'Revise My Quotation' : '＋ Submit Commercial Bid'}
            </button>
          )}
        </div>
      </div>

      {/* METRIC KPIS */}
      <div className="metric-grid">
        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Deadline</span>
            <div className="metric-card-icon"><Clock size={18} /></div>
          </div>
          <div className="metric-card-value" style={{ fontSize: '26px' }}>{rfq.deadline}</div>
          <div className="metric-card-foot">
            <span className="badge badge-amber">{isRfqClosed ? 'Tender Closed' : 'Active Window'}</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Invited Sellers</span>
            <div className="metric-card-icon"><Building2 size={18} /></div>
          </div>
          <div className="metric-card-value">{rfq.invitedSellers || 5}</div>
          <div className="metric-card-foot">
            <span className="badge badge-emerald">{rfq.viewedCount || 1} views</span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Total Sealed Bids</span>
            <div className="metric-card-icon"><Award size={18} /></div>
          </div>
          <div className="metric-card-value">{totalBidsReceived}</div>
          <div className="metric-card-foot">
            <span className="badge badge-blue">
              {isSeller ? 'Competitor rates hidden' : 'Ready to compare'}
            </span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-card-top">
            <span className="metric-card-title">Required Volume</span>
            <div className="metric-card-icon"><ShieldCheck size={18} /></div>
          </div>
          <div className="metric-card-value" style={{ fontSize: '24px' }}>
            {rfq.quantity.toLocaleString()} {rfq.unit}
          </div>
          <div className="metric-card-foot">
            <span className="badge badge-blue">{rfq.grade}</span>
          </div>
        </div>
      </div>

      {/* QUOTATION MATRIX (ROLE-ENFORCED SEALED-BID CONFIDENTIALITY) */}
      <div className="card card-pad" style={{ marginTop: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 800 }}>
              {isSeller ? 'My Sealed Bid Submission' : 'Quotation Comparison Matrix'}
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {isSeller
                ? 'Sealed-bid confidentiality is enforced at the PostgreSQL API layer: competing suppliers’ bids are hidden from your view.'
                : 'Competing bids remain isolated from rival sellers. Compare unit rates, benchmark variance, lead time, and award contract.'}
            </p>
          </div>
          <span className="badge badge-emerald">
            <Lock size={12} /> Sealed-Bid Confidentiality Active
          </span>
        </div>

        {!currentUser ? (
          <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
            <p>Sign in as the procuring Buyer or a supplying Seller to view quotation details.</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: '12px' }} onClick={() => navigate('login')}>
              Sign In
            </button>
          </div>
        ) : quotations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
            <p>
              {isSeller
                ? 'You have not submitted a commercial quotation for this RFQ yet.'
                : 'No seller quotations submitted yet for this RFQ.'}
            </p>
            {isSeller && !isRfqClosed && (
              <button
                className="btn btn-primary btn-sm"
                style={{ marginTop: '12px' }}
                onClick={() => navigate('submit-quotation', { rfqId: rfq.id })}
              >
                Submit Commercial Quotation
              </button>
            )}
          </div>
        ) : (
          <div className="table-container">
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Manufacturer / Seller</th>
                  <th>Status</th>
                  <th>Quoted Qty</th>
                  <th>Unit Rate</th>
                  <th>vs Target</th>
                  <th>Freight</th>
                  <th>Total Bid</th>
                  <th>Lead Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {quotations.map((quote) => {
                  const variance = rfq.targetPrice
                    ? (((quote.unitPrice - rfq.targetPrice) / rfq.targetPrice) * 100).toFixed(1)
                    : null;
                  return (
                    <tr
                      key={quote.id}
                      style={{
                        background: quote.status === 'Awarded' ? '#f0fdf4' : 'inherit'
                      }}
                    >
                      <td>
                        <b>{quote.sellerName}</b>
                        {quote.sellerVerified && (
                          <div style={{ fontSize: '11px', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <CheckCircle size={11} /> Verified Supplier
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            quote.status === 'Awarded'
                              ? 'badge-emerald'
                              : quote.status === 'Shortlisted'
                              ? 'badge-blue'
                              : quote.status === 'Not selected' || quote.status === 'Rejected'
                              ? 'badge-rose'
                              : 'badge-gray'
                          }`}
                        >
                          {quote.status}
                        </span>
                      </td>
                      <td>{quote.quotedQuantity.toLocaleString()} {rfq.unit}</td>
                      <td>
                        <b style={{ color: 'var(--primary-blue)', fontSize: '14px' }}>
                          ₹{quote.unitPrice}/{rfq.unit}
                        </b>
                      </td>
                      <td>
                        {variance !== null ? (
                          <span className={`badge ${Number(variance) <= 0 ? 'badge-emerald' : 'badge-amber'}`}>
                            {Number(variance) > 0 ? `+${variance}%` : `${variance}%`}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>₹{Number(quote.deliveryCharge || 0).toLocaleString('en-IN')}</td>
                      <td>
                        <b style={{ fontSize: '14px' }}>
                          ₹{Number(quote.totalAmount || quote.quotedQuantity * quote.unitPrice).toLocaleString('en-IN')}
                        </b>
                      </td>
                      <td>{quote.leadTime}</td>
                      <td>
                        {isBuyerOrAdmin ? (
                          quote.status === 'Awarded' ? (
                            <span className="badge badge-emerald" style={{ padding: '6px 12px' }}>
                              ✓ Contract Awarded
                            </span>
                          ) : isRfqClosed ? (
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Closed</span>
                          ) : (
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                className="btn btn-sm btn-emerald"
                                disabled={actionInProgress === quote.id}
                                onClick={() => handleAward(quote)}
                                title="Award contract & generate order"
                              >
                                <Sparkles size={13} /> Award
                              </button>
                              <button
                                className="btn btn-sm"
                                disabled={actionInProgress === quote.id || quote.status === 'Shortlisted'}
                                onClick={() => handleShortlist(quote.id)}
                              >
                                {quote.status === 'Shortlisted' ? 'Shortlisted' : 'Shortlist'}
                              </button>
                              <button
                                className="btn btn-sm btn-ghost"
                                onClick={() => handleOpenClarification(quote.sellerName)}
                                title="Message supplier"
                              >
                                <MessageSquare size={13} />
                              </button>
                            </div>
                          )
                        ) : (
                          !isRfqClosed && (
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => navigate('submit-quotation', { rfqId: rfq.id })}
                            >
                              Revise Bid
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* REQUIREMENTS & DYNAMIC AUDIT TIMELINE */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px', marginTop: '24px' }}>
        <div className="card card-pad">
          <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px' }}>Procurement Specifications</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Delivery Destination:</span>
              <div style={{ fontWeight: 600 }}>{rfq.deliveryLocation}</div>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Packaging Standard:</span>
              <div style={{ fontWeight: 600 }}>{rfq.packaging || 'Standard palletized industrial packaging'}</div>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Target Benchmark:</span>
              <div style={{ fontWeight: 600 }}>₹{rfq.targetPrice || 0}/{rfq.unit}</div>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Payment Terms:</span>
              <div style={{ fontWeight: 600 }}>{rfq.paymentTerms}</div>
            </div>
          </div>
          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border-light)', fontSize: '13px' }}>
            <span style={{ color: 'var(--text-muted)' }}>Technical Note:</span>
            <p style={{ marginTop: '4px' }}>{rfq.specs}</p>
          </div>
        </div>

        <div className="card card-pad">
          <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '12px' }}>Live Sourcing Activity Timeline</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
            {timelineEvents.map((ev, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: ev.color, flexShrink: 0 }} />
                <div>
                  <b>{ev.title}</b>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{ev.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showPdfModal && <RfqPdfModal rfq={rfq} onClose={() => setShowPdfModal(false)} />}
    </div>
  );
}
