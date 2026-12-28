import { findSelectedVariant, selectionCanBePurchased } from '../utils/variantAvailability.js';
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  STYLING_OPTIONS, filterStylingImages, hasBothStylingLooks, imageSrc,
  imagesForVariantColor, productEntryStylingLook,
} from '../utils/styling.js';
import { formatProductTitle } from '../utils/formatTitle.js';
import { getBagRecommendations } from '../utils/recommendations.js';
import { parseProductTabs } from '../utils/productTabs.js';
import { useCart, formatPrice, useUserCurrency } from '../context/CartContext';
import ApexHeader from '../components/ApexHeader';
import './ApexStorefront.css';
import './ProductPage.css';

function parseSizeTable(content) {
  if (!content) return null;
  const match = content.match(/SIZE\s+(CHEST|WIDTH)\s+LENGTH/i);
  if (!match) return null;

  const prefix = content.substring(0, match.index);
  const cleanSubtitle = prefix
    .replace(/^[—–-]\s*/, '')
    .replace(/\+?\s*Tap to view measurements/i, '')
    .trim();

  const afterHeader = content.substring(match.index + match[0].length);
  const rawTokens = afterHeader.replace(/\*.*$/, '').trim().split(/\s+/);

  const rows = [];
  for (let i = 0; i < rawTokens.length; i += 3) {
    if (rawTokens[i] && rawTokens[i + 1] && rawTokens[i + 2]) {
      rows.push({
        size: rawTokens[i],
        chest: rawTokens[i + 1],
        length: rawTokens[i + 2]
      });
    }
  }

  if (rows.length === 0) return null;

  const noteMatch = content.match(/(\*.*)/i);
  const note = noteMatch ? noteMatch[1].trim() : '';

  return {
    subtitle: cleanSubtitle,
    headerCol2: match[1].toUpperCase(),
    rows,
    note
  };
}

function parseProductDescription(rawDesc) {
  if (!rawDesc) return { intro: '', sections: [] };

  const sectionRegex = /(FABRIC\s*&\s*BUILD\s*SPECS:|FABRIC\s*&\s*SPECS:|THE\s*ARTISTRY:|FIT\s*&\s*STYLING:|FIT\s*&\s*SIZING:|CARE:|KEY\s*FEATURES:|📐\s*SIZE\s*GUIDE(?:\s*\([^)]*\))?:?)/gi;
  const matches = [...rawDesc.matchAll(sectionRegex)];

  if (matches.length === 0) {
    return {
      intro: rawDesc,
      sections: []
    };
  }

  const intro = rawDesc.substring(0, matches[0].index).trim();
  const sections = [];

  for (let i = 0; i < matches.length; i++) {
    const rawHeading = matches[i][0].replace(/[:📐]/g, '').trim();
    const start = matches[i].index + matches[i][0].length;
    const end = (i + 1 < matches.length) ? matches[i + 1].index : rawDesc.length;
    const content = rawDesc.substring(start, end).trim();

    let title = rawHeading;
    if (/FABRIC/i.test(rawHeading)) title = 'Fabric & Specifications';
    else if (/ARTISTRY/i.test(rawHeading)) title = 'The Artistry & Print';
    else if (/FIT/i.test(rawHeading)) title = 'Fit & Styling Guide';
    else if (/CARE/i.test(rawHeading)) title = 'Care & Longevity';
    else if (/SIZE\s*GUIDE/i.test(rawHeading)) title = 'Size Dimensions';
    else if (/KEY\s*FEATURES/i.test(rawHeading)) title = 'Key Specifications';

    let items = null;
    let sizeTable = null;

    if (/SIZE\s*GUIDE/i.test(rawHeading) || /SIZE/i.test(title)) {
      sizeTable = parseSizeTable(content);
    } else if (/FABRIC/i.test(rawHeading) || /KEY\s*FEATURES/i.test(rawHeading)) {
      const splitItems = content.split(/(?=(?:Material|Design|Hardware|Print|Trim|Storage|Sole|Upper|Construction|Insole|Outsole|Lining|Closure|Fit):)/i);
      if (splitItems.length > 1) {
        items = splitItems.map(item => {
          const colonIdx = item.indexOf(':');
          if (colonIdx !== -1) {
            return {
              label: item.substring(0, colonIdx).trim(),
              value: item.substring(colonIdx + 1).replace(/\.\s*$/, '').trim()
            };
          }
          return { label: '', value: item.replace(/\.\s*$/, '').trim() };
        }).filter(it => it.value || it.label);
      }
    }

    sections.push({
      id: `sec-${i}`,
      title,
      rawContent: content,
      items,
      sizeTable
    });
  }

  sections.push({
    id: 'sec-shipping',
    title: 'Complimentary Priority Delivery',
    rawContent: 'Priority courier dispatch within 24–48 hours across India & worldwide. Hand-packaged in APEX custom matte-black archival packaging with tamper-evident seal.'
  });

  return { intro, sections };
}

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedLook = productEntryStylingLook(new URLSearchParams(location.search).get('styling'));
  const [stylingLook, setStylingLook] = useState(requestedLook);
  const { products = [], loadingProducts = false, addItem = () => {}, promoCode = '' } = useCart() || {};
  const currency = useUserCurrency();
  
  const [product, setProduct] = useState(null);
  const [mainImage, setMainImage] = useState('');
  
  const [selectedSize, setSelectedSize] = useState('');
  const [sizeError, setSizeError] = useState(false);
  
  const [selectedColor, setSelectedColor] = useState('');
  const [colorError, setColorError] = useState(false);

  // Unified tabbed product panel state + Size Guide modal
  const [activeInfoTab, setActiveInfoTab] = useState('details'); // 'details' | 'washcare' | 'shipping'
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const infoTabs = [
    { id: 'details', label: 'Details & Description' },
    { id: 'washcare', label: 'Washcare' },
    { id: 'shipping', label: 'Shipping' },
  ];

  const handleInfoTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = infoTabs[(idx + 1) % infoTabs.length];
      setActiveInfoTab(next.id);
      document.getElementById(`apex-info-tab-${next.id}`)?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = infoTabs[(idx - 1 + infoTabs.length) % infoTabs.length];
      setActiveInfoTab(prev.id);
      document.getElementById(`apex-info-tab-${prev.id}`)?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveInfoTab(infoTabs[0].id);
      document.getElementById(`apex-info-tab-${infoTabs[0].id}`)?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveInfoTab(infoTabs[infoTabs.length - 1].id);
      document.getElementById(`apex-info-tab-${infoTabs[infoTabs.length - 1].id}`)?.focus();
    }
  };

  useEffect(() => {
    if (!sizeGuideOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSizeGuideOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sizeGuideOpen]);

  useEffect(() => {
    if (!loadingProducts) {
      const p = products.find(p => p.id === id || p.handle === id || p.shopifyId === id);
      if (p) {
        setProduct(p);
        const initialColor = p.colors?.[0] || '';
        setSelectedColor(initialColor);
        const initialGallery = p.hasStylingViews
          ? imagesForVariantColor(p.images, p.parsedVariants, initialColor)
          : [];
        const initialLead = filterStylingImages(initialGallery, requestedLook)[0];
        const initImg = imageSrc(initialLead)
          || (p.colorImages && initialColor && p.colorImages[initialColor]) || p.image;
        setMainImage(initImg);
        if (p.sizes && p.sizes.length > 0) {
          setSelectedSize(p.sizes[0]);
        }
      }
    }
  }, [id, products, loadingProducts]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [id]);

  useEffect(() => {
    if (product?.name) {
      document.title = `${formatProductTitle(product.name)} | APEX by The ARC`;
    }
  }, [product]);

  useEffect(() => {
    setStylingLook(requestedLook);
  }, [id, requestedLook]);

  if (loadingProducts) {
    return (
      <>
        <ApexHeader />
        <div className="product-page-loading" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          Loading Product...
        </div>
      </>
    );
  }

  if (!product) {
    return (
      <>
        <ApexHeader />
        <div className="product-page-empty" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
          <h1>Product Not Found</h1>
          <button 
            type="button" 
            className="back-link" 
            onClick={() => navigate('/')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', font: 'inherit', color: 'inherit' }}
          >
            ← Return to APEX Collection
          </button>
        </div>
      </>
    );
  }

  const selectedVariant = findSelectedVariant(product.parsedVariants, selectedSize, selectedColor);
  const canPurchase = selectionCanBePurchased(product, selectedSize, selectedColor);

  const originalGallery = product.images || [product.image];
  const colorGallery = imagesForVariantColor(originalGallery, product.parsedVariants, selectedColor);
  const canSwitchStyling = product.hasStylingViews && hasBothStylingLooks(colorGallery);
  const galleryEntries = canSwitchStyling
    ? filterStylingImages(colorGallery, stylingLook)
    : colorGallery;
  const allImages = galleryEntries.map(imageSrc).filter(Boolean);
  const displayedImage = canSwitchStyling && !allImages.includes(mainImage)
    ? allImages[0] : mainImage;
  const mainAlt = galleryEntries.find(img => imageSrc(img) === displayedImage)?.altText;

  const handleStylingSelect = (look) => {
    setStylingLook(look);
    const lead = filterStylingImages(colorGallery, look)[0];
    if (lead) setMainImage(imageSrc(lead));
  };

  const handleColorSelect = (c) => {
    setSelectedColor(c);
    setColorError(false);
    
    if (product.colorImages && product.colorImages[c]) {
      setMainImage(product.colorImages[c]);
      return;
    }

    if (product.parsedVariants) {
      const matchingVariant = product.parsedVariants.find(v => v.color === c);
      if (matchingVariant?.image) {
        setMainImage(matchingVariant.image);
      } else if (matchingVariant && product.images) {
        const matchingImage = product.images.find(img => img.variantIds && img.variantIds.includes(matchingVariant.id));
        if (matchingImage?.src) setMainImage(matchingImage.src);
      }
    }
  };

  const handleAddToCart = () => {
    let hasError = false;
    
    if (product.requiresSize && !selectedSize) {
      setSizeError(true);
      setTimeout(() => setSizeError(false), 2000);
      hasError = true;
    }
    if (product.requiresColor && !selectedColor) {
      setColorError(true);
      setTimeout(() => setColorError(false), 2000);
      hasError = true;
    }
    
    if (hasError || !canPurchase) return;

    addItem(product, selectedSize, selectedColor);
  };

  const handleInstantBuy = async () => {
    let hasError = false;
    if (product.requiresSize && !selectedSize) {
      setSizeError(true);
      setTimeout(() => setSizeError(false), 2000);
      hasError = true;
    }
    if (product.requiresColor && !selectedColor) {
      setColorError(true);
      setTimeout(() => setColorError(false), 2000);
      hasError = true;
    }
    if (hasError || !canPurchase) return;

    if (product.parsedVariants) {
      const match = selectedVariant;
      const vId = match?.shopifyVariantId || (typeof match?.id === 'string' && match.id.startsWith('gid://shopify') ? match.id : null);
      if (vId) {
        try {
          const { redirectToShopifyCheckout } = await import('../utils/shopify.js');
          const appliedDiscounts = promoCode ? [promoCode] : ['APEX10'];
          await redirectToShopifyCheckout(
            [{ merchandiseId: vId, quantity: 1 }],
            currency === 'INR' ? 'IN' : 'US',
            appliedDiscounts
          );
          return;
        } catch (err) {
          console.warn("Direct checkout error", err);
        }
      }
    }
    addItem(product, selectedSize, selectedColor);
  };

  const { intro, sections } = parseProductDescription(product.desc);
  const parsedTabs = parseProductTabs(product.desc);
  const parsedSizeSection = sections.find(s => s.sizeTable);
  const relatedProducts = getBagRecommendations(products, [{ productId: product.id }], 4);
  const specChips = [
    product.fabricTag,
    product.category,
    product.hasStylingViews ? 'Unisex' : (product.gender && product.gender !== 'Unisex' ? product.gender : null),
    ...(product.specTag ? product.specTag.split('//').map(s => s.trim()).slice(0, 1) : []),
  ].filter(Boolean).slice(0, 4);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <>
      <ApexHeader />
      <div className="product-page">
        <div className="product-page-header">
          <button 
            type="button" 
            className="back-link"
            onClick={handleBack}
            style={{ 
              background: 'none', 
              border: 'none', 
              cursor: 'pointer', 
              padding: '0.5rem 0',
              font: 'inherit',
              color: 'inherit'
            }}
          >
            ← Back to APEX Collection
          </button>
        </div>
      
      <div className="product-layout">
        {/* Left Col: Desktop 2-column side-by-side tall gallery + Mobile single gallery with thumbnails */}
        <div className="product-gallery-section">
          {canSwitchStyling && (
            <div className="product-styling-switch product-styling-switch-top">
              <div className="product-styling-kicker">Unisex Styling Preview</div>
              <div className="product-styling-options" role="group" aria-label="View jacket styling">
                {STYLING_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={stylingLook === value}
                    onClick={() => handleStylingSelect(value)}
                    className={`product-styling-option ${stylingLook === value ? 'active' : ''}`}
                  >{label}</button>
                ))}
              </div>
            </div>
          )}

          {/* Desktop 2-column editorial stack (Bluorng inspired) */}
          <div className="product-gallery-desktop-grid">
            {allImages.slice(0, 8).map((img, idx) => (
              <div
                key={idx}
                className={`product-desktop-tile${idx === 0 && allImages.length === 1 ? ' span-2' : ''}`}
              >
                <img
                  src={img}
                  alt={galleryEntries.find(entry => imageSrc(entry) === img)?.altText || `${formatProductTitle(product.name)} view ${idx + 1}`}
                  loading={idx < 4 ? 'eager' : 'lazy'}
                  decoding="async"
                />
              </div>
            ))}
          </div>

          {/* Mobile swipe/thumbnail gallery */}
          <div className="product-gallery product-gallery-mobile-only">
            <div className="main-image-container">
              <img src={displayedImage} alt={mainAlt || formatProductTitle(product.name)} className="main-image" />
            </div>
            {allImages.length > 1 && (
              <div className="thumbnail-list">
                {allImages.map((img, idx) => (
                  <button 
                    key={idx} 
                    type="button"
                    className={`thumbnail-btn ${displayedImage === img ? 'active' : ''}`}
                    onClick={() => setMainImage(img)}
                    aria-pressed={displayedImage === img}
                    aria-label={galleryEntries.find(entry => imageSrc(entry) === img)?.altText || `View photo ${idx + 1}`}
                  >
                    <img src={img} alt={`Thumbnail ${idx + 1}`} loading="eager" decoding="async" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Sticky Product Info Card */}
        <div className="product-details">
          <div className="product-info-card">
            <div className="product-info-head-row">
              <div className="product-category-label">{product.category}{product.hasStylingViews ? ' · Unisex' : ''}</div>
              <span className={`product-avail-pill${canPurchase ? ' in-stock' : ' sold-out'}`}>
                {canPurchase ? 'Available' : 'Sold Out'}
              </span>
            </div>
            <h1 className="product-title">{formatProductTitle(product.name) || product.name}</h1>
            <div className="product-price">{formatPrice(product, currency)}</div>

            {specChips.length > 0 && (
              <div className="product-spec-chips" aria-label="Product specifications">
                {specChips.map((chip, idx) => (
                  <span key={idx} className="product-spec-chip">{chip}</span>
                ))}
              </div>
            )}

            <div className="product-promo-badge">
              <span className="product-promo-tag">OFFER</span>
              <span>Code <strong>APEX10</strong> (verified at checkout)</span>
            </div>
          
            <div className="product-options">
              {product.requiresColor && (
                <div className={`option-group ${colorError ? 'error-shake' : ''}`}>
                  <div className="option-label">
                    Color {colorError && <span className="error-text">- Please select a color</span>}
                  </div>
                  <div className="option-buttons">
                    {product.colors.map(c => (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={selectedColor === c}
                        className={`option-btn ${selectedColor === c ? 'selected' : ''}`}
                        onClick={() => handleColorSelect(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.requiresSize && (
                <div className={`option-group ${sizeError ? 'error-shake' : ''}`}>
                  <div className="option-label-row">
                    <div className="option-label">
                      Size {sizeError && <span className="error-text">- Please select a size</span>}
                    </div>
                    <button
                      type="button"
                      className="product-size-guide-btn"
                      onClick={() => setSizeGuideOpen(true)}
                    >
                      Size Guide
                    </button>
                  </div>
                  <div className="option-buttons product-size-grid">
                    {product.sizes.map(s => {
                      const available = selectionCanBePurchased(product, s, selectedColor);
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={!available}
                          aria-pressed={selectedSize === s}
                          className={`option-btn product-size-cell${selectedSize === s ? ' selected' : ''}${!available ? ' sold-out' : ''}`}
                          onClick={() => { if (available) { setSelectedSize(s); setSizeError(false); } }}
                          title={!available ? `${s} — Sold out` : `Select size ${s}`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="product-actions">
              {product.waitlist ? (
                 <button className="add-to-cart-btn waitlist" onClick={() => {
                   let waitlistStr = '';
                   if (selectedSize) waitlistStr += ` for size ${selectedSize}`;
                   if (selectedColor) waitlistStr += ` in ${selectedColor}`;
                   const email = window.prompt(`Enter your email to join the waitlist${waitlistStr}:`);
                   if (email) {
                     fetch("/api/joinWaitlist", {
                       method: "POST",
                       headers: { "Content-Type": "application/json" },
                       body: JSON.stringify({ email, productId: product.id, size: selectedSize, color: selectedColor })
                     }).then(() => alert("Your intent is registered."));
                   }
                 }}>
                   Join Waitlist
                 </button>
              ) : !canPurchase ? (
                <button className="add-to-cart-btn" disabled>Sold Out</button>
              ) : (
                <div className="product-action-stack">
                  <button className="add-to-cart-btn" onClick={handleAddToCart}>
                    Add to Bag
                  </button>
                  <button
                    className="add-to-cart-btn instant-buy"
                    onClick={handleInstantBuy}
                  >
                    Buy Now →
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Standalone Trust Strip Card (Bluorng-style 10px stacked gap) */}
          <div className="product-trust-card" aria-label="Store policies">
            <div className="product-trust-col">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7zM6.5 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM17.5 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" /></svg>
              <span>Made-to-Order</span>
            </div>
            <a href="/refunds" className="product-trust-col">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.5M4 4v4.5h4.5" /></svg>
              <span>Store Policy</span>
            </a>
            <div className="product-trust-col">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.8-3 8.9-7 10-4-1.1-7-5.2-7-10V6l7-3z" /><path d="m9 12 2 2 4-4" /></svg>
              <span>Secure Checkout</span>
            </div>
          </div>

          {/* Card 3: Unified Dark 3-Tab Product Information Panel (Directly inside RIGHT column) */}
          <section className="product-info-tabs-panel" aria-label="Product information">
            <div className="product-info-tablist" role="tablist" aria-label="Product information tabs">
              {infoTabs.map((tab, idx) => {
                const isSelected = activeInfoTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`apex-info-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`apex-info-tabpanel-${tab.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    className={`product-info-tab${isSelected ? ' active' : ''}`}
                    onClick={() => setActiveInfoTab(tab.id)}
                    onKeyDown={(e) => handleInfoTabKeyDown(e, idx)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="product-info-tabbody">
              {activeInfoTab === 'details' && (
                <div
                  id="apex-info-tabpanel-details"
                  role="tabpanel"
                  aria-labelledby="apex-info-tab-details"
                  className="product-info-tabpanel"
                >
                  {parsedTabs.specs.length > 0 && (
                    <div className="product-info-spec-grid">
                      {parsedTabs.specs.map((spec) => (
                        <div key={spec.label} className="product-info-spec-item">
                          <div className="product-info-spec-label">{spec.label}</div>
                          <div className="product-info-spec-value">{spec.value}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="product-info-desc-block">
                    <div className="product-info-spec-label">Product Details</div>
                    {parsedTabs.descriptionParagraphs.length > 0 ? (
                      parsedTabs.descriptionParagraphs.map((para, i) => (
                        <p key={i} className="product-info-desc-copy">{para}</p>
                      ))
                    ) : (
                      <p className="product-info-desc-copy">
                        Detailed description is not currently published on this Shopify listing.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {activeInfoTab === 'washcare' && (
                <div
                  id="apex-info-tabpanel-washcare"
                  role="tabpanel"
                  aria-labelledby="apex-info-tab-washcare"
                  className="product-info-tabpanel"
                >
                  <div className="product-info-spec-label">Wash &amp; Care Instructions</div>
                  {parsedTabs.careText ? (
                    <p className="product-info-desc-copy">{parsedTabs.careText}</p>
                  ) : (
                    <p className="product-info-desc-copy">
                      Specific garment care instructions are not listed on this product page yet. Please check the inner garment care label or{' '}
                      <a href="/contact" className="product-info-inline-link">contact our concierge desk</a> before washing.
                    </p>
                  )}
                </div>
              )}

              {activeInfoTab === 'shipping' && (
                <div
                  id="apex-info-tabpanel-shipping"
                  role="tabpanel"
                  aria-labelledby="apex-info-tab-shipping"
                  className="product-info-tabpanel"
                >
                  <div className="product-info-spec-label">Shipping &amp; Made-to-Order Policy</div>
                  <p className="product-info-desc-copy">
                    APEX pieces are produced to order after payment confirmation. Shipping options, delivery timelines, and cancellation eligibility are calculated at checkout and governed by our store policy.
                  </p>
                  <div className="product-info-policy-links">
                    <a href="/refunds" className="product-info-policy-btn">
                      View Policy →
                    </a>
                    <a href="/contact" className="product-info-inline-link">
                      Contact Concierge
                    </a>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* ── "You may also like" Real Shopify Product Row ── */}
      {relatedProducts.length > 0 && (
        <section className="product-related-section" aria-label="You may also like">
          <div className="product-related-head">
            <div>
              <div className="product-details-eyebrow">Curated Pairing</div>
              <h2 className="product-related-title">You may also like</h2>
            </div>
            <button
              type="button"
              className="product-related-viewall"
              onClick={() => navigate('/#wardrobe')}
            >
              View All Collection →
            </button>
          </div>
          <div className="product-related-grid">
            {relatedProducts.map(rec => (
              <button
                key={rec.id}
                type="button"
                className="product-related-card"
                onClick={() => navigate(`/products/${rec.handle || rec.id}`)}
              >
                <div className="product-related-media">
                  <img
                    src={rec.image || rec.images?.[0]?.src || rec.images?.[0] || ''}
                    alt={formatProductTitle(rec.name) || rec.name}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="product-related-row">
                  <span className="product-related-name">{formatProductTitle(rec.name) || rec.name}</span>
                  <span className="product-related-plus" aria-hidden="true">+</span>
                </div>
                <div className="product-related-price">{formatPrice(rec, currency)}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Accessible Size Guide Modal (uses only verified Shopify product data) */}
      {sizeGuideOpen && (
        <div
          className="product-size-modal-bg"
          role="dialog"
          aria-modal="true"
          aria-label="Size Guide"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div className="product-size-modal" onClick={e => e.stopPropagation()}>
            <div className="product-size-modal-head">
              <div>
                <div className="product-size-modal-eyebrow">Sizing Reference</div>
                <h2>{formatProductTitle(product.name)}</h2>
              </div>
              <button
                type="button"
                className="product-size-modal-close"
                aria-label="Close Size Guide"
                onClick={() => setSizeGuideOpen(false)}
              >
                &times;
              </button>
            </div>
            {parsedSizeSection?.sizeTable ? (
              <div className="product-size-table-container">
                {parsedSizeSection.sizeTable.subtitle && (
                  <div className="product-size-subtitle">{parsedSizeSection.sizeTable.subtitle}</div>
                )}
                <div className="product-size-table-wrapper">
                  <table className="product-size-table">
                    <thead>
                      <tr>
                        <th>SIZE</th>
                        <th>{parsedSizeSection.sizeTable.headerCol2} (IN)</th>
                        <th>LENGTH (IN)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsedSizeSection.sizeTable.rows.map((row, idx) => (
                        <tr key={idx}>
                          <td className="size-col">{row.size}</td>
                          <td>{row.chest}</td>
                          <td>{row.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {parsedSizeSection.sizeTable.note && (
                  <p className="product-size-note">{parsedSizeSection.sizeTable.note}</p>
                )}
              </div>
            ) : (
              <p className="product-size-modal-empty">
                Detailed garment measurements are not published on this Shopify listing yet. Contact our concierge desk (<a href="/contact">Contact Us</a>) before ordering for exact fit guidance.
              </p>
            )}
          </div>
        </div>
      )}
    </div>

    <footer className="apex-footer product-page-footer">
      <div className="apex-footer-inner">
        <div className="apex-footer-brand">
          <span className="apex-footer-name">Apex</span>
          <div className="apex-footer-rule" />
          <span className="apex-footer-sub">By The ARC</span>
          <p className="apex-footer-copy">
            © {new Date().getFullYear()} APEX by The ARC. Wear what others can't.
          </p>
        </div>
        <ul className="apex-footer-links">
          <li><a href="/">Collection</a></li>
          <li><a href="/terms">Terms &amp; Conditions</a></li>
          <li><a href="/refunds">Shipping &amp; Made-to-Order Policy</a></li>
          <li><a href="/contact">Direct Concierge Desk</a></li>
        </ul>
      </div>
    </footer>
  </>
  );
}
