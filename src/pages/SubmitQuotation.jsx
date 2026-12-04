import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  ArrowLeft,
  Send,
  Clock,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

export default function SubmitQuotation() {
  const { currentUser, selectedRfqId, navigate, showToast, triggerRefresh } = useApp();
  const [rfq, setRfq] = useState(null);
  const [existingQuote, setExistingQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [quoteForm, setQuoteForm] = useState({
    quotedQuantity: 15000,
    unitPrice: 108,
    currency: 'INR',
    leadTime: '5–7 days',
    deliveryCharge: 15000,
    deliveryTerms: 'Delivered to buyer location',
    paymentTerms: 'Net 30 days',
    validity: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    packaging: '25 kg bags on shrink-wrapped pallets',
    specsNote: 'Virgin injection grade MFI 8.0 guaranteed. Certificate of Analysis (COA) provided with every batch.',
    sellerNotes: 'Price includes transit insurance and loading. Ready for dispatch within 5 days of PO.',
  });

  useEffect(() => {
    if (currentUser) {
      loadRfq();
    } else {
      setLoading(false);
    }
  }, [selectedRfqId, currentUser]);

  const loadRfq = async () => {
    setLoading(true);
    try {
      const id = selectedRfqId || 'RFQ-1048';
      const data = await api.getRfqById(id);
      setRfq(data);
      if (data) {
        const myExisting = (data.quotations || [])[0] || null;
        setExistingQuote(myExisting);
        if (myExisting) {
          setQuoteForm({
            quotedQuantity: myExisting.quotedQuantity,
            unitPrice: myExisting.unitPrice,
            currency: myExisting.currency || 'INR',
            leadTime: myExisting.leadTime || '5–7 days',
            deliveryCharge: myExisting.deliveryCharge || 0,
            deliveryTerms: myExisting.deliveryTerms || 'Delivered to buyer location',
            paymentTerms: myExisting.paymentTerms || 'Net 30 days',
            validity: myExisting.validity || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
            packaging: myExisting.packaging || '25 kg bags on shrink-wrapped pallets',
            specsNote: myExisting.specsNote || '',
            sellerNotes: myExisting.sellerNotes || '',
          });
        } else {
          setQuoteForm((prev) => ({
            ...prev,
            quotedQuantity: data.quantity || 15000,
            unitPrice: data.targetPrice || 108,
          }));
        }
      }
    } catch (err) {
      showToast('Error loading RFQ: ' + err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser || (currentUser.role !== 'seller' && currentUser.role !== 'admin')) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2>Seller Account Required</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '8px', marginBottom: '20px' }}>
          Only authenticated Suppliers can submit commercial quotations on RFQs.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('login')}>
          Sign In as Seller
        </button>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setQuoteForm((prev) => ({ ...prev, [name]: value }));
  };

  const calculatedBase = Number(quoteForm.quotedQuantity || 0) * Number(quoteForm.unitPrice || 0);
  const calculatedTotal = calculatedBase + Number(quoteForm.deliveryCharge || 0);
  const isClosed = rfq && ['Awarded', 'Closed'].includes(rfq.status);

  const handleSubmitQuote = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.submitQuotation({
        rfqId: rfq.id,
        quotedQuantity: Number(quoteForm.quotedQuantity),
        unitPrice: Number(quoteForm.unitPrice),
        deliveryCharge: Number(quoteForm.deliveryCharge || 0),
        totalAmount: calculatedTotal,
        currency: quoteForm.currency,
        leadTime: quoteForm.leadTime,
        paymentTerms: quoteForm.paymentTerms,
        deliveryTerms: quoteForm.deliveryTerms,
        validity: quoteForm.validity,
        packaging: quoteForm.packaging,
        specsNote: quoteForm.specsNote,
        sellerNotes: quoteForm.sellerNotes,
      });

      triggerRefresh();
      showToast(
        existingQuote
          ? `Updated sealed quotation for ${rfq.id}!`
          : `Commercial quotation submitted for ${rfq.id}!`,
        'success'
      );
      navigate('rfq-details', { rfqId: rfq.id });
    } catch (err) {
      showToast('Failed to submit quote: ' + err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="container" style={{ textAlign: 'center', padding: '60px' }}>Loading RFQ context...</div>;
  }

  if (!rfq) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '60px' }}>
        <h2>RFQ not found</h2>
        <button className="btn btn-primary" onClick={() => navigate('seller')}>Back to Seller Hub</button>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('seller')}>
          <ArrowLeft size={16} /> Back to Seller Hub
        </button>
        <span style={{ color: 'var(--border-light)' }}>/</span>
        <span className="breadcrumb" style={{ margin: 0 }}>
          {rfq.id} / {existingQuote ? 'Revise Quotation' : 'Submit Quotation'}
        </span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            {existingQuote ? `Revise Commercial Quotation (${existingQuote.id})` : 'Submit Commercial Quotation'}
          </h1>
          <p className="page-subtitle">
            Bidding on {rfq.id} · {rfq.materialName} ({rfq.quantity.toLocaleString()} {rfq.unit})
          </p>
        </div>
        <span className="badge badge-blue">
          {existingQuote ? 'Updating Active Bid' : 'Sealed-Bid Tender'}
        </span>
      </div>

      {isClosed && (
        <div
          className="card card-pad"
          style={{ marginBottom: '20px', background: '#fef2f2', borderLeft: '4px solid #ef4444', display: 'flex', alignItems: 'center', gap: '12px' }}
        >
          <AlertTriangle size={20} color="#dc2626" />
          <span style={{ fontSize: '13.5px', color: '#991b1b', fontWeight: 700 }}>
            This RFQ is already {rfq.status} and is no longer accepting bids.
          </span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '28px' }}>
        <div className="card card-pad">
          <div
            style={{
              background: 'var(--primary-blue-light)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              fontSize: '13px',
              color: '#1553a5',
              marginBottom: '20px'
            }}
          >
            <b>Buyer Requirement ({rfq.buyerName}):</b> {rfq.quantity.toLocaleString()} {rfq.unit} of {rfq.materialName}.
            Destination: {rfq.deliveryLocation}. Target rate: ₹{rfq.targetPrice || 0}/{rfq.unit}. Terms: {rfq.paymentTerms}.
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 14px',
              background: 'var(--bg-subtle)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '20px',
              fontSize: '13px',
            }}
          >
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Authenticated Quoting Supplier:</span>{' '}
              <b>{currentUser.name}</b> ({currentUser.company || currentUser.name})
            </div>
            <span className={`badge ${currentUser.verified ? 'badge-emerald' : 'badge-amber'}`}>
              <ShieldCheck size={12} /> {currentUser.verified ? 'KYC Verified' : 'Pending KYC'}
            </span>
          </div>

          <form onSubmit={handleSubmitQuote}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Offered Quantity ({rfq.unit}) *</label>
                <input
                  type="number"
                  name="quotedQuantity"
                  min="1"
                  className="form-control"
                  value={quoteForm.quotedQuantity}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Unit Price (₹/{rfq.unit}) *</label>
                <input
                  type="number"
                  name="unitPrice"
                  min="0.1"
                  step="0.1"
                  className="form-control"
                  value={quoteForm.unitPrice}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Lead Time to Delivery *</label>
                <input
                  type="text"
                  name="leadTime"
                  className="form-control"
                  value={quoteForm.leadTime}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Delivery Freight Charges (₹)</label>
                <input
                  type="number"
                  name="deliveryCharge"
                  min="0"
                  className="form-control"
                  value={quoteForm.deliveryCharge}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Commercial Payment Terms *</label>
                <select
                  name="paymentTerms"
                  className="form-control"
                  value={quoteForm.paymentTerms}
                  onChange={handleChange}
                >
                  <option value="Net 30 days">Net 30 days</option>
                  <option value="Net 45 days">Net 45 days</option>
                  <option value="50% advance, balance Net 15">50% advance, balance Net 15</option>
                  <option value="100% Against Dispatch LC">100% Against Dispatch LC</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Delivery Incoterms</label>
                <select
                  name="deliveryTerms"
                  className="form-control"
                  value={quoteForm.deliveryTerms}
                  onChange={handleChange}
                >
                  <option value="Delivered to buyer location">Delivered to buyer location</option>
                  <option value="Ex-factory (Buyer arranges freight)">Ex-factory (Buyer arranges freight)</option>
                  <option value="FOB / Port delivery">FOB / Port delivery</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Quotation Validity Date</label>
                <input
                  type="date"
                  name="validity"
                  className="form-control"
                  value={quoteForm.validity}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Packaging & Palletizing Standard</label>
                <input
                  type="text"
                  name="packaging"
                  className="form-control"
                  value={quoteForm.packaging}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Technical Specification & Quality Confirmation</label>
              <textarea
                name="specsNote"
                rows="2"
                className="form-control"
                value={quoteForm.specsNote}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Seller Commercial Remarks</label>
              <textarea
                name="sellerNotes"
                rows="2"
                className="form-control"
                value={quoteForm.sellerNotes}
                onChange={handleChange}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <button type="button" className="btn btn-ghost" onClick={() => navigate('seller')}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting || isClosed}>
                <Send size={16} />
                {submitting ? 'Submitting to PostgreSQL...' : existingQuote ? 'Update Sealed Quotation' : 'Submit Sealed Quotation'}
              </button>
            </div>
          </form>
        </div>

        <aside className="card card-pad" style={{ height: 'fit-content' }}>
          <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '14px' }}>Quotation Financial Summary</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span>Material Base ({Number(quoteForm.quotedQuantity).toLocaleString()} {rfq.unit} @ ₹{quoteForm.unitPrice}):</span>
              <b>₹{calculatedBase.toLocaleString('en-IN')}</b>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span>Delivery & Transit Freight:</span>
              <b>₹{Number(quoteForm.deliveryCharge || 0).toLocaleString('en-IN')}</b>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: '12px',
                borderTop: '1px solid var(--border-light)',
                fontSize: '17px',
                fontWeight: 800,
                color: 'var(--primary-navy)'
              }}
            >
              <span>Total Contract Bid:</span>
              <span style={{ color: 'var(--primary-blue)' }}>₹{calculatedTotal.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div
            style={{
              background: 'var(--accent-amber-light)',
              borderRadius: 'var(--radius-md)',
              padding: '14px',
              fontSize: '12.5px',
              color: '#92400e',
              marginTop: '20px',
              display: 'flex',
              gap: '10px'
            }}
          >
            <Clock size={18} style={{ flexShrink: 0 }} />
            <div>
              <b>Sealed-Bid Confidentiality:</b> Deadline {rfq.deadline}. Rival suppliers cannot view your unit pricing or commercial terms.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
