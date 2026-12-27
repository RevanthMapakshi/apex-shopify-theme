import { findSelectedVariant, selectionCanBePurchased } from '../utils/variantAvailability.js';
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  STYLING_OPTIONS, filterStylingImages, hasBothStylingLooks, imageSrc,
  imagesForVariantColor, productEntryStylingLook,
} from '../utils/styling.js';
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

  // Accordion state: open the first section by default
  const [openSections, setOpenSections] = useState({ 'sec-0': true });

  const toggleSection = (secId) => {
    setOpenSections(prev => ({
      ...prev,
      [secId]: !prev[secId]
    }));
  };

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
        {/* Left Col: Images */}
        <div className="product-gallery-section">
          <div className="product-gallery">
            {canSwitchStyling && (
              <div className="product-styling-switch">
                <div className="product-styling-kicker">Unisex</div>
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
            <div className="main-image-container">
              <img src={displayedImage} alt={mainAlt || product.name} className="main-image" />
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
                    <img src={img} alt={`Thumbnail ${idx}`} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Details, Options, Actions & Accordions */}
        <div className="product-details">
          <div className="product-category-label">{product.category}{product.hasStylingViews ? ' · Unisex' : ''}</div>
          <h1 className="product-title">{product.name}</h1>
          <div className="product-price">{formatPrice(product, currency)}</div>

          <div className="product-promo-badge">
            <span className="product-promo-tag">OFFER</span>
            <span>Use <strong>APEX10</strong> for 10% OFF at checkout</span>
          </div>
          
          {intro && (
            <div className="product-editorial-intro">
              <p>{intro}</p>
            </div>
          )}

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
                <div className="option-label">
                  Size {sizeError && <span className="error-text">- Please select a size</span>}
                </div>
                <div className="option-buttons">
                  {product.sizes.map(s => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={selectedSize === s}
                      className={`option-btn ${selectedSize === s ? 'selected' : ''}`}
                      onClick={() => { setSelectedSize(s); setSizeError(false); }}
                    >
                      {s}
                    </button>
                  ))}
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
              <button className="add-to-cart-btn" disabled>Sold out</button>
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
          
          <div className="product-trust">
             <div className="trust-row"><a href="/refunds">Shipping &amp; returns</a></div>
             <div className="trust-row"><a href="/contact">Contact concierge</a></div>
          </div>

          {/* ── MINIMAL ARCHITECTURAL ACCORDIONS ── */}
          {sections.length > 0 && (
            <div className="product-accordions">
              {sections.map(sec => {
                const isOpen = !!openSections[sec.id];
                return (
                  <div key={sec.id} className={`product-accordion-item ${isOpen ? 'open' : ''}`}>
                    <button
                      type="button"
                      className="product-accordion-header"
                      onClick={() => toggleSection(sec.id)}
                      aria-expanded={isOpen}
                    >
                      <span className="product-accordion-title">{sec.title}</span>
                      <span className="product-accordion-icon">{isOpen ? '−' : '+'}</span>
                    </button>
                    {isOpen && (
                      <div className="product-accordion-content">
                        {sec.sizeTable ? (
                          <div className="product-size-table-container">
                            {sec.sizeTable.subtitle && (
                              <div className="product-size-subtitle">{sec.sizeTable.subtitle}</div>
                            )}
                            <div className="product-size-table-wrapper">
                              <table className="product-size-table">
                                <thead>
                                  <tr>
                                    <th>SIZE</th>
                                    <th>{sec.sizeTable.headerCol2} (IN)</th>
                                    <th>LENGTH (IN)</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {sec.sizeTable.rows.map((row, idx) => (
                                    <tr key={idx}>
                                      <td className="size-col">{row.size}</td>
                                      <td>{row.chest}</td>
                                      <td>{row.length}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            {sec.sizeTable.note && (
                              <p className="product-size-note">{sec.sizeTable.note}</p>
                            )}
                          </div>
                        ) : sec.items ? (
                          <ul className="product-spec-list">
                            {sec.items.map((it, idx) => (
                              <li key={idx} className="product-spec-row">
                                {it.label && <strong className="product-spec-label">{it.label}: </strong>}
                                <span className="product-spec-value">{it.value}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="product-spec-text">{sec.rawContent}</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

        </div>
      </div>
    </div>
  </>
  );
}
