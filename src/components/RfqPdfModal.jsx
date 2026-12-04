import React from 'react';
import {
  Printer,
  X,
  FileCheck,
  ShieldCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Download
} from 'lucide-react';

export default function RfqPdfModal({ rfq, onClose }) {
  if (!rfq) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-dialog"
        style={{
          maxWidth: '820px',
          width: '95%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          background: '#ffffff'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL TOOLBAR (HIDDEN IN PRINT) */}
        <div
          className="no-print"
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid var(--border-light)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--bg-subtle)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileCheck size={20} color="var(--primary-blue)" />
            <span style={{ fontWeight: 800, fontSize: '16px' }}>
              Official RFQ Sourcing Dossier (PDF Preview)
            </span>
            <span className="badge badge-emerald">Ready for Download</span>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-primary btn-sm" onClick={handlePrint}>
              <Download size={15} /> Save / Print PDF
            </button>
            <button className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* PRINTABLE A4 B2B RFQ DOCUMENT */}
        <div
          id="rfq-printable-area"
          style={{
            padding: '40px',
            flex: 1,
            overflowY: 'auto',
            background: '#ffffff',
            color: '#0f172a',
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            lineHeight: 1.5
          }}
        >
          {/* HEADER SECTION */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              borderBottom: '3px solid #091322',
              paddingBottom: '20px',
              marginBottom: '24px'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    background: '#091322',
                    color: 'white',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 800,
                    fontSize: '18px'
                  }}
                >
                  TL
                </div>
                <div>
                  <h1 style={{ fontSize: '24px', fontWeight: 900, margin: 0, letterSpacing: '-0.5px' }}>
                    TRADELINK B2B
                  </h1>
                  <p style={{ margin: 0, fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    Digital Industrial Procurement & Sourcing Exchange
                  </p>
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  display: 'inline-block',
                  background: '#eff6ff',
                  color: '#1d68ed',
                  padding: '4px 12px',
                  borderRadius: '4px',
                  fontWeight: 800,
                  fontSize: '13px',
                  marginBottom: '4px'
                }}
              >
                REQUEST FOR QUOTATION
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#091322' }}>
                {rfq.id}
              </div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>
                Issued: {new Date(rfq.createdAt || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </div>
            </div>
          </div>

          {/* BUYER & TIMELINE GRID */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.2fr 1fr',
              gap: '20px',
              padding: '16px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              marginBottom: '24px'
            }}
          >
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                Procuring Buyer Enterprise
              </div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#091322' }}>
                {rfq.buyerName || 'Apex Manufacturing Corp'}
              </div>
              <div style={{ fontSize: '12px', color: '#334155', marginTop: '2px' }}>
                Destination: {rfq.deliveryLocation}
              </div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                Contact: {rfq.buyerContact || 'procurement@apexcorp.in'}
              </div>
            </div>

            <div style={{ borderLeft: '1px solid #e2e8f0', paddingLeft: '20px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                Sourcing Window & Terms
              </div>
              <div><b>Submission Deadline:</b> {rfq.deadline}</div>
              <div><b>Payment Terms:</b> {rfq.paymentTerms || 'Net 30 days'}</div>
              <div><b>Bidding Mode:</b> Sealed-Bid Tender</div>
            </div>
          </div>

          {/* SECTION 1: MATERIAL REQUIREMENTS */}
          <h3
            style={{
              fontSize: '14px',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#091322',
              borderBottom: '1px solid #cbd5e1',
              paddingBottom: '6px',
              marginBottom: '12px'
            }}
          >
            1. Material Technical Specifications
          </h3>

          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '12.5px',
              marginBottom: '24px'
            }}
          >
            <tbody>
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '8px', width: '30%', fontWeight: 700, color: '#64748b' }}>RFQ Subject Title:</td>
                <td style={{ padding: '8px', fontWeight: 800, color: '#091322' }}>{rfq.title}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '8px', fontWeight: 700, color: '#64748b' }}>Material Required:</td>
                <td style={{ padding: '8px', fontWeight: 700 }}>{rfq.materialName}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '8px', fontWeight: 700, color: '#64748b' }}>Sector Category:</td>
                <td style={{ padding: '8px' }}>{rfq.category}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '8px', fontWeight: 700, color: '#64748b' }}>Quality Grade / Class:</td>
                <td style={{ padding: '8px', fontWeight: 700 }}>{rfq.grade || 'Industrial Prime Grade'}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '8px', fontWeight: 700, color: '#64748b' }}>Required Quantity:</td>
                <td style={{ padding: '8px', fontWeight: 800, fontSize: '14px', color: '#1d68ed' }}>
                  {Number(rfq.quantity).toLocaleString()} {rfq.unit}
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '8px', fontWeight: 700, color: '#64748b' }}>Target Benchmark Rate:</td>
                <td style={{ padding: '8px', fontWeight: 700 }}>
                  {rfq.targetPrice ? `₹${rfq.targetPrice}/${rfq.unit}` : 'Competitive Market Bid'}
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '8px', fontWeight: 700, color: '#64748b' }}>Detailed Technical Specs:</td>
                <td style={{ padding: '8px', lineHeight: 1.5 }}>
                  {rfq.specs || 'Refer to ASTM / BIS standard chemical parameters.'}
                </td>
              </tr>
              {rfq.substitutes && (
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '8px', fontWeight: 700, color: '#64748b' }}>Acceptable Alternatives:</td>
                  <td style={{ padding: '8px' }}>{rfq.substitutes}</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* SECTION 2: LOGISTICS & COMPLIANCE */}
          <h3
            style={{
              fontSize: '14px',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: '#091322',
              borderBottom: '1px solid #cbd5e1',
              paddingBottom: '6px',
              marginBottom: '12px'
            }}
          >
            2. Logistics, Packaging & Compliance
          </h3>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              fontSize: '12.5px',
              marginBottom: '28px'
            }}
          >
            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>Packaging Standard:</div>
              <div>{rfq.packaging || '25 kg moisture-barrier multiwall bags / Palletized'}</div>
            </div>

            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>Required Certification:</div>
              <div>{rfq.complianceNeeded || 'Manufacturer Test Certificate (MTC) & Batch COA'}</div>
            </div>
          </div>

          {/* SECTION 3: SIGNATURE & OFFICIAL STAMP */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              paddingTop: '20px',
              borderTop: '2px solid #e2e8f0',
              marginTop: '20px'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#16a34a', fontWeight: 700, fontSize: '12px' }}>
                <CheckCircle2 size={16} /> Digitally Registered & Verified Sourcing Request
              </div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                System-generated RFQ Dossier from TradeLink Procurement Cloud
              </div>
            </div>

            <div style={{ textAlign: 'center' }}>
              <div style={{ borderBottom: '1px dashed #64748b', width: '180px', marginBottom: '6px' }} />
              <div style={{ fontSize: '12px', fontWeight: 700 }}>Authorized Signatory</div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>Strategic Procurement Unit</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
