import React, { useEffect, useState, useMemo } from 'react';
import { formatProductTitle } from '../utils/formatTitle.js';
import { getBagRecommendations } from '../utils/recommendations.js';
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
    resolveItemPrice = null,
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
  const [inputPromo, setInputPromo] = useState('');

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && cartOpen) {
        setCartOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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
    try {
      await checkoutWithShopify();
    } catch (err) {
      console.error('Checkout error:', err);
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

  const recommendations = useMemo(
    () => getBagRecommendations(products, items, 4),
    [products, items]
  );

  const handleOpenProduct = (prod) => {
    const handle = prod.handle || prod.id;
    setCartOpen(false);
    if (typeof window !== 'undefined') {
      window.location.href = `/products/${handle}`;
    }
  };

  const handleExploreCollection = () => {
    setCartOpen(false);
    if (typeof window !== 'undefined') {
      if (window.location.pathname === '/' || window.location.pathname === '/apex') {
        document.getElementById('wardrobe')?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.location.href = '/#wardrobe';
      }
    }
  };

  return (
    <div 
      className={`apex-cart-backdrop ${cartOpen ? 'open' : ''}`}
      onClick={() => setCartOpen(false)}
      aria-hidden={!cartOpen}
    >
      <div 
        className="apex-cart-panel"
        onClick={e => e.stopPropagation()}
        role="dialog"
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
              <div className="apex-cart-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M6 8h12l1 12H5L6 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
              </div>
              <h3 className="apex-cart-empty-heading">Your bag is empty</h3>
              <p className="apex-cart-empty-text">Explore Drop 001 pieces and archival essentials.</p>
              <button 
                type="button" 
                className="apex-cart-continue-btn"
                onClick={handleExploreCollection}
              >
                Explore the collection
              </button>
            </div>
          ) : (
            items.map(item => {
              const product = products.find(p => p.id === item.productId) || {};
              const unitPriceINR = resolveItemPrice ? resolveItemPrice(item, 'INR') : (product.priceINR || item.priceINR || 0);
              const unitPriceUSD = resolveItemPrice ? resolveItemPrice(item, 'USD') : (product.priceUSD || item.priceUSD || 0);
              const lineTotalPrice = {
                priceINR: unitPriceINR * item.qty,
                priceUSD: unitPriceUSD * item.qty,
              };
              const itemPrice = formatPrice(lineTotalPrice, currency);
              const rawItemName = product.name || item.name || 'Item';
              const itemName = formatProductTitle(rawItemName) || rawItemName;
              const itemImg = product.image || (product.images?.[0]?.src || product.images?.[0]) || item.image || '';

              return (
                <div key={item.key} className="apex-cart-item">
                  {itemImg && (
                    <img 
                      src={itemImg} 
                      alt={itemName} 
                      className="apex-cart-item-img"
                    />
                  )}
                  <div className="apex-cart-item-details">
                    <div>
                      <div className="apex-cart-item-name">{itemName}</div>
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

          {/* Real Shopify "You may like" Recommendations */}
          {recommendations.length > 0 && (
            <div className="apex-cart-recs" aria-label="Recommended products">
              <div className="apex-cart-recs-heading">You may like</div>
              <div className="apex-cart-recs-grid">
                {recommendations.map(rec => (
                  <button
                    key={rec.id}
                    type="button"
                    className="apex-cart-rec-card"
                    onClick={() => handleOpenProduct(rec)}
                  >
                    <div className="apex-cart-rec-media">
                      <img
                        src={rec.image || rec.images?.[0]?.src || rec.images?.[0] || ''}
                        alt={formatProductTitle(rec.name) || rec.name}
                        loading="lazy"
                      />
                    </div>
                    <div className="apex-cart-rec-title">{formatProductTitle(rec.name) || rec.name}</div>
                    <div className="apex-cart-rec-price">{formatPrice(rec, currency)}</div>
                  </button>
                ))}
              </div>
            </div>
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
                  <button
                    type="button"
                    className="apex-cart-promo-hint-btn"
                    onClick={() => {
                      setInputPromo('APEX10');
                      applyPromoCode('APEX10');
                    }}
                  >
                    <span>⚡ Available code:</span> <strong>APEX10</strong> (Tap to apply 10% OFF)
                  </button>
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
          </div>
        )}
      </div>
    </div>
  );
}
