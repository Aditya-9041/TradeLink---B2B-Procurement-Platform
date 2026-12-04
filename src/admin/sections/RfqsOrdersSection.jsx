import React, { useState } from 'react';
import { FileText, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { adminApi } from '../../services/adminApi';

export default function RfqsOrdersSection({ rfqs, quotations, orders, onRefresh, showToast }) {
  const [subTab, setSubTab] = useState('rfqs');
  const [busyId, setBusyId] = useState(null);

  const handleRfqStatus = async (id, status) => {
    setBusyId(id);
    try {
      await adminApi.updateRfqStatus(id, status);
      showToast(`RFQ ${id} marked as ${status}`, 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteRfq = async (id) => {
    if (!window.confirm(`Delete RFQ ${id} and its linked quotations?`)) return;
    setBusyId(id);
    try {
      await adminApi.deleteRfq(id);
      showToast(`Deleted RFQ ${id}`, 'info');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuoteStatus = async (id, status) => {
    setBusyId(id);
    try {
      await adminApi.updateQuotationStatus(id, status);
      showToast(`Quotation ${id} updated to ${status}`, 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  const handleOrderUpdate = async (id, updates, msg) => {
    setBusyId(id);
    try {
      await adminApi.updateOrder(id, updates);
      showToast(msg, 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '18px' }}>
        <button
          className={`btn ${subTab === 'rfqs' ? 'btn-primary' : ''}`}
          onClick={() => setSubTab('rfqs')}
        >
          <FileText size={15} /> RFQs & Sealed Quotations ({(rfqs || []).length} / {(quotations || []).length})
        </button>
        <button
          className={`btn ${subTab === 'orders' ? 'btn-primary' : ''}`}
          onClick={() => setSubTab('orders')}
        >
          <ShoppingBag size={15} /> Orders & Escrow Control ({(orders || []).length})
        </button>
      </div>

      {subTab === 'rfqs' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card card-pad">
            <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>All Sourcing RFQs</h2>
            <div className="table-container">
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>RFQ ID & Title</th>
                    <th>Buyer</th>
                    <th>Volume</th>
                    <th>Target Rate</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(rfqs || []).map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--primary-navy)' }}>{r.id} · {r.title}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{r.materialName} · {r.category}</div>
                      </td>
                      <td>{r.buyerName}</td>
                      <td>{Number(r.quantity).toLocaleString()} {r.unit}</td>
                      <td>₹{Number(r.targetPrice || 0).toLocaleString('en-IN')}/{r.unit}</td>
                      <td>
                        <select
                          className="form-control"
                          style={{ width: 'auto', padding: '5px 8px', fontSize: '12px', fontWeight: 700 }}
                          value={r.status}
                          disabled={busyId === r.id}
                          onChange={(e) => handleRfqStatus(r.id, e.target.value)}
                        >
                          <option value="Receiving responses">Receiving responses</option>
                          <option value="Under review">Under review</option>
                          <option value="Awarded">Awarded</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={busyId === r.id}
                          onClick={() => handleDeleteRfq(r.id)}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>Sealed Supplier Quotations</h2>
            <div className="table-container">
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>Quote ID</th>
                    <th>RFQ Ref</th>
                    <th>Supplier</th>
                    <th>Total Amount</th>
                    <th>Lead Time</th>
                    <th>Status Override</th>
                  </tr>
                </thead>
                <tbody>
                  {(quotations || []).map((q) => (
                    <tr key={q.id}>
                      <td><b>{q.id}</b></td>
                      <td><span className="badge badge-blue">{q.rfqId}</span></td>
                      <td>{q.sellerName}</td>
                      <td><b>₹{Number(q.totalAmount).toLocaleString('en-IN')}</b></td>
                      <td>{q.leadTime}</td>
                      <td>
                        <select
                          className="form-control"
                          style={{ width: 'auto', padding: '5px 8px', fontSize: '12px', fontWeight: 700 }}
                          value={q.status}
                          disabled={busyId === q.id}
                          onChange={(e) => handleQuoteStatus(q.id, e.target.value)}
                        >
                          <option value="Submitted">Submitted</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Awarded">Awarded</option>
                          <option value="Not selected">Not selected</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="card card-pad">
          <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '14px' }}>Purchase Orders & Escrow Oversight</h2>
          <div className="table-container">
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Material</th>
                  <th>Buyer ➔ Seller</th>
                  <th>Total Value</th>
                  <th>Fulfillment Stage</th>
                  <th>Escrow / Payment</th>
                </tr>
              </thead>
              <tbody>
                {(orders || []).map((o) => (
                  <tr key={o.id}>
                    <td>
                      <b>{o.orderNumber}</b>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ETA: {o.expectedDelivery}</div>
                    </td>
                    <td>{o.materialTitle}</td>
                    <td style={{ fontSize: '12.5px' }}>
                      <div><b>B:</b> {o.buyerName}</div>
                      <div style={{ color: 'var(--text-muted)' }}><b>S:</b> {o.sellerName}</div>
                    </td>
                    <td><b>₹{Number(o.totalAmount).toLocaleString('en-IN')}</b></td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <select
                          className="form-control"
                          style={{ width: 'auto', padding: '5px 8px', fontSize: '12px', fontWeight: 700 }}
                          value={o.status}
                          disabled={busyId === o.id}
                          onChange={(e) => handleOrderUpdate(o.id, { status: e.target.value }, `Order ${o.orderNumber} stage updated to ${e.target.value}`)}
                        >
                          <option value="Processing">Processing</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Disputed">Disputed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                        <Truck size={14} color="var(--primary-blue)" />
                      </div>
                    </td>
                    <td>
                      <select
                        className="form-control"
                        style={{ width: 'auto', padding: '5px 8px', fontSize: '12px' }}
                        value={o.paymentStatus || 'Payment Verified (Escrow)'}
                        disabled={busyId === o.id}
                        onChange={(e) => handleOrderUpdate(o.id, { paymentStatus: e.target.value }, `Order ${o.orderNumber} payment updated`)}
                      >
                        <option value="Payment Verified (Escrow)">Payment Verified (Escrow)</option>
                        <option value="50% Advance Paid">50% Advance Paid</option>
                        <option value="Settled (Escrow Released)">Settled (Escrow Released)</option>
                        <option value="On Hold (Dispute Audit)">On Hold (Dispute Audit)</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
