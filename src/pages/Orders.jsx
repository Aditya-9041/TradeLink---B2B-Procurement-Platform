import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  Truck,
  FileText,
  ChevronRight,
  ShieldCheck,
  X,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Star,
  MessageSquarePlus
} from 'lucide-react';

const FEEDBACK_TAGS = [
  'On-Time Delivery',
  'Spec Compliant',
  'Great Packaging',
  'Responsive Support',
  'Fair Pricing',
];

export default function Orders() {
  const { currentUser, role, navigate, showToast, refreshTrigger, triggerRefresh, platformSettings } = useApp();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');

  // Seller feedback state (on Delivered purchases)
  const [feedbackMap, setFeedbackMap] = useState({});
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [fbRating, setFbRating] = useState(5);
  const [fbTitle, setFbTitle] = useState('');
  const [fbComment, setFbComment] = useState('');
  const [fbTags, setFbTags] = useState(['On-Time Delivery']);

  // Seller dispatch metadata
  const [carrier, setCarrier] = useState('VRL Logistics');
  const [trackingNumber, setTrackingNumber] = useState('');

  const effectiveRole = currentUser?.role || role;
  const isSeller = effectiveRole === 'seller';
  const isBuyer = effectiveRole === 'buyer';
  const isAdmin = effectiveRole === 'admin';

  useEffect(() => {
    if (currentUser) {
      loadOrders();
    } else {
      setLoading(false);
    }
  }, [refreshTrigger, currentUser]);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const [data, fbList] = await Promise.all([
        api.getOrders(),
        isBuyer ? api.getFeedbacks({ mine: true }).catch(() => []) : api.getFeedbacks().catch(() => []),
      ]);
      setOrders(data || []);
      const map = {};
      (fbList || []).forEach((fb) => {
        if (fb.orderId) map[fb.orderId] = fb;
      });
      setFeedbackMap(map);
      if (data && data.length > 0) {
        setSelectedOrder((prev) => {
          if (!prev) return data[0];
          return data.find((o) => o.id === prev.id) || data[0];
        });
      } else {
        setSelectedOrder(null);
      }
    } catch (err) {
      showToast('Error loading orders: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2>Authentication Required</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '8px', marginBottom: '20px' }}>
          Sign in as a Buyer or Seller to view and manage your orders.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('login')}>
          Sign In
        </button>
      </div>
    );
  }

  const handleAdvanceStatus = async (orderId, payload = {}) => {
    setBusy(true);
    try {
      const res = await api.advanceOrderStatus(orderId, payload);
      triggerRefresh();
      setSelectedOrder(res.order);
      setTrackingNumber('');
      if (res.order.status === 'Delivered' && isBuyer) {
        showToast(`Order ${res.order.orderNumber} delivered & Escrow released! You can now give feedback to ${res.order.sellerName}.`, 'success');
      } else {
        showToast(`Order ${res.order.orderNumber} updated to ${res.order.status}!`, 'success');
      }
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const handleRaiseDispute = async (e) => {
    e.preventDefault();
    if (!disputeReason.trim()) return;
    setBusy(true);
    try {
      const res = await api.disputeOrder(selectedOrder.id, disputeReason);
      triggerRefresh();
      setSelectedOrder(res.order);
      setDisputeReason('');
      setShowDisputeModal(false);
      showToast(`Dispute logged for ${res.order.orderNumber}. Escrow placed on hold & Admin notified.`, 'info');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const toggleFeedbackTag = (tag) => {
    setFbTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const openFeedbackModal = () => {
    setFbRating(5);
    setFbTitle('');
    setFbComment('');
    setFbTags(['On-Time Delivery']);
    setShowFeedbackModal(true);
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!selectedOrder || !fbComment.trim()) return;
    setBusy(true);
    try {
      const created = await api.submitFeedback({
        orderId: selectedOrder.id,
        rating: fbRating,
        title: fbTitle.trim() || `${selectedOrder.sellerName} Purchase Feedback`,
        comment: fbComment.trim(),
        tags: fbTags,
      });
      setFeedbackMap((prev) => ({ ...prev, [selectedOrder.id]: created }));
      setShowFeedbackModal(false);
      triggerRefresh();
      showToast(`Thank you! Feedback submitted for ${selectedOrder.sellerName} and sent for Admin review.`, 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

  const gstRate = platformSettings?.gstRatePercent ?? 18;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <div className="breadcrumb">
            {isSeller ? 'Seller Workspace / Sales Orders & Dispatch' : 'Buyer Workspace / Purchase Orders & Escrow'}
          </div>
          <h1 className="page-title">
            {isSeller ? 'Incoming Sales Orders & Dispatch Desk' : 'Enterprise Purchase Orders'}
          </h1>
          <p className="page-subtitle">
            {isSeller
              ? 'Confirm purchase orders, execute quality checks, submit carrier tracking IDs, and track Escrow release.'
              : 'Track direct spot orders and awarded RFQ contracts through QC, dispatch, and Escrow-protected receipt confirmation.'}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="card card-pad" style={{ textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>
          Loading orders from PostgreSQL...
        </div>
      ) : orders.length === 0 ? (
        <div className="card card-pad" style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <h3>No orders found for {currentUser.company || currentUser.name}</h3>
          <p style={{ marginTop: '6px', marginBottom: '18px' }}>
            {isSeller
              ? 'Orders appear here once buyers purchase your materials or award your RFQ quotations.'
              : 'Place a spot order in the Marketplace or award an RFQ quotation to generate a Purchase Order.'}
          </p>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => navigate(isSeller ? 'seller' : 'marketplace')}
          >
            {isSeller ? 'View Open RFQ Leads' : 'Browse Marketplace'}
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '28px' }}>
          {/* ORDERS TABLE */}
          <div className="card card-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800 }}>
                {isSeller ? 'Sales Orders Queue' : 'Purchase Orders List'}
              </h3>
              <span className="badge badge-blue">{orders.length} Total</span>
            </div>

            <div className="table-container">
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>Order Code</th>
                    <th>Material & {isSeller ? 'Buyer' : 'Supplier'}</th>
                    <th>Quantity</th>
                    <th>Total Amount</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const isSelected = selectedOrder?.id === order.id;
                    return (
                      <tr
                        key={order.id}
                        onClick={() => setSelectedOrder(order)}
                        style={{
                          cursor: 'pointer',
                          background: isSelected ? 'var(--primary-blue-light)' : 'inherit'
                        }}
                      >
                        <td>
                          <b style={{ color: 'var(--primary-blue)' }}>{order.orderNumber}</b>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {new Date(order.placedAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{order.materialTitle}</div>
                          <small style={{ color: 'var(--text-muted)' }}>
                            {isSeller ? order.buyerName : order.sellerName}
                          </small>
                        </td>
                        <td>{order.quantity?.toLocaleString()} {order.unit}</td>
                        <td><b>₹{Number(order.totalAmount).toLocaleString('en-IN')}</b></td>
                        <td>
                          <span
                            className={`badge ${
                              order.status === 'Delivered'
                                ? 'badge-emerald'
                                : order.status === 'Dispatched'
                                ? 'badge-amber'
                                : order.status === 'Disputed' || order.status === 'Cancelled'
                                ? 'badge-rose'
                                : 'badge-blue'
                            }`}
                          >
                            {order.status}
                          </span>
                          {order.status === 'Delivered' && feedbackMap[order.id] && (
                            <div style={{ fontSize: '11px', fontWeight: 700, color: '#b45309', marginTop: '3px' }}>
                              ★ {feedbackMap[order.id].rating}/5 Rated
                            </div>
                          )}
                          {order.status === 'Delivered' && isBuyer && !feedbackMap[order.id] && (
                            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--primary-blue)', marginTop: '3px' }}>
                              Review Pending
                            </div>
                          )}
                        </td>
                        <td><ChevronRight size={16} color="var(--text-muted)" /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ORDER DETAILS & ROLE-BASED WORKFLOW */}
          {selectedOrder && (
            <div className="card card-pad" style={{ height: 'fit-content' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px', gap: '10px' }}>
                <div>
                  <span
                    className={`badge ${
                      selectedOrder.status === 'Delivered'
                        ? 'badge-emerald'
                        : selectedOrder.status === 'Disputed'
                        ? 'badge-rose'
                        : 'badge-blue'
                    }`}
                    style={{ marginBottom: '6px' }}
                  >
                    {selectedOrder.status}
                  </span>
                  <h3 style={{ fontSize: '20px', fontWeight: 800 }}>{selectedOrder.orderNumber}</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{selectedOrder.materialTitle}</p>
                </div>
                <button className="btn btn-sm btn-outline-primary" onClick={() => setShowInvoice(true)}>
                  <FileText size={14} /> Proforma Invoice
                </button>
              </div>

              {/* TRACKING STEPPER */}
              <h4 style={{ fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Fulfillment Journey
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', paddingLeft: '12px', marginBottom: '22px' }}>
                <div
                  style={{
                    position: 'absolute',
                    left: '20px',
                    top: '10px',
                    bottom: '10px',
                    width: '2px',
                    background: 'var(--border-light)',
                    zIndex: 1
                  }}
                />
                {selectedOrder.trackingSteps?.map((step, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '14px', zIndex: 2 }}>
                    <div
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: step.completed ? 'var(--accent-emerald)' : 'white',
                        border: `2px solid ${step.completed ? 'var(--accent-emerald)' : 'var(--border-light)'}`,
                        display: 'grid',
                        placeItems: 'center',
                        color: 'white',
                        fontSize: '11px',
                        fontWeight: 800
                      }}
                    >
                      {step.completed ? '✓' : ''}
                    </div>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: step.completed ? 700 : 500, color: step.completed ? 'var(--text-main)' : 'var(--text-muted)' }}>
                        {step.label}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{step.date}</div>
                    </div>
                  </div>
                ))}
              </div>

              {selectedOrder.carrier && (
                <div style={{ fontSize: '12.5px', background: '#f8fafc', padding: '10px 12px', borderRadius: 'var(--radius-sm)', marginBottom: '16px', border: '1px solid var(--border-light)' }}>
                  <b>Logistics Carrier:</b> {selectedOrder.carrier} · <b>Waybill:</b> <code>{selectedOrder.trackingNumber}</code>
                </div>
              )}

              {selectedOrder.status === 'Disputed' && (
                <div style={{ fontSize: '12.5px', background: 'var(--accent-rose-light)', color: 'var(--accent-rose)', padding: '12px', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontWeight: 600 }}>
                  <b>Dispute Active:</b> {selectedOrder.disputeReason || 'Escalated to Admin Moderation Queue'}
                </div>
              )}

              {/* ROLE-SPECIFIC ACTION BOX */}
              {selectedOrder.status !== 'Delivered' && selectedOrder.status !== 'Disputed' && selectedOrder.status !== 'Cancelled' && (
                <div style={{ background: 'var(--bg-subtle)', padding: '14px', borderRadius: 'var(--radius-md)', marginBottom: '18px' }}>
                  {(isSeller || isAdmin) && selectedOrder.status === 'Processing' && (
                    <>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px' }}>
                        SELLER FULFILLMENT ACTION:
                      </div>
                      <button
                        className="btn btn-sm btn-primary"
                        style={{ width: '100%' }}
                        disabled={busy}
                        onClick={() => handleAdvanceStatus(selectedOrder.id)}
                      >
                        <CheckCircle2 size={14} /> Confirm Order & Begin QC
                      </button>
                    </>
                  )}

                  {(isSeller || isAdmin) && selectedOrder.status === 'Confirmed' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
                        SELLER DISPATCH DETAILS:
                      </div>
                      <input
                        className="form-control"
                        style={{ fontSize: '12.5px', padding: '7px 10px' }}
                        placeholder="Carrier (e.g. VRL Logistics / Safexpress)"
                        value={carrier}
                        onChange={(e) => setCarrier(e.target.value)}
                      />
                      <input
                        className="form-control"
                        style={{ fontSize: '12.5px', padding: '7px 10px' }}
                        placeholder="Waybill / LR Number (optional)"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                      />
                      <button
                        className="btn btn-sm btn-primary"
                        style={{ width: '100%' }}
                        disabled={busy}
                        onClick={() => handleAdvanceStatus(selectedOrder.id, { carrier, trackingNumber })}
                      >
                        <Truck size={14} /> Dispatch Shipment
                      </button>
                    </div>
                  )}

                  {isBuyer && (selectedOrder.status === 'Processing' || selectedOrder.status === 'Confirmed') && (
                    <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      <b>Awaiting Supplier Dispatch:</b> {selectedOrder.sellerName} is processing QC and preparing shipment.
                    </div>
                  )}

                  {isSeller && selectedOrder.status === 'Dispatched' && (
                    <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                      <b>Shipment In Transit:</b> Escrow releases automatically once {selectedOrder.buyerName} confirms receipt.
                    </div>
                  )}

                  {(isBuyer || isAdmin) && selectedOrder.status === 'Dispatched' && (
                    <>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px' }}>
                        BUYER RECEIPT & ESCROW RELEASE:
                      </div>
                      <button
                        className="btn btn-sm btn-emerald"
                        style={{ width: '100%' }}
                        disabled={busy}
                        onClick={() => handleAdvanceStatus(selectedOrder.id)}
                      >
                        <CheckCircle2 size={14} /> Confirm Delivery & Release Escrow
                      </button>
                    </>
                  )}

                  {isBuyer && (
                    <button
                      className="btn btn-sm btn-ghost"
                      style={{ width: '100%', marginTop: '8px', color: 'var(--accent-rose)' }}
                      onClick={() => setShowDisputeModal(true)}
                    >
                      <AlertTriangle size={13} /> Report Quality / Transit Issue (Hold Escrow)
                    </button>
                  )}
                </div>
              )}

              {/* ORDER FINANCIAL SUMMARY */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', paddingTop: '14px', borderTop: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Manufacturer:</span>
                  <b>{selectedOrder.sellerName}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Buyer Entity:</span>
                  <b>{selectedOrder.buyerName}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Volume:</span>
                  <b>{selectedOrder.quantity?.toLocaleString()} {selectedOrder.unit} @ ₹{selectedOrder.unitPrice}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Destination:</span>
                  <span style={{ textAlign: 'right', maxWidth: '210px' }}>{selectedOrder.deliveryAddress}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', fontWeight: 800, color: 'var(--primary-navy)', paddingTop: '8px', borderTop: '1px solid var(--border-light)' }}>
                  <span>Total Invoiced:</span>
                  <span style={{ color: 'var(--primary-blue)' }}>₹{Number(selectedOrder.totalAmount).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div
                style={{
                  marginTop: '16px',
                  background: selectedOrder.status === 'Disputed' ? 'var(--accent-rose-light)' : 'var(--accent-emerald-light)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '12px',
                  color: selectedOrder.status === 'Disputed' ? 'var(--accent-rose)' : 'var(--accent-emerald)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <ShieldCheck size={16} />
                <span>{selectedOrder.paymentStatus}</span>
              </div>

              {/* COMPLETED PURCHASE -> SELLER FEEDBACK SECTION */}
              {selectedOrder.status === 'Delivered' && (
                <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
                  {feedbackMap[selectedOrder.id] ? (
                    <div style={{ background: '#f8fafc', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--primary-navy)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Star size={15} fill="#f59e0b" color="#f59e0b" />
                          Buyer Feedback ({feedbackMap[selectedOrder.id].rating}/5)
                        </div>
                        <span
                          className={`badge ${
                            feedbackMap[selectedOrder.id].status === 'Approved'
                              ? 'badge-emerald'
                              : feedbackMap[selectedOrder.id].status === 'Flagged'
                              ? 'badge-rose'
                              : 'badge-amber'
                          }`}
                        >
                          {feedbackMap[selectedOrder.id].status}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '2px', marginBottom: '6px' }}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={14}
                            fill={n <= feedbackMap[selectedOrder.id].rating ? '#f59e0b' : 'none'}
                            color={n <= feedbackMap[selectedOrder.id].rating ? '#f59e0b' : '#cbd5e1'}
                          />
                        ))}
                      </div>

                      {feedbackMap[selectedOrder.id].title && (
                        <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '4px' }}>
                          {feedbackMap[selectedOrder.id].title}
                        </div>
                      )}
                      <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {feedbackMap[selectedOrder.id].comment}
                      </p>

                      {feedbackMap[selectedOrder.id].tags?.length > 0 && (
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                          {feedbackMap[selectedOrder.id].tags.map((tag) => (
                            <span key={tag} className="badge badge-blue" style={{ fontSize: '10.5px' }}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {feedbackMap[selectedOrder.id].adminNote && (
                        <div style={{ marginTop: '8px', padding: '7px 10px', background: '#ffffff', borderRadius: 'var(--radius-sm)', fontSize: '11.5px', color: 'var(--text-muted)', border: '1px solid var(--border-light)' }}>
                          <b>Admin Review Note:</b> {feedbackMap[selectedOrder.id].adminNote}
                        </div>
                      )}
                    </div>
                  ) : isBuyer ? (
                    <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 'var(--radius-md)', padding: '14px' }}>
                      <div style={{ fontWeight: 800, fontSize: '13.5px', color: '#92400e', marginBottom: '4px' }}>
                        Purchase Completed — Share Your Feedback
                      </div>
                      <p style={{ fontSize: '12px', color: '#b45309', marginBottom: '12px' }}>
                        Rate <strong>{selectedOrder.sellerName}</strong> on delivery speed, material compliance, and packaging to help other buyers.
                      </p>
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%' }}
                        onClick={openFeedbackModal}
                      >
                        <MessageSquarePlus size={14} /> Give Feedback to {selectedOrder.sellerName}
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* GIVE SELLER FEEDBACK MODAL */}
      {showFeedbackModal && selectedOrder && (
        <div className="modal-backdrop" onClick={() => setShowFeedbackModal(false)}>
          <div className="modal-dialog" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Rate Seller — {selectedOrder.sellerName}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowFeedbackModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitFeedback}>
              <div className="modal-body">
                <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 'var(--radius-sm)', fontSize: '12px', marginBottom: '14px', border: '1px solid var(--border-light)' }}>
                  <b>Order:</b> {selectedOrder.orderNumber} · <b>Material:</b> {selectedOrder.materialTitle}
                </div>

                <div className="form-group">
                  <label className="form-label">Overall Seller Rating *</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFbRating(star)}
                        aria-label={`Rate ${star} out of 5`}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '4px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Star
                          size={26}
                          fill={star <= fbRating ? '#f59e0b' : 'none'}
                          color={star <= fbRating ? '#f59e0b' : '#cbd5e1'}
                        />
                      </button>
                    ))}
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary-navy)', marginLeft: '6px' }}>
                      {fbRating} / 5
                    </span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Review Headline</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Verified COA compliance & timely delivery"
                    value={fbTitle}
                    onChange={(e) => setFbTitle(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Highlights (Select any)</label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {FEEDBACK_TAGS.map((tag) => {
                      const active = fbTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleFeedbackTag(tag)}
                          className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                          style={{ fontSize: '11.5px', padding: '5px 10px' }}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Detailed Purchase Review *</label>
                  <textarea
                    rows="3"
                    required
                    className="form-control"
                    placeholder="Share material quality, batch test accuracy, packaging, and dispatch experience..."
                    value={fbComment}
                    onChange={(e) => setFbComment(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowFeedbackModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  <Star size={14} /> {busy ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DISPUTE MODAL */}
      {showDisputeModal && selectedOrder && (
        <div className="modal-backdrop" onClick={() => setShowDisputeModal(false)}>
          <div className="modal-dialog" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Raise Escrow Dispute — {selectedOrder.orderNumber}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowDisputeModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleRaiseDispute}>
              <div className="modal-body">
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                  Raising a dispute freezes Escrow settlement and automatically escalates this order to the Admin Moderation Queue.
                </p>
                <div className="form-group">
                  <label className="form-label">Discrepancy / Quality Issue Description *</label>
                  <textarea
                    rows="3"
                    required
                    className="form-control"
                    placeholder="e.g. Delayed dispatch beyond agreed deadline / COA moisture spec mismatch..."
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowDisputeModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger" disabled={busy}>
                  {busy ? 'Submitting...' : 'Hold Escrow & Escalate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROFORMA INVOICE MODAL */}
      {showInvoice && selectedOrder && (
        <div className="modal-backdrop" onClick={() => setShowInvoice(false)}>
          <div className="modal-dialog" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header no-print">
              <h3 className="modal-title">Commercial Proforma Invoice</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowInvoice(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ background: '#ffffff', color: '#000', padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #091322', paddingBottom: '16px', marginBottom: '24px' }}>
                <div>
                  <h2 style={{ fontSize: '24px', fontWeight: 800 }}>TRADELINK B2B</h2>
                  <p style={{ fontSize: '11px', color: '#64748b' }}>Digital Procurement Exchange</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 800 }}>PROFORMA INVOICE</h3>
                  <p style={{ fontSize: '12px' }}><b>No:</b> INV-{selectedOrder.orderNumber}</p>
                  <p style={{ fontSize: '12px' }}><b>Date:</b> {new Date(selectedOrder.placedAt).toLocaleDateString()}</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px', fontSize: '12px' }}>
                <div>
                  <h4 style={{ textTransform: 'uppercase', color: '#64748b', marginBottom: '4px' }}>Seller / Consignor:</h4>
                  <b>{selectedOrder.sellerName}</b>
                  <div>Verified Manufacturing Facility</div>
                </div>
                <div>
                  <h4 style={{ textTransform: 'uppercase', color: '#64748b', marginBottom: '4px' }}>Buyer / Consignee:</h4>
                  <b>{selectedOrder.buyerName}</b>
                  <div>{selectedOrder.deliveryAddress}</div>
                </div>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', marginBottom: '20px' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                    <th style={{ padding: '8px', textAlign: 'left' }}>Item Description</th>
                    <th style={{ padding: '8px', textAlign: 'right' }}>Qty</th>
                    <th style={{ padding: '8px', textAlign: 'right' }}>Rate (₹)</th>
                    <th style={{ padding: '8px', textAlign: 'right' }}>Base (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '10px 8px' }}><b>{selectedOrder.materialTitle}</b></td>
                    <td style={{ padding: '10px 8px', textAlign: 'right' }}>{selectedOrder.quantity?.toLocaleString()} {selectedOrder.unit}</td>
                    <td style={{ padding: '10px 8px', textAlign: 'right' }}>₹{selectedOrder.unitPrice}</td>
                    <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                      ₹{(selectedOrder.quantity * selectedOrder.unitPrice).toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: '13px' }}>
                <div style={{ width: '260px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {selectedOrder.gstAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                      <span>GST ({gstRate}%):</span>
                      <span>₹{Number(selectedOrder.gstAmount).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {selectedOrder.freightAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                      <span>Freight & Logistics:</span>
                      <span>₹{Number(selectedOrder.freightAmount).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #cbd5e1', paddingTop: '6px' }}>
                    <span>Total Invoiced:</span>
                    <b>₹{Number(selectedOrder.totalAmount).toLocaleString('en-IN')}</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a', fontWeight: 700 }}>
                    <span>Payment / Escrow:</span>
                    <span>{selectedOrder.paymentStatus}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer no-print">
              <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
