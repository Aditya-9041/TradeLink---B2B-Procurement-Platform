import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  LogIn,
  UserPlus,
  AlertCircle,
  Eye,
  EyeOff,
  Building2,
  Package,
  ShieldCheck
} from 'lucide-react';

export default function LoginPage() {
  const { loginUser, navigate, showToast } = useApp();
  const [activeMode, setActiveMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [registerData, setRegisterData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'buyer',
    location: '',
    gstin: '',
  });

  const switchMode = (mode) => {
    setActiveMode(mode);
    setError('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.login({ email: email.trim(), password });
      loginUser(res.user, res.token);
      if (res.user.role === 'buyer') navigate('buyer');
      else if (res.user.role === 'seller') navigate('seller');
      else if (res.user.role === 'admin') window.location.href = '/admin.html';
      else navigate('marketplace');
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!registerData.name.trim() || !registerData.company.trim() || !registerData.email.trim() || !registerData.password) {
      setError('Please fill in all required fields marked with *.');
      return;
    }
    if (registerData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (registerData.password !== registerData.confirmPassword) {
      setError('Passwords do not match. Please re-enter them.');
      return;
    }

    setLoading(true);
    try {
      const { confirmPassword: _, ...payload } = registerData;
      const res = await api.register({
        ...payload,
        name: payload.name.trim(),
        company: payload.company.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim(),
        location: payload.location.trim(),
        gstin: payload.gstin.trim(),
      });
      showToast('Account created successfully! Your business KYC review has been submitted.', 'success');
      loginUser(res.user, res.token);
      if (res.user.role === 'buyer') navigate('buyer');
      else navigate('seller');
    } catch (err) {
      setError(err.message || 'Could not create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="container"
      style={{
        maxWidth: activeMode === 'register' ? '620px' : '480px',
        paddingTop: '36px',
        paddingBottom: '48px',
        margin: '0 auto',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: '26px' }}>
        <div
          className="brand-badge"
          style={{ margin: '0 auto 14px', width: '50px', height: '50px', fontSize: '20px' }}
        >
          TL
        </div>
        <h1
          style={{
            fontSize: '28px',
            fontWeight: 800,
            color: 'var(--primary-navy)',
            letterSpacing: '-0.7px',
          }}
        >
          {activeMode === 'login' ? 'Sign in to TradeLink' : 'Create Your TradeLink Account'}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '6px' }}>
          {activeMode === 'login'
            ? 'Access your B2B raw-material marketplace, RFQs, and Escrow orders.'
            : 'Register your organization as a Buyer or Supplier to start trading.'}
        </p>
      </div>

      <div className="card card-pad" style={{ boxShadow: 'var(--shadow-md)' }}>
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-light)', marginBottom: '22px' }}>
          <button
            type="button"
            className={`btn btn-ghost ${activeMode === 'login' ? 'active' : ''}`}
            style={{
              flex: 1,
              borderRadius: '0',
              borderBottom: activeMode === 'login' ? '3px solid var(--primary-blue)' : '3px solid transparent',
              color: activeMode === 'login' ? 'var(--primary-blue)' : 'var(--text-muted)',
              fontWeight: 700,
            }}
            onClick={() => switchMode('login')}
          >
            <LogIn size={16} /> Sign In
          </button>
          <button
            type="button"
            className={`btn btn-ghost ${activeMode === 'register' ? 'active' : ''}`}
            style={{
              flex: 1,
              borderRadius: '0',
              borderBottom: activeMode === 'register' ? '3px solid var(--primary-blue)' : '3px solid transparent',
              color: activeMode === 'register' ? 'var(--primary-blue)' : 'var(--text-muted)',
              fontWeight: 700,
            }}
            onClick={() => switchMode('register')}
          >
            <UserPlus size={16} /> Create Account
          </button>
        </div>

        {error && (
          <div
            style={{
              background: 'var(--accent-rose-light)',
              color: 'var(--accent-rose)',
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              fontWeight: 600,
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={16} /> <span>{error}</span>
          </div>
        )}

        {activeMode === 'login' ? (
          <div>
            <form onSubmit={handleLoginSubmit}>
              <div className="form-group">
                <label className="form-label">Work Email</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="name@company.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-control"
                    style={{ paddingRight: '42px' }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '4px',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px', marginTop: '8px' }}
                disabled={loading}
              >
                <LogIn size={16} /> {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div
              style={{
                marginTop: '20px',
                paddingTop: '16px',
                borderTop: '1px solid var(--border-light)',
                textAlign: 'center',
                fontSize: '13.5px',
                color: 'var(--text-secondary)',
              }}
            >
              Don&apos;t have a TradeLink account?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary-blue)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                  fontSize: '13.5px',
                }}
              >
                Create an account
              </button>
            </div>
          </div>
        ) : (
          <div>
            <form onSubmit={handleRegisterSubmit}>
              <div className="form-group">
                <label className="form-label">Select Account Type *</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setRegisterData({ ...registerData, role: 'buyer' })}
                    style={{
                      padding: '12px',
                      borderRadius: 'var(--radius-md)',
                      border: registerData.role === 'buyer' ? '2px solid var(--primary-blue)' : '1px solid var(--border-light)',
                      background: registerData.role === 'buyer' ? 'var(--primary-blue-light)' : '#ffffff',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13.5px', color: 'var(--primary-navy)' }}>
                      <Building2 size={15} color="var(--primary-blue)" /> Enterprise Buyer
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '3px' }}>
                      Source materials &amp; publish RFQs
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRegisterData({ ...registerData, role: 'seller' })}
                    style={{
                      padding: '12px',
                      borderRadius: 'var(--radius-md)',
                      border: registerData.role === 'seller' ? '2px solid var(--primary-blue)' : '1px solid var(--border-light)',
                      background: registerData.role === 'seller' ? 'var(--primary-blue-light)' : '#ffffff',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13.5px', color: 'var(--primary-navy)' }}>
                      <Package size={15} color="var(--primary-blue)" /> Supplier / Seller
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '3px' }}>
                      List inventory &amp; bid on RFQs
                    </div>
                  </button>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Vikram Sharma"
                    value={registerData.name}
                    onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Company / Organization *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Paramount Plastics Corp"
                    value={registerData.company}
                    onChange={(e) => setRegisterData({ ...registerData, company: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Work Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="e.g. vikram@paramount.in"
                    autoComplete="email"
                    value={registerData.email}
                    onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="e.g. +91 98100 12345"
                    value={registerData.phone}
                    onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Password (min 6 chars) *</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    minLength="6"
                    className="form-control"
                    placeholder="Create a password"
                    autoComplete="new-password"
                    value={registerData.password}
                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Confirm Password *</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    minLength="6"
                    className="form-control"
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    value={registerData.confirmPassword}
                    onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City / Operating Location</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Mumbai, Maharashtra"
                    value={registerData.location}
                    onChange={(e) => setRegisterData({ ...registerData, location: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">GSTIN (Optional for KYC)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 27AAACP1234A1Z5"
                    value={registerData.gstin}
                    onChange={(e) => setRegisterData({ ...registerData, gstin: e.target.value })}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px', marginTop: '8px' }}
                disabled={loading}
              >
                <UserPlus size={16} /> {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <div
              style={{
                marginTop: '20px',
                paddingTop: '16px',
                borderTop: '1px solid var(--border-light)',
                textAlign: 'center',
                fontSize: '13.5px',
                color: 'var(--text-secondary)',
              }}
            >
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary-blue)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: 0,
                  fontSize: '13.5px',
                }}
              >
                Sign in
              </button>
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          textAlign: 'center',
          marginTop: '18px',
          fontSize: '12px',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
        }}
      >
        <ShieldCheck size={14} color="var(--accent-emerald)" />
        <span>Protected by encrypted JWT sessions &amp; verified enterprise KYC onboarding</span>
      </div>
    </div>
  );
}
