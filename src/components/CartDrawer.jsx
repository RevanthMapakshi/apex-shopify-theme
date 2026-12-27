import React, { useEffect, useRef, useState } from 'react';
import { useCart, useUserCurrency, formatPrice } from '../context/CartContext';
import './CartDrawer.css';

export default function CartDrawer() {
  const { 
    items = [], 
    products = [], 
    cartOpen = false, 
    setCartOpen = () => {}, 
    removeItem = () => {}, 
    updateQty = () => {}, 
    totalItems = 0, 
    getTotal = () => 0, 
    checkoutWithShopify = () => {},
    promoCode = '',
    promoDiscount = null,
    promoLoading = false,
    promoError = null,
    applyPromoCode = () => {},
    removePromoCode = () => {}
  } = useCart() || {};

  const currency = useUserCurrency();
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [inputPromo, setInputPromo] = useState('');
  const panelRef = useRef(null);

  // Keep keyboard navigation inside the open bag and restore its trigger on close.
  useEffect(() => {
    if (!cartOpen) return undefined;
    const previous = document.activeElement;
    const panel = panelRef.current;
    panel?.querySelector('button')?.focus();
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setCartOpen(false);
      }
      if (e.key === 'Tab' && panel) {
        const controls = [...panel.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]')];
        if (!controls.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [cartOpen, setCartOpen]);

  // Prevent background scroll when open
  useEffect(() => {
    if (cartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [cartOpen]);

  const handleCheckout = async () => {
    setCheckingOut(true);
    setCheckoutError('');
    try {
      await checkoutWithShopify();
    } catch (err) {
      setCheckoutError(err.message || 'Checkout is unavailable right now. Please try again.');
    } finally {
      setCheckingOut(false);
    }
  };

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    if (!inputPromo.trim()) return;
    await applyPromoCode(inputPromo);
    setInputPromo('');
  };

  const formattedSubtotal = currency === 'INR' 
    ? `₹${((getTotal('INR') || 0) / 100).toLocaleString('en-IN')}` 
    : `$${((getTotal('USD') || 0) / 100).toFixed(2)}`;

  return (
    <div 
      className={`apex-cart-backdrop ${cartOpen ? 'open' : ''}`}
      onClick={() => setCartOpen(false)}
      aria-hidden={!cartOpen}
    >
      <div 
        className="apex-cart-panel"
        ref={panelRef}
        inert={!cartOpen}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal={cartOpen || undefined}
        aria-label="Shopping Bag"
      >
        {/* Header */}
        <div className="apex-cart-header">
          <div className="apex-cart-title">
            <span>Your Bag</span>
            {totalItems > 0 && <span className="apex-cart-count-pill">{totalItems}</span>}
          </div>
          <button 
            type="button" 
            className="apex-cart-close" 
            onClick={() => setCartOpen(false)}
            aria-label="Close Bag"
          >
            &times;
          </button>
        </div>

        {/* Items List */}
        <div className="apex-cart-body">
          {items.length === 0 ? (
            <div className="apex-cart-empty">
              <svg className="apex-cart-empty-icon" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                <path d="M8 13h24l2 22H6l2-22Z M14 15V9a6 6 0 0 1 12 0v6" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <p className="apex-cart-empty-text">Your bag is empty.</p>
              <button 
                type="button" 
                className="apex-cart-continue-btn"
                onClick={() => setCartOpen(false)}
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            items.map(item => {
              const product = products.find(p => p.id === item.productId) || {};
              const itemPrice = formatPrice(product, currency);
              const itemImg = product.image || (product.images?.[0]?.src) || '';

              return (
                <div key={item.key} className="apex-cart-item">
                  {itemImg && (
                    <img 
                      src={itemImg} 
                      alt={product.name || 'Product'} 
                      className="apex-cart-item-img"
                    />
                  )}
                  <div className="apex-cart-item-details">
                    <div>
                      <div className="apex-cart-item-name">{product.name || 'Item'}</div>
                      <div className="apex-cart-item-meta">
                        {item.size && <span className="apex-cart-badge">Size: {item.size}</span>}
                        {item.color && <span className="apex-cart-badge">Color: {item.color}</span>}
                      </div>
                    </div>

                    <div className="apex-cart-item-bottom">
                      <div className="apex-cart-item-price">{itemPrice}</div>
                      <div className="apex-cart-qty-ctrl">
                        <button 
                          type="button" 
                          className="apex-cart-qty-btn"
                          onClick={() => updateQty(item.key, item.qty - 1)}
                          aria-label="Decrease quantity"
                        >
                          &minus;
                        </button>
                        <span className="apex-cart-qty-val">{item.qty}</span>
                        <button 
                          type="button" 
                          className="apex-cart-qty-btn"
                          onClick={() => updateQty(item.key, item.qty + 1)}
                          aria-label="Increase quantity"
                        >
                          &#43;
                        </button>
                      </div>
                    </div>

                    <button 
                      type="button" 
                      className="apex-cart-remove-btn"
                      onClick={() => removeItem(item.key)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="apex-cart-footer">
            {/* Promo Code Section */}
            <div className="apex-cart-promo-section">
              {promoCode ? (
                <div className="apex-cart-promo-applied">
                  <div className="apex-cart-promo-applied-info">
                    <span className="apex-cart-promo-icon">🏷️</span>
                    <div className="apex-cart-promo-applied-text">
                      <span className="apex-cart-promo-applied-code">{promoCode}</span>
                      <span className="apex-cart-promo-applied-tag">10% OFF APPLIED</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="apex-cart-promo-remove-btn"
                    onClick={removePromoCode}
                    aria-label="Remove promo code"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form className="apex-cart-promo-form" onSubmit={handleApplyPromo}>
                  <div className="apex-cart-promo-input-wrap">
                    <input
                      type="text"
                      className="apex-cart-promo-input"
                      placeholder="Promo Code (e.g. APEX10)"
                      value={inputPromo}
                      onChange={e => setInputPromo(e.target.value)}
                      aria-label="Promo Code"
                      autoCapitalize="characters"
                    />
                    <button
                      type="submit"
                      className="apex-cart-promo-apply-btn"
                      disabled={promoLoading || !inputPromo.trim()}
                    >
                      {promoLoading ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                </form>
              )}

              {promoError && (
                <div className="apex-cart-promo-msg error">
                  {promoError}
                </div>
              )}

              {promoDiscount && promoDiscount.valid && (
                <div className="apex-cart-promo-msg success">
                  ✓ {promoDiscount.message}
                </div>
              )}
            </div>

            {/* Subtotal & Breakdown */}
            <div className="apex-cart-subtotal-row">
              <span className="apex-cart-subtotal-label">Subtotal</span>
              <span className="apex-cart-subtotal-val">{formattedSubtotal}</span>
            </div>

            {promoDiscount && promoDiscount.savings > 0 && (
              <div className="apex-cart-subtotal-row promo-savings-row">
                <span className="apex-cart-subtotal-label">Promo Discount ({promoCode})</span>
                <span className="apex-cart-subtotal-val discount-val">
                  - {currency === 'INR' ? `₹${(promoDiscount.savings).toLocaleString('en-IN')}` : `$${promoDiscount.savings.toFixed(2)}`}
                </span>
              </div>
            )}

            {promoDiscount && promoDiscount.total > 0 && (
              <div className="apex-cart-subtotal-row total-row">
                <span className="apex-cart-subtotal-label">Estimated Total</span>
                <span className="apex-cart-subtotal-val total-val">
                  {currency === 'INR' ? `₹${(promoDiscount.total).toLocaleString('en-IN')}` : `$${promoDiscount.total.toFixed(2)}`}
                </span>
              </div>
            )}

            <div className="apex-cart-shipping-note">
              {promoCode && promoDiscount?.pendingCheckout
                ? '10% discount with APEX10 will be calculated and applied by Shopify at checkout.'
                : 'Taxes and shipping calculated at checkout.'}
            </div>

            <button 
              type="button" 
              className="apex-cart-checkout-btn"
              onClick={handleCheckout}
              disabled={checkingOut}
            >
              {checkingOut ? 'Directing to Checkout...' : 'Proceed to Checkout →'}
            </button>
            {checkoutError && <p role="alert" className="apex-cart-promo-msg error">{checkoutError}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
