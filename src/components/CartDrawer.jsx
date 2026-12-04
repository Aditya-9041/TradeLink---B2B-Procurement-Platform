import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { X, Trash2, ShoppingBag, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react';

export default function CartDrawer() {
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    navigate,
    showToast,
    triggerRefresh,
    currentUser,
    platformSettings
  } = useApp();

  const [submitting, setSubmitting] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(
    currentUser?.location || 'Industrial Area Phase VII, Ludhiana, Punjab - 141010'
  );

  useEffect(() => {
    if (currentUser?.location) {
      setDeliveryAddress(currentUser.location);
    }
  }, [currentUser]);

  if (!isCartOpen) return null;

  const gstPercent = platformSettings?.gstRatePercent ?? 18;
  const subtotal = cart.reduce((sum, item) => sum + item.material.price * item.quantity, 0);
  const gst = Math.round(subtotal * (gstPercent / 100));
  const freightPerOrder = 12500;
  const freight = cart.length > 0 ? freightPerOrder * cart.length : 0;
  const grandTotal = subtotal + gst + freight;

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    if (!currentUser || currentUser.role !== 'buyer') {
      showToast('Please sign in with a Buyer account to place procurement orders', 'danger');
      setIsCartOpen(false);
      navigate('login');
      return;
    }

    if (!deliveryAddress.trim()) {
      showToast('Please enter a delivery destination address', 'danger');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        deliveryAddress: deliveryAddress.trim(),
        freightAmount: freightPerOrder,
        items: cart.map((item) => ({
          materialId: item.material.id,
          quantity: Number(item.quantity),
        })),
      };

      const res = await api.createOrder(payload);
      const count = res?.count || cart.length;
      clearCart();
      setIsCartOpen(false);
      triggerRefresh();
      showToast(
        `${count} purchase order${count > 1 ? 's' : ''} created atomically in PostgreSQL & inventory reserved!`,
        'success'
      );
      navigate('orders');
    } catch (err) {
      showToast('Checkout failed: ' + err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => setIsCartOpen(false)}>
      <div
        className="modal-dialog"
        style={{
          maxWidth: '480px',
          margin: '0 0 0 auto',
          height: '100vh',
          maxHeight: '100vh',
          borderRadius: '0',
          display: 'flex',
          flexDirection: 'column'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShoppingBag size={20} color="var(--primary-blue)" />
            <h3 className="modal-title">Procurement Cart ({cart.length})</h3>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => setIsCartOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ flex: 1, overflowY: 'auto' }}>
          {platformSettings?.maintenanceMode && (
            <div
              style={{
                background: 'var(--accent-rose-light)',
                color: 'var(--accent-rose)',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '12px',
                fontWeight: 700,
                marginBottom: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertTriangle size={15} />
              Checkout paused while platform maintenance mode is enabled.
            </div>
          )}

          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 10px', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '42px', marginBottom: '12px' }}>📦</div>
              <h4 style={{ color: 'var(--text-main)', marginBottom: '6px' }}>Your Cart is Empty</h4>
              <p style={{ fontSize: '13px' }}>Explore verified materials and add bulk lots to place direct orders.</p>
              <button
                className="btn btn-primary btn-sm"
                style={{ marginTop: '16px' }}
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('marketplace');
                }}
              >
                Browse Marketplace
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {cart.map((item) => (
                <div
                  key={item.material.id}
                  style={{
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h4 style={{ fontSize: '14px', fontWeight: 700 }}>{item.material.title}</h4>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {item.material.sellerName} · SKU: {item.material.sku}
                      </p>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeFromCart(item.material.id)}
                      title="Remove item"
                    >
                      <Trash2 size={15} color="var(--accent-rose)" />
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-subtle)', padding: '8px 12px', borderRadius: 'var(--radius-sm)', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                      <span>Qty ({item.material.unit}):</span>
                      <input
                        type="number"
                        min={item.material.moq || 1}
                        max={item.material.stock || 999999}
                        step={100}
                        className="form-control"
                        style={{ width: '95px', padding: '4px 8px', fontSize: '12.5px' }}
                        value={item.quantity}
                        onChange={(e) => updateCartQuantity(item.material.id, e.target.value)}
                      />
                    </div>
                    <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--primary-blue)' }}>
                      ₹{(item.material.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}

              <div className="form-group" style={{ marginTop: '6px', marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '12px' }}>Delivery Destination Address *</label>
                <input
                  type="text"
                  className="form-control"
                  style={{ fontSize: '12.5px', padding: '8px 10px' }}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Enter factory / warehouse delivery address"
                />
              </div>

              <div
                style={{
                  background: 'var(--primary-blue-light)',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12px',
                  color: 'var(--primary-blue)',
                }}
              >
                <ShieldCheck size={16} />
                <span>
                  {platformSettings?.escrowEnabled
                    ? 'Escrow Protected: Funds held until you confirm delivery.'
                    : 'Direct PO Generation: Stock locked atomically per supplier.'}
                </span>
              </div>
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="modal-footer" style={{ flexDirection: 'column', gap: '12px', background: 'white' }}>
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
                <span>Subtotal ({cart.length} supplier lot{cart.length > 1 ? 's' : ''}):</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
                <span>GST ({gstPercent}%):</span>
                <span>₹{gst.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
                <span>Logistics Freight ({cart.length} × ₹{freightPerOrder.toLocaleString('en-IN')}):</span>
                <span>₹{freight.toLocaleString('en-IN')}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '16px',
                  fontWeight: 800,
                  color: 'var(--primary-navy)',
                  paddingTop: '8px',
                  borderTop: '1px solid var(--border-light)'
                }}
              >
                <span>Grand Total:</span>
                <span>₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px' }}
              disabled={submitting || platformSettings?.maintenanceMode}
              onClick={handleCheckout}
            >
              {submitting ? 'Executing PostgreSQL Transaction...' : (
                <>
                  Generate {cart.length > 1 ? `${cart.length} Purchase Orders` : 'Purchase Order'} <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
