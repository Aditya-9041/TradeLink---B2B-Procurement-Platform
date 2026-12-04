import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import RfqPdfModal from '../components/RfqPdfModal';
import {
  CheckCircle2,
  FileCheck,
  ShieldCheck,
  Send,
  Download,
  FileText,
  AlertTriangle
} from 'lucide-react';

export default function CreateRfq() {
  const {
    currentUser,
    navigate,
    showToast,
    triggerRefresh,
    rfqDraft,
    setRfqDraft,
    platformSettings
  } = useApp();

  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const defaultDeadline = new Date(Date.now() + 21 * 86400000).toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    title: rfqDraft?.title || 'HDPE Granules for Injection Moulding',
    materialName: rfqDraft?.materialName || 'HDPE Granules',
    category: rfqDraft?.category || 'Polymers',
    quantity: rfqDraft?.quantity || 15000,
    unit: rfqDraft?.unit || 'kg',
    grade: rfqDraft?.grade || 'Injection Grade (MFI 7.5–8.5)',
    specs: 'Virgin material, MFI between 7.5 to 8.5. Certificate of Analysis (COA) required. No regrind acceptable.',
    substitutes: 'High grade PP copolymer acceptable if MFI matches',
    deliveryLocation: currentUser?.location || 'Industrial Area Phase VII, Ludhiana, Punjab - 141010',
    deadline: defaultDeadline,
    packaging: '25 kg moisture-proof multiwall bags',
    targetPrice: rfqDraft?.targetPrice || 105,
    currency: 'INR',
    paymentTerms: 'Net 30 days after inspection',
    complianceNeeded: 'Manufacturer Test Certificate (MTC) and NABL Lab Report',
  });

  useEffect(() => {
    if (rfqDraft) {
      setFormData((prev) => ({
        ...prev,
        ...rfqDraft,
      }));
    }
  }, [rfqDraft]);

  const [publishedRfq, setPublishedRfq] = useState(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  if (!currentUser || (currentUser.role !== 'buyer' && currentUser.role !== 'admin')) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2>Buyer Account Required</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '8px', marginBottom: '20px' }}>
          Only Enterprise Buyers can publish sourcing Requests for Quotation.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('login')}>
          Sign In as Buyer
        </button>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const goToStep = (targetStep) => {
    if (targetStep > 1 && (!formData.title.trim() || !formData.materialName.trim())) {
      showToast('Please enter RFQ title and material name', 'danger');
      return;
    }
    if (targetStep > 2 && (!formData.quantity || Number(formData.quantity) <= 0 || !formData.deliveryLocation.trim())) {
      showToast('Please specify a valid positive quantity and delivery location', 'danger');
      return;
    }
    setCurrentStep(targetStep);
  };

  const handlePublish = async () => {
    setSubmitting(true);
    try {
      const created = await api.createRfq({
        ...formData,
        quantity: Number(formData.quantity),
        targetPrice: Number(formData.targetPrice || 0),
      });
      setRfqDraft(null);
      triggerRefresh();
      setPublishedRfq(created);
      setShowSuccessModal(true);
      showToast(`RFQ ${created.id} published to PostgreSQL & distributed to suppliers!`, 'success');
    } catch (err) {
      showToast('Failed to publish RFQ: ' + err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const kycBlocked = platformSettings?.requireKycForRfqs && !currentUser.verified && currentUser.role !== 'admin';

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <div className="breadcrumb">Buyer Workspace / RFQs / New Sourcing Request</div>
          <h1 className="page-title">Create Sourcing Request (RFQ)</h1>
          <p className="page-subtitle">
            Configure technical parameters, volumes, and commercial terms for sealed-bid competitive quotations.
          </p>
        </div>
      </div>

      {kycBlocked && (
        <div
          className="card card-pad"
          style={{ marginBottom: '20px', background: '#fef2f2', borderLeft: '4px solid #ef4444', display: 'flex', alignItems: 'center', gap: '12px' }}
        >
          <AlertTriangle size={20} color="#dc2626" />
          <div style={{ fontSize: '13px', color: '#991b1b' }}>
            <b>KYC Verification Required:</b> Your account ({currentUser.email}) is pending KYC approval. An Admin must verify your KYC in the Admin Portal before publishing this RFQ.
          </div>
        </div>
      )}

      {/* STEPPER NAV */}
      <div className="stepper-nav">
        <div
          className={`stepper-item ${currentStep === 1 ? 'active' : currentStep > 1 ? 'completed' : ''}`}
          onClick={() => goToStep(1)}
        >
          <div className="stepper-num">{currentStep > 1 ? '✓' : '1'}</div>
          <span>1. Material Requirement</span>
        </div>

        <div
          className={`stepper-item ${currentStep === 2 ? 'active' : currentStep > 2 ? 'completed' : ''}`}
          onClick={() => goToStep(2)}
        >
          <div className="stepper-num">{currentStep > 2 ? '✓' : '2'}</div>
          <span>2. Delivery & Quantity</span>
        </div>

        <div
          className={`stepper-item ${currentStep === 3 ? 'active' : currentStep > 3 ? 'completed' : ''}`}
          onClick={() => goToStep(3)}
        >
          <div className="stepper-num">{currentStep > 3 ? '✓' : '3'}</div>
          <span>3. Commercial Terms</span>
        </div>

        <div
          className={`stepper-item ${currentStep === 4 ? 'active' : ''}`}
          onClick={() => goToStep(4)}
        >
          <div className="stepper-num">4</div>
          <span>4. Review & Publish</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '28px' }}>
        <div className="card card-pad">
          {currentStep === 1 && (
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '18px' }}>
                Step 1: Material Requirement
              </h2>

              <div className="form-group">
                <label className="form-label">RFQ Title *</label>
                <input
                  type="text"
                  name="title"
                  className="form-control"
                  value={formData.title}
                  onChange={handleChange}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Material Name *</label>
                  <input
                    type="text"
                    name="materialName"
                    className="form-control"
                    value={formData.materialName}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Sector Category *</label>
                  <select
                    name="category"
                    className="form-control"
                    value={formData.category}
                    onChange={handleChange}
                  >
                    <option value="Polymers">Polymers & Resins</option>
                    <option value="Metals">Metals & Alloys</option>
                    <option value="Chemicals">Industrial Chemicals</option>
                    <option value="Construction">Construction Materials</option>
                    <option value="Textiles">Textiles & Fibers</option>
                    <option value="Paper & Packaging">Paper & Packaging</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Grade / Quality Class</label>
                <input
                  type="text"
                  name="grade"
                  className="form-control"
                  value={formData.grade}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Technical Specifications & Standards</label>
                <textarea
                  name="specs"
                  rows="3"
                  className="form-control"
                  value={formData.specs}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Acceptable Substitutes or Equivalent Grades</label>
                <textarea
                  name="substitutes"
                  rows="2"
                  className="form-control"
                  value={formData.substitutes}
                  onChange={handleChange}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button className="btn btn-primary" onClick={() => goToStep(2)}>
                  Continue to Delivery & Logistics →
                </button>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '18px' }}>
                Step 2: Quantity & Logistics
              </h2>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Required Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    name="quantity"
                    className="form-control"
                    value={formData.quantity}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Unit of Measure *</label>
                  <select
                    name="unit"
                    className="form-control"
                    value={formData.unit}
                    onChange={handleChange}
                  >
                    <option value="kg">kg (Kilograms)</option>
                    <option value="tonnes">Tonnes (Metric Tons)</option>
                    <option value="L">Litres (L)</option>
                    <option value="bag">Bags (50 kg)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Delivery Destination (Pincode / Location) *</label>
                <input
                  type="text"
                  name="deliveryLocation"
                  className="form-control"
                  value={formData.deliveryLocation}
                  onChange={handleChange}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Response Deadline *</label>
                  <input
                    type="date"
                    name="deadline"
                    className="form-control"
                    value={formData.deadline}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Packaging Requirement</label>
                  <input
                    type="text"
                    name="packaging"
                    className="form-control"
                    value={formData.packaging}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                <button className="btn" onClick={() => setCurrentStep(1)}>
                  ← Back to Specs
                </button>
                <button className="btn btn-primary" onClick={() => goToStep(3)}>
                  Continue to Commercial Terms →
                </button>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '18px' }}>
                Step 3: Commercial Terms & Compliance
              </h2>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Target Unit Price (₹ / {formData.unit})</label>
                  <input
                    type="number"
                    name="targetPrice"
                    className="form-control"
                    value={formData.targetPrice}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Preferred Payment Terms *</label>
                  <select
                    name="paymentTerms"
                    className="form-control"
                    value={formData.paymentTerms}
                    onChange={handleChange}
                  >
                    <option value="Net 30 days after inspection">Net 30 days after inspection</option>
                    <option value="Net 45 days after inspection">Net 45 days after inspection</option>
                    <option value="50% Advance + 50% on Delivery">50% Advance + 50% on Delivery</option>
                    <option value="100% Against Dispatch Documents">100% Against Dispatch Documents</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Testing & Inspection Certificates Required</label>
                <input
                  type="text"
                  name="complianceNeeded"
                  className="form-control"
                  value={formData.complianceNeeded}
                  onChange={handleChange}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                <button className="btn" onClick={() => setCurrentStep(2)}>
                  ← Back to Delivery
                </button>
                <button className="btn btn-primary" onClick={() => goToStep(4)}>
                  Review & Publish RFQ →
                </button>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '18px' }}>
                Step 4: Review Sourcing Dossier
              </h2>

              <div
                style={{
                  background: 'var(--bg-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '20px',
                  marginBottom: '20px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <span className="badge badge-blue">{formData.category}</span>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary-blue)' }}>
                    Target: ₹{formData.targetPrice}/{formData.unit}
                  </span>
                </div>

                <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary-navy)', marginBottom: '8px' }}>
                  {formData.title}
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13.5px', marginTop: '14px' }}>
                  <div><span style={{ color: 'var(--text-muted)' }}>Procuring Buyer:</span> <b>{currentUser.company || currentUser.name}</b></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Material:</span> <b>{formData.materialName}</b></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Required Volume:</span> <b>{Number(formData.quantity).toLocaleString()} {formData.unit}</b></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Quality Grade:</span> <b>{formData.grade}</b></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Destination:</span> <b>{formData.deliveryLocation}</b></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Response Deadline:</span> <b>{formData.deadline}</b></div>
                </div>

                <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border-light)', fontSize: '13px' }}>
                  <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Technical Parameters:</div>
                  <p>{formData.specs}</p>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                <button className="btn" onClick={() => setCurrentStep(3)}>
                  ← Edit Terms
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handlePublish}
                  disabled={submitting || kycBlocked || platformSettings?.maintenanceMode}
                >
                  <Send size={16} /> {submitting ? 'Saving to PostgreSQL...' : 'Publish Sourcing Request'}
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="card card-pad" style={{ height: 'fit-content' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 800, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileCheck size={18} color="var(--primary-blue)" /> RFQ Summary Dossier
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '18px' }}>
            Publishing as <b>{currentUser.company || currentUser.name}</b> ({currentUser.email}).
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Material:</span>
              <b>{formData.materialName || 'Not specified'}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Quantity:</span>
              <b>{formData.quantity ? `${Number(formData.quantity).toLocaleString()} ${formData.unit}` : 'Not set'}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Target Budget:</span>
              <b>{formData.targetPrice ? `₹${(formData.targetPrice * formData.quantity).toLocaleString('en-IN')}` : 'Open'}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Tender Mode:</span>
              <span className="badge badge-emerald">Confidential Sealed-Bid</span>
            </div>
          </div>

          <div
            style={{
              background: 'var(--primary-blue-light)',
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              fontSize: '12.5px',
              color: 'var(--primary-blue)',
              marginTop: '20px',
              display: 'flex',
              gap: '10px'
            }}
          >
            <ShieldCheck size={18} style={{ flexShrink: 0 }} />
            <div>
              <b>Sealed-Bid Guarantee:</b> Sellers can only see their own bid. Only you can compare all quotations side-by-side.
            </div>
          </div>
        </aside>
      </div>

      {showSuccessModal && publishedRfq && (
        <div className="modal-backdrop">
          <div className="modal-dialog" style={{ maxWidth: '540px', textAlign: 'center', padding: '36px 28px' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'var(--accent-emerald-light)',
                color: 'var(--accent-emerald)',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 18px',
              }}
            >
              <CheckCircle2 size={36} />
            </div>

            <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--primary-navy)', marginBottom: '8px' }}>
              RFQ Successfully Published!
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '20px' }}>
              Your sourcing request <b>{publishedRfq.id}</b> for <b>{publishedRfq.quantity.toLocaleString()} {publishedRfq.unit}</b> of {publishedRfq.materialName} is stored in PostgreSQL and visible to suppliers.
            </p>

            <div
              style={{
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '24px',
                textAlign: 'left'
              }}
            >
              <div>
                <span className="badge badge-blue">Official B2B Document Ready</span>
                <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--primary-navy)', marginTop: '4px' }}>
                  {publishedRfq.id} Sourcing Dossier.pdf
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Certified A4 procurement document with terms & signatures
                </div>
              </div>

              <button className="btn btn-primary btn-sm" onClick={() => setShowPdfModal(true)}>
                <Download size={14} /> Get PDF
              </button>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn btn-primary" style={{ flex: 1, padding: '12px' }} onClick={() => setShowPdfModal(true)}>
                <FileText size={16} /> View & Print RFQ PDF
              </button>
              <button
                className="btn"
                style={{ flex: 1, padding: '12px' }}
                onClick={() => {
                  setShowSuccessModal(false);
                  navigate('rfq-details', { rfqId: publishedRfq.id });
                }}
              >
                Go to Bid Matrix →
              </button>
            </div>
          </div>
        </div>
      )}

      {showPdfModal && publishedRfq && (
        <RfqPdfModal rfq={publishedRfq} onClose={() => setShowPdfModal(false)} />
      )}
    </div>
  );
}
