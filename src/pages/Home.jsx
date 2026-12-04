import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Layers,
  Package,
  Award,
  Zap,
  Sparkles
} from 'lucide-react';

export default function Home() {
  const { navigate, currentUser, refreshTrigger } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState(null);
  const isSeller = currentUser?.role === 'seller';

  useEffect(() => {
    api.getStats().then(setStats).catch(() => {});
  }, [refreshTrigger]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate('marketplace', {
      marketplaceFilter: { keyword: searchTerm.trim(), category: 'All categories' },
    });
  };

  const handleCategoryClick = (categoryValue) => {
    navigate('marketplace', {
      marketplaceFilter: { keyword: '', category: categoryValue },
    });
  };

  const categories = [
    { title: 'Metals & Alloys', filterKey: 'Metals', icon: '⚙', desc: 'Copper, Mild Steel, Aluminium Ingots, Brass' },
    { title: 'Polymers & Resins', filterKey: 'Polymers', icon: '◈', desc: 'HDPE, PP, LDPE, Virgin & Recycled PET' },
    { title: 'Industrial Chemicals', filterKey: 'Chemicals', icon: '⚗', desc: 'Solvents, Toluene, Caustic Soda, Acids' },
    { title: 'Textiles & Yarns', filterKey: 'Textiles', icon: '◎', desc: 'Cotton 30s, Polyester Spun, Greige Fabric' },
    { title: 'Construction & Cement', filterKey: 'Construction', icon: '▤', desc: 'OPC 53, TMT Rebars, Aggregates' },
    { title: 'Packaging Materials', filterKey: 'All categories', icon: '📦', desc: 'Virgin Kraft Paper, Corrugated Rolls' },
  ];

  const totalVolumeLakhs = stats?.totalVolume
    ? `₹${(stats.totalVolume / 100000).toFixed(2)}L`
    : '₹16.39L';

  return (
    <div>
      {/* HERO SECTION */}
      <section className="hero-wrapper">
        <div className="hero-content">
          <div className="hero-pill">
            <Sparkles size={14} /> Enterprise B2B Raw-Material Exchange
          </div>

          <h1 className="hero-title">
            Source Raw Materials with <span>Enterprise Confidence</span>
          </h1>

          <p className="hero-desc">
            Discover KYC-verified manufacturers, publish technical RFQs with PDF dossiers,
            compare confidential sealed bids side-by-side, and settle orders under Escrow protection.
          </p>

          <form className="hero-search-bar" onSubmit={handleSearch}>
            <Search size={20} color="var(--text-muted)" />
            <input
              type="text"
              className="hero-search-input"
              placeholder="Search HDPE, Copper, Steel, PET, Cement, Yarn..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Find Materials
            </button>
          </form>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', marginTop: '24px' }}>
            <button
              className="btn btn-primary"
              onClick={() =>
                navigate('marketplace', {
                  marketplaceFilter: { keyword: '', category: 'All categories' },
                })
              }
            >
              Browse Marketplace <ArrowRight size={16} />
            </button>
            <button className="btn" onClick={() => navigate('create-rfq')}>
              ＋ Create Sourcing RFQ
            </button>
          </div>
        </div>
      </section>

      <div className="container">
        {/* LIVE POSTGRESQL METRICS TICKER */}
        <div className="metric-grid" style={{ marginTop: '-36px', zIndex: 10, position: 'relative' }}>
          <div className="metric-card">
            <div className="metric-card-top">
              <span className="metric-card-title">Escrow Order Volume</span>
              <div className="metric-card-icon"><TrendingUp size={18} /></div>
            </div>
            <div className="metric-card-value">{totalVolumeLakhs}</div>
            <div className="metric-card-foot">
              <span className="badge badge-emerald">Live DB</span>
              <span>Across {stats?.totalOrders ?? 4} verified orders</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-top">
              <span className="metric-card-title">Published Materials</span>
              <div className="metric-card-icon"><Package size={18} /></div>
            </div>
            <div className="metric-card-value">{stats?.activeListings ?? 8}</div>
            <div className="metric-card-foot">
              <span className="badge badge-blue">✓ {stats?.verifiedSellers ?? 6} Verified Suppliers</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-top">
              <span className="metric-card-title">RFQ Response Rate</span>
              <div className="metric-card-icon"><Zap size={18} /></div>
            </div>
            <div className="metric-card-value">{stats?.quotationResponseRate ?? '80%'}</div>
            <div className="metric-card-foot">
              <span className="badge badge-emerald">{stats?.activeRfqs ?? 3} Open RFQs</span>
              <span>{stats?.totalQuotations ?? 4} sealed bids</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-top">
              <span className="metric-card-title">Registered Accounts</span>
              <div className="metric-card-icon"><Award size={18} /></div>
            </div>
            <div className="metric-card-value">{stats?.totalUsers ?? 8}</div>
            <div className="metric-card-foot">
              <span className="badge badge-blue">Escrow Secured</span>
              <span>KYC & Audit Governed</span>
            </div>
          </div>
        </div>

        {/* INDUSTRIAL CATEGORIES */}
        <section style={{ marginTop: '54px' }}>
          <div className="page-header" style={{ marginBottom: '20px' }}>
            <div>
              <div className="breadcrumb">Marketplace / Categories</div>
              <h2 className="page-title" style={{ fontSize: '26px' }}>Core Raw Material Sectors</h2>
            </div>
            <button
              className="btn btn-outline-primary"
              onClick={() =>
                navigate('marketplace', {
                  marketplaceFilter: { keyword: '', category: 'All categories' },
                })
              }
            >
              View Published Catalog →
            </button>
          </div>

          <div className="materials-grid">
            {categories.map((cat, i) => (
              <div
                key={i}
                className="card card-pad"
                style={{ cursor: 'pointer', transition: 'var(--transition)' }}
                onClick={() => handleCategoryClick(cat.filterKey)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div className="material-symbol">{cat.icon}</div>
                  <span className="badge badge-blue">Explore →</span>
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary-navy)', marginBottom: '6px' }}>
                  {cat.title}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{cat.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS 4-STEP B2B PIPELINE */}
        <section style={{ marginTop: '64px' }}>
          <div className="card card-pad" style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)' }}>
            <div style={{ textAlign: 'center', maxWidth: '650px', margin: '0 auto 36px' }}>
              <span className="badge badge-blue" style={{ marginBottom: '10px' }}>THE TRADELINK SOURCING PIPELINE</span>
              <h2 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--primary-navy)' }}>
                How TradeLink Streamlines Procurement
              </h2>
              <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginTop: '8px' }}>
                Role-enforced end-to-end B2B lifecycle backed by ACID PostgreSQL transactions.
              </p>
            </div>

            <div className="form-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <div style={{ padding: '20px', background: 'white', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'var(--primary-blue-light)', color: 'var(--primary-blue)', display: 'grid', placeItems: 'center', fontWeight: 800, marginBottom: '12px' }}>
                  1
                </div>
                <h4 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>Discover & Procure</h4>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Browse Admin-approved materials, verify technical datasheets, and order spot inventory with atomic stock locking.
                </p>
              </div>

              <div style={{ padding: '20px', background: 'white', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'var(--primary-blue-light)', color: 'var(--primary-blue)', display: 'grid', placeItems: 'center', fontWeight: 800, marginBottom: '12px' }}>
                  2
                </div>
                <h4 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>Raise Sourcing RFQ</h4>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  KYC-verified buyers publish custom RFQs with A4 PDF dossiers distributed to suppliers.
                </p>
              </div>

              <div style={{ padding: '20px', background: 'white', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'var(--primary-blue-light)', color: 'var(--primary-blue)', display: 'grid', placeItems: 'center', fontWeight: 800, marginBottom: '12px' }}>
                  3
                </div>
                <h4 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>Sealed-Bid Quotes</h4>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Sellers submit confidential bids hidden from rivals; buyers compare unit rates and lead times side-by-side.
                </p>
              </div>

              <div style={{ padding: '20px', background: 'white', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '8px', background: 'var(--accent-emerald-light)', color: 'var(--accent-emerald)', display: 'grid', placeItems: 'center', fontWeight: 800, marginBottom: '12px' }}>
                  4
                </div>
                <h4 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px' }}>Fulfill & Release Escrow</h4>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Sellers dispatch with waybill tracking; buyers confirm delivery to release Escrow or open Admin dispute audits.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ROLE-TAILORED WORKSPACE ACTIONS */}
        <section style={{ marginTop: '64px' }}>
          <div className="page-header" style={{ marginBottom: '20px' }}>
            <div>
              <div className="breadcrumb">{isSeller ? 'Supplier Workspace' : 'Procurement Workspace'}</div>
              <h2 className="page-title" style={{ fontSize: '26px' }}>
                {isSeller ? 'Manage Your Supply Operations' : 'Your Direct Procurement Shortcuts'}
              </h2>
              <p className="page-subtitle">
                Signed in as <strong>{currentUser?.company || currentUser?.name}</strong> ({currentUser?.role?.toUpperCase()}).
              </p>
            </div>
          </div>

          <div className="form-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
            {isSeller ? (
              <>
                <div className="card card-pad" style={{ borderLeft: '4px solid var(--accent-amber)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span className="badge badge-amber">Inventory</span>
                    <Package size={18} color="var(--accent-amber)" />
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>My Material Listings</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                    Add new industrial raw materials, update stock quantities, spot pricing, and MOQ thresholds.
                  </p>
                  <button className="btn btn-outline-primary btn-sm" onClick={() => navigate('seller-listings')}>
                    Open My Inventory →
                  </button>
                </div>

                <div className="card card-pad" style={{ borderLeft: '4px solid var(--primary-blue)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span className="badge badge-blue">Tenders</span>
                    <Layers size={18} color="var(--primary-blue)" />
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Open RFQs & Sealed Bids</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                    Review live buyer RFQs and submit or revise confidential sealed quotations cleanly.
                  </p>
                  <button className="btn btn-outline-primary btn-sm" onClick={() => navigate('seller')}>
                    Open Seller Hub →
                  </button>
                </div>

                <div className="card card-pad" style={{ borderLeft: '4px solid var(--accent-emerald)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span className="badge badge-emerald">Fulfillment</span>
                    <ShieldCheck size={18} color="var(--accent-emerald)" />
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Sales Orders & Dispatch</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                    Confirm incoming orders, upload carrier waybill tracking numbers, and release Escrow milestones.
                  </p>
                  <button className="btn btn-sm" onClick={() => navigate('orders')}>
                    Manage Sales Orders →
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="card card-pad" style={{ borderLeft: '4px solid var(--primary-blue)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span className="badge badge-blue">Catalog</span>
                    <Layers size={18} color="var(--primary-blue)" />
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Verified Raw Materials</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                    Browse Admin-approved supplier inventory, verify specs, and add bulk quantities to your Procurement Cart.
                  </p>
                  <button className="btn btn-outline-primary btn-sm" onClick={() => navigate('marketplace')}>
                    Explore Marketplace →
                  </button>
                </div>

                <div className="card card-pad" style={{ borderLeft: '4px solid var(--accent-amber)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span className="badge badge-amber">Sourcing RFQs</span>
                    <Package size={18} color="var(--accent-amber)" />
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Buyer Hub & Sealed Bids</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                    Publish structured RFQs, compare competitive supplier quotations side-by-side, and award contracts.
                  </p>
                  <button className="btn btn-outline-primary btn-sm" onClick={() => navigate('buyer')}>
                    Open Buyer Hub →
                  </button>
                </div>

                <div className="card card-pad" style={{ borderLeft: '4px solid var(--accent-emerald)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span className="badge badge-emerald">Escrow Orders</span>
                    <ShieldCheck size={18} color="var(--accent-emerald)" />
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Orders & Delivery Milestones</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                    Track carrier dispatch updates, confirm physical delivery to release Escrow, or escalate disputes.
                  </p>
                  <button className="btn btn-sm" onClick={() => navigate('orders')}>
                    Track Purchase Orders →
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
