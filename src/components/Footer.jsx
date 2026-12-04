import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { RotateCcw, ShieldCheck, Award } from 'lucide-react';

export default function Footer() {
  const { navigate, showToast, triggerRefresh, currentUser } = useApp();
  const [resetting, setResetting] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const handleReset = async () => {
    if (!window.confirm('Reset PostgreSQL database back to clean demonstration baseline?')) {
      return;
    }
    setResetting(true);
    try {
      await api.resetDatabase();
      triggerRefresh();
      showToast('PostgreSQL database reset to clean demonstration baseline!', 'success');
      navigate('home');
    } catch (err) {
      showToast('Failed to reset database: ' + err.message, 'danger');
    } finally {
      setResetting(false);
    }
  };

  return (
    <footer className="footer-wrap">
      <div className="footer-top">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-badge" style={{ width: '34px', height: '34px', fontSize: '15px' }}>TL</div>
            <strong style={{ color: 'white', fontSize: '18px' }}>TradeLink Platform</strong>
          </div>
          <p className="footer-brand-desc">
            A production-ready B2B industrial trading and procurement platform powered by PostgreSQL, JWT security, sealed-bid tenders, and Escrow-protected fulfillment.
          </p>
          <div style={{ display: 'flex', gap: '12px', marginTop: '18px', flexWrap: 'wrap' }}>
            <span className="badge badge-blue"><ShieldCheck size={13} /> KYC Verified Marketplace</span>
            <span className="badge badge-emerald"><Award size={13} /> PostgreSQL ACID Engine</span>
          </div>
        </div>

        <div>
          <h4 className="footer-col-title">Buyer Portal</h4>
          <ul className="footer-links">
            <li><a href="#marketplace" onClick={(e) => { e.preventDefault(); navigate('marketplace'); }}>Raw Materials Catalog</a></li>
            <li><a href="#buyer" onClick={(e) => { e.preventDefault(); navigate('buyer'); }}>Buyer Workspace</a></li>
            <li><a href="#create-rfq" onClick={(e) => { e.preventDefault(); navigate('create-rfq'); }}>Create Sourcing RFQ</a></li>
            <li><a href="#orders" onClick={(e) => { e.preventDefault(); navigate('orders'); }}>Purchase Orders & Tracking</a></li>
          </ul>
        </div>

        <div>
          <h4 className="footer-col-title">Seller Portal</h4>
          <ul className="footer-links">
            <li><a href="#seller" onClick={(e) => { e.preventDefault(); navigate('seller'); }}>Seller Command Center</a></li>
            <li><a href="#listings" onClick={(e) => { e.preventDefault(); navigate('seller-listings'); }}>My Material Inventory</a></li>
            <li><a href="#orders" onClick={(e) => { e.preventDefault(); navigate('orders'); }}>Incoming Sales Orders</a></li>
            <li><a href="#messages" onClick={(e) => { e.preventDefault(); navigate('messages'); }}>B2B Messaging</a></li>
          </ul>
        </div>

        <div>
          <h4 className="footer-col-title">Enterprise Support & Trust</h4>
          <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '14px' }}>
            All enterprise organizations undergo GSTIN & KYC verification with Escrow-backed procurement settlement and full audit compliance.
          </p>
          {isAdmin ? (
            <>
              <a
                href="/admin.html"
                className="btn btn-primary btn-sm"
                style={{ width: '100%', display: 'flex', justifyContent: 'center', marginBottom: '10px' }}
              >
                <ShieldCheck size={14} /> Open Admin Portal (/admin)
              </a>
              <button
                className="btn btn-outline-primary btn-sm"
                onClick={handleReset}
                disabled={resetting}
                style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
              >
                <RotateCcw size={14} className={resetting ? 'spin' : ''} />
                {resetting ? 'Resetting...' : 'Reset Demo Database'}
              </button>
            </>
          ) : (
            <div style={{ fontSize: '12.5px', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>Support: <strong style={{ color: '#ffffff' }}>support@tradelink.com</strong></div>
              <div>Escrow Settlement: <strong style={{ color: '#34d399' }}>Active</strong></div>
            </div>
          )}
        </div>
      </div>

      <div className="footer-bottom">
        <div>
          © 2026 TradeLink Technologies · Production B2B Procurement Platform · Express + React + PostgreSQL
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <span style={{ color: '#64748b' }}>Database: PostgreSQL</span>
          <span style={{ color: '#64748b' }}>Auth: JWT + bcrypt</span>
        </div>
      </div>
    </footer>
  );
}
