import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShoppingBag,
  PlusCircle,
  MessageSquare,
  Store,
  Compass,
  LogIn,
  User,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  ShieldCheck,
  Package,
  AlertTriangle
} from 'lucide-react';

export default function Navbar() {
  const { role, activeTab, navigate, cart, setIsCartOpen, currentUser, logoutUser, platformSettings } = useApp();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  const totalCartItems = cart.reduce((sum, item) => sum + (item.quantity > 0 ? 1 : 0), 0);
  const effectiveRole = currentUser?.role || role || 'visitor';
  const isSeller = effectiveRole === 'seller';

  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getDashboardTab = () => {
    if (effectiveRole === 'seller') return 'seller';
    if (effectiveRole === 'admin') return 'admin';
    return 'buyer';
  };

  const isDashboardActive = [
    'buyer',
    'create-rfq',
    'rfq-details',
    'seller',
    'seller-listings',
    'submit-quotation',
    'admin'
  ].includes(activeTab);

  return (
    <>
      {platformSettings?.maintenanceMode && (
        <div
          style={{
            background: '#fef2f2',
            color: '#991b1b',
            borderBottom: '1px solid #fecaca',
            padding: '7px 16px',
            fontSize: '12.5px',
            fontWeight: 700,
            textAlign: 'center',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <AlertTriangle size={15} />
          Platform Maintenance Mode Active: New RFQ publishing and checkout are temporarily paused by Administrator.
        </div>
      )}
      <header className="navbar">
        <div className="nav-brand" onClick={() => navigate('home')}>
          <div className="brand-badge">TL</div>
          <div className="brand-title">
            TradeLink
            <span className="brand-sub">B2B Procurement</span>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Main Navigation">
          <button
            className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => navigate('home')}
          >
            <Compass size={16} /> Home
          </button>

          <button
            className={`nav-item ${activeTab === 'marketplace' || activeTab === 'material-detail' ? 'active' : ''}`}
            onClick={() => navigate('marketplace')}
          >
            <Store size={16} /> Marketplace
          </button>

          {isSeller && (
            <button
              className={`nav-item ${activeTab === 'seller-listings' ? 'active' : ''}`}
              onClick={() => navigate('seller-listings')}
            >
              <Package size={16} /> My Inventory
            </button>
          )}

          {currentUser && (
            <button
              className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => navigate('orders')}
            >
              <ShoppingBag size={16} /> {isSeller ? 'Sales Orders' : 'Orders'}
            </button>
          )}

          {currentUser && (
            <button
              className={`nav-item ${activeTab === 'messages' ? 'active' : ''}`}
              onClick={() => navigate('messages')}
            >
              <MessageSquare size={16} /> Messages
            </button>
          )}

          {currentUser && (
            <button
              className={`nav-item ${isDashboardActive && activeTab !== 'seller-listings' ? 'active' : ''}`}
              onClick={() => navigate(getDashboardTab())}
            >
              <LayoutDashboard size={16} /> {isSeller ? 'Seller Hub' : 'Buyer Hub'}
            </button>
          )}
        </nav>

        <div className="nav-actions">
          {!isSeller && (
            <button
              className="btn-icon-nav"
              onClick={() => setIsCartOpen(true)}
              title="Procurement Cart"
              aria-label="View Cart"
            >
              <ShoppingBag size={18} />
              {totalCartItems > 0 && <span className="cart-counter">{totalCartItems}</span>}
            </button>
          )}

          {isSeller ? (
            <button
              className="btn btn-primary btn-sm nav-rfq-btn"
              onClick={() => navigate('seller-listings')}
            >
              <PlusCircle size={15} /> Manage Listings
            </button>
          ) : (
            <button
              className="btn btn-primary btn-sm nav-rfq-btn"
              onClick={() => {
                if (!currentUser) {
                  navigate('login');
                } else {
                  navigate('create-rfq');
                }
              }}
            >
              <PlusCircle size={15} /> Raise RFQ
            </button>
          )}

          {currentUser ? (
            <div className="user-menu-wrap" ref={userMenuRef}>
              <button
                className="user-profile-btn"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                aria-label="User Account Menu"
                title={`${currentUser.name} (${currentUser.role})`}
              >
                <div className={`user-avatar-badge avatar-${currentUser.role || 'buyer'}`}>
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="user-profile-meta">
                  <span className="user-profile-name">
                    {currentUser.company || currentUser.name.split(' ')[0]}
                  </span>
                  <span className={`user-role-pill role-${currentUser.role || 'buyer'}`}>
                    {currentUser.role || 'buyer'}
                  </span>
                </div>
                <ChevronDown size={14} className={`chevron-icon ${isUserMenuOpen ? 'open' : ''}`} />
              </button>

              {isUserMenuOpen && (
                <div className="user-dropdown-menu">
                  <div className="user-dropdown-header">
                    <strong className="user-dd-name">{currentUser.name}</strong>
                    <span className="user-dd-email">{currentUser.email}</span>
                    <span className="user-dd-company">
                      {currentUser.company || 'Enterprise Member'} ·{' '}
                      {currentUser.verified ? 'KYC Verified ✓' : 'KYC Pending'}
                    </span>
                  </div>
                  <div className="user-dropdown-divider" />
                  <button
                    className="user-dropdown-item"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      navigate(getDashboardTab());
                    }}
                  >
                    <LayoutDashboard size={15} />
                    <span>My {isSeller ? 'Seller' : 'Buyer'} Workspace</span>
                  </button>
                  <button
                    className="user-dropdown-item"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      navigate('login');
                    }}
                  >
                    <User size={15} />
                    <span>Switch Account</span>
                  </button>
                  {effectiveRole === 'admin' && (
                    <a
                      href="/admin.html"
                      className="user-dropdown-item"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      <ShieldCheck size={15} />
                      <span>Admin Portal (/admin)</span>
                    </a>
                  )}
                  <div className="user-dropdown-divider" />
                  <button
                    className="user-dropdown-item logout"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      logoutUser();
                    }}
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              className={`btn btn-sm ${activeTab === 'login' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => navigate('login')}
            >
              <LogIn size={15} /> Sign In
            </button>
          )}
        </div>
      </header>
    </>
  );
}
