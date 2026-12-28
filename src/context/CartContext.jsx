import { createContext, useContext, useState, useEffect } from 'react';

// ── 1. CORE ARCHIVAL & WAITLIST CATALOGUE (Main Website / The ARC) ──
export const LOCAL_PRODUCTS = [
  {
    id: 'ebook-salary-trap',
    name: 'The Salary Trap',
    category: 'Digital',
    priceINR: 44900,           // ₹449
    priceUSD: 599,             // $5.99
    image: 'https://thearc-rev.online/mockups/ebook_ipad_mockup.png',
    fabricTag: 'Instant PDF Delivery',
    specTag: 'The 5-Engine Blueprint // 240+ Pages',
    desc: 'The definitive guide to escaping the predictable life. Instant PDF delivery after payment.',
    sizes: [],
    requiresSize: false,
    digital: true,
    printroveId: null,
  },
  {
    id: 'journal-arc',
    name: 'The Arc Journal',
    category: 'Stationery',
    priceINR: 99900,           // ₹999
    priceUSD: 2499,            // $24.99
    image: 'https://thearc-rev.online/mockups/journal_desk_mockup.png',
    fabricTag: '192 Archival Pages',
    specTag: 'A5 Hardbound // Blind Debossed Cover',
    desc: 'A5. 192 archival acid-free pages. Built for time-audits, goal-logs, and daily discipline. Ships under The Arc brand.',
    sizes: [],
    requiresSize: false,
    printroveId: null,
    waitlist: false,
  },
  {
    id: 'planner-arc',
    name: 'The Arc Planner',
    category: 'Stationery',
    priceINR: 69900,           // ₹699
    priceUSD: 1999,            // $19.99
    image: 'https://thearc-rev.online/mockups/planner_hardbound_mockup.png',
    fabricTag: 'Structured Daily & Weekly',
    specTag: 'Flat-Writing Hardcover // 192 Pages',
    desc: '192-page daily & weekly structured planner. Spiral bound for flat writing. The ultimate discipline system.',
    sizes: [],
    requiresSize: false,
    printroveId: null,
    waitlist: false,
  },
  {
    id: 'habit-tracker-arc',
    name: 'The Arc Habit Tracker',
    category: 'Stationery',
    priceINR: 49900,           // ₹499
    priceUSD: 1499,            // $14.99
    image: 'https://thearc-rev.online/mockups/habit_tracker_mockup.png',
    fabricTag: 'Compact Digest Format',
    specTag: 'Perfect Bound // Daily Consistency Digest',
    desc: 'Track your discipline daily. Digest format, perfect bound for easy carrying. Simple, effective, and beautiful.',
    sizes: [],
    requiresSize: false,
    printroveId: null,
    waitlist: false,
  },
  {
    id: 'hoodie-black-v2',
    name: 'Arc Black v2',
    category: 'Apparel',
    priceINR: 349900,
    priceUSD: 4499,
    image: 'https://thearc-rev.online/mockups/hoodie_arc_black_v2.png',
    fabricTag: 'Heavyweight Fleece',
    specTag: 'Custom Red Cords // Brushed Aglets',
    desc: 'Premium cut-and-sew heavyweight fleece. Custom red cords, brushed steel aglets.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    requiresSize: true,
    waitlist: true,
  },
  {
    id: 'hoodie-black-v4',
    name: 'Arc Black v4',
    category: 'Apparel',
    priceINR: 349900,
    priceUSD: 4499,
    image: 'https://thearc-rev.online/mockups/hoodie_arc_black_v4.png',
    fabricTag: 'Heavyweight Fleece',
    specTag: 'Dark Aesthetics // Custom Hardware',
    desc: 'Premium cut-and-sew heavyweight fleece. Subtle dark aesthetics, custom hardware.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    requiresSize: true,
    waitlist: true,
  },
  {
    id: 'hoodie-white',
    name: 'Arc White',
    category: 'Apparel',
    priceINR: 349900,
    priceUSD: 4499,
    image: 'https://thearc-rev.online/mockups/hoodie_arc_white.png',
    fabricTag: 'Off-White Fleece',
    specTag: 'Crimson Arc Lettering // Premium Fit',
    desc: 'Heavyweight off-white cotton fleece. "The Arc" in crimson — understated, premium.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    requiresSize: true,
    waitlist: true,
  },
  {
    id: 'hoodie-red',
    name: 'Arc Red',
    category: 'Apparel',
    priceINR: 349900,
    priceUSD: 4499,
    image: 'https://thearc-rev.online/mockups/hoodie_arc_red.png',
    fabricTag: 'Crimson Fleece',
    specTag: 'Bold Architectural Fit // Cut & Sew',
    desc: 'Deep crimson hoodie. The Arc in its boldest form. Premium cut-and-sew.',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    requiresSize: true,
    waitlist: true,
  }
];

// ── Currency detection ──────────────────────────────────────────────
export function useUserCurrency() {
  const [currency, setCurrency] = useState('INR');
  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz && (tz.includes('Kolkata') || tz.includes('Calcutta') || tz.includes('India'))) setCurrency('INR');
      else setCurrency('USD');
    } catch {
      setCurrency('INR');
    }
  }, []);
  return currency;
}

export function formatPrice(product, currency) {
  if (!product) return '';
  if (currency === 'INR') {
    const val = typeof product.priceINR === 'number' ? product.priceINR : 0;
    return `₹${(val / 100).toLocaleString('en-IN')}`;
  }
  const val = typeof product.priceUSD === 'number' ? product.priceUSD : 0;
  return `$${(val / 100).toFixed(2)}`;
}

export const defaultCartState = {
  products: LOCAL_PRODUCTS,
  loadingProducts: false,
  items: [],
  addItem: () => {},
  removeItem: () => {},
  updateQty: () => {},
  clearCart: () => {},
  cartOpen: false,
  setCartOpen: () => {},
  totalItems: 0,
  getTotal: () => 0,
  checkoutWithShopify: () => {},
  promoCode: '',
  promoDiscount: null,
  promoLoading: false,
  promoError: null,
  applyPromoCode: async () => ({ success: false }),
  removePromoCode: () => {},
};

export const CartContext = createContext(defaultCartState);

// ── Cart Provider ──────────────────────────────────────────────────
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('arc_cart')) || [];
    } catch { return []; }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [products, setProducts] = useState(LOCAL_PRODUCTS);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const currency = useUserCurrency();

  const [promoCode, setPromoCode] = useState(() => {
    try {
      return localStorage.getItem('apex_promo_code') || '';
    } catch { return ''; }
  });
  const [promoDiscount, setPromoDiscount] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState(null);

  const isApex = typeof window !== 'undefined' && (
    window.location.hostname.includes('myshopify.com') ||
    window.location.hostname.includes('apex') ||
    window.location.pathname.startsWith('/apex')
  );

  useEffect(() => {
    localStorage.setItem('arc_cart', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    try {
      if (promoCode) {
        localStorage.setItem('apex_promo_code', promoCode);
      } else {
        localStorage.removeItem('apex_promo_code');
      }
    } catch (e) {
      // ignore
    }
  }, [promoCode]);

  useEffect(() => {
    const fetchShopify = async () => {
      try {
        const { fetchShopifyProducts } = await import('../utils/shopify.js');
        const shopifyProds = await fetchShopifyProducts();
        if (shopifyProds && shopifyProds.length > 0) {
          const stationeryAndDigital = LOCAL_PRODUCTS.filter(p => p.category === 'Digital' || p.category === 'Stationery');
          setProducts([
            ...shopifyProds,
            ...stationeryAndDigital
          ]);
          setLoadingProducts(false);
          return;
        }
      } catch (err) {
        console.warn('[Shopify] Fetch fallback to LOCAL_PRODUCTS', err);
      }
      setLoadingProducts(false);
    };
    fetchShopify();
  }, []);

  const getShopifyLines = (currentItems = items) => {
    return currentItems.map(i => {
      let vId = i.shopifyVariantId;
      if (!vId) {
        const prod = products.find(p => p.id === i.productId);
        if (prod?.parsedVariants?.[0]) {
          vId = prod.parsedVariants[0].shopifyVariantId || prod.parsedVariants[0].id;
        }
      }
      return vId ? { merchandiseId: vId, quantity: i.qty } : null;
    }).filter(Boolean);
  };

  // Keep promo discount state aligned with current cart lines
  useEffect(() => {
    if (promoCode && items.length > 0) {
      const lines = getShopifyLines();
      if (lines.length > 0) {
        import('../utils/shopify.js').then(({ validateShopifyDiscount }) => {
          validateShopifyDiscount(promoCode, lines, currency === 'INR' ? 'IN' : 'US')
            .then(res => {
              if (res.valid) {
                setPromoDiscount(res);
              }
            })
            .catch(() => {});
        });
      }
    } else if (items.length === 0) {
      setPromoDiscount(null);
    }
  }, [items, currency]);

  const applyPromoCode = async (code) => {
    const raw = (code || '').trim().toUpperCase();
    if (!raw) {
      setPromoError('Please enter a promo code.');
      return { success: false, message: 'Please enter a promo code.' };
    }
    setPromoLoading(true);
    setPromoError(null);

    try {
      const { validateShopifyDiscount } = await import('../utils/shopify.js');
      const lines = getShopifyLines();
      const res = await validateShopifyDiscount(raw, lines, currency === 'INR' ? 'IN' : 'US');
      if (res.valid) {
        setPromoCode(res.code);
        setPromoDiscount(res);
        setPromoError(null);
        setPromoLoading(false);
        return { success: true, ...res };
      } else {
        setPromoError(res.message);
        setPromoLoading(false);
        return { success: false, ...res };
      }
    } catch (err) {
      const errMsg = err.message || 'Error validating promo code.';
      setPromoError(errMsg);
      setPromoLoading(false);
      return { success: false, message: errMsg };
    }
  };

  const removePromoCode = () => {
    setPromoCode('');
    setPromoDiscount(null);
    setPromoError(null);
    try {
      localStorage.removeItem('apex_promo_code');
    } catch {}
  };

  const addItem = (product, size = null, color = null) => {
    const chosenSize = size || (product.sizes?.length ? product.sizes[0] : null);
    const chosenColor = color || (product.colors?.length ? product.colors[0] : null);
    const key = [product.id, chosenSize, chosenColor].filter(Boolean).join('-');

    let shopifyVariantId = null;
    let matchedVariant = null;
    if (product.parsedVariants && product.parsedVariants.length > 0) {
      matchedVariant = product.parsedVariants.find(v => 
        (!chosenSize || v.size === chosenSize) && 
        (!chosenColor || v.color === chosenColor)
      ) || product.parsedVariants[0];
      if (matchedVariant?.shopifyVariantId || (typeof matchedVariant?.id === 'string' && matchedVariant.id.startsWith('gid://shopify'))) {
        shopifyVariantId = matchedVariant.shopifyVariantId || matchedVariant.id;
      }
    }

    const snapPriceINR = (matchedVariant?.priceINR > 0 ? matchedVariant.priceINR : product.priceINR) || 0;
    const snapPriceUSD = (matchedVariant?.priceUSD > 0 ? matchedVariant.priceUSD : product.priceUSD) || 0;
    const snapImage = matchedVariant?.image || product.image || (product.images?.[0]?.src || product.images?.[0]) || '';

    setItems(prev => {
      const existing = prev.find(i => i.key === key);
      if (existing) {
        return prev.map(i => i.key === key ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, {
        key,
        productId: product.id,
        name: product.name || '',
        priceINR: snapPriceINR,
        priceUSD: snapPriceUSD,
        image: snapImage,
        size: chosenSize,
        color: chosenColor,
        qty: 1,
        shopifyVariantId,
        isShopify: product.isShopify,
        category: product.category,
      }];
    });
    setCartOpen(true);
  };

  const removeItem = (key) => {
    setItems(prev => prev.filter(i => i.key !== key));
  };

  const updateQty = (key, qty) => {
    if (qty < 1) {
      removeItem(key);
      return;
    }
    setItems(prev => prev.map(i => i.key === key ? { ...i, qty } : i));
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);

  const resolveItemPrice = (item, curr) => {
    const product = products.find(p => p.id === item.productId);
    if (product) {
      const variant = product.parsedVariants?.find(v =>
        (item.shopifyVariantId && (v.shopifyVariantId === item.shopifyVariantId || v.id === item.shopifyVariantId)) ||
        ((!item.size || v.size === item.size) && (!item.color || v.color === item.color))
      );
      const livePrice = curr === 'INR'
        ? (variant?.priceINR > 0 ? variant.priceINR : product.priceINR)
        : (variant?.priceUSD > 0 ? variant.priceUSD : product.priceUSD);
      if (livePrice > 0) return livePrice;
    }
    return curr === 'INR' ? (item.priceINR || 0) : (item.priceUSD || 0);
  };

  const getTotal = (curr) => {
    return items.reduce((sum, item) => {
      return sum + resolveItemPrice(item, curr) * item.qty;
    }, 0);
  };

  const checkoutWithShopify = async () => {
    // If running on Shopify or containing Shopify variants, redirect to Shopify Checkout
    const hasShopifyItems = items.some(i => i.shopifyVariantId || i.isShopify);
    if (hasShopifyItems || isApex) {
      const shopifyLines = getShopifyLines();

      if (shopifyLines.length > 0) {
        try {
          const { redirectToShopifyCheckout } = await import('../utils/shopify.js');
          const appliedDiscounts = promoCode ? [promoCode] : [];
          await redirectToShopifyCheckout(
            shopifyLines,
            currency === 'INR' ? 'IN' : 'US',
            appliedDiscounts
          );
          return;
        } catch (err) {
          console.warn("Shopify checkout redirection error:", err);
        }
      }
    }

    // Default Main Website Cashfree checkout
    window.location.href = '/checkout';
  };

  const displayProducts = products.map(p => {
    if (p.id === 'planner-arc') {
      return {
        ...p,
        image: currency === 'INR' 
          ? 'https://thearc-rev.online/mockups/planner_hardbound_mockup.png' 
          : 'https://thearc-rev.online/mockups/planner_mockup.png',
        desc: currency === 'INR' 
          ? '192-page daily & weekly structured planner. Premium hardcover edition for flat writing. The ultimate discipline system.'
          : '192-page daily & weekly structured planner. Spiral bound for flat writing. The ultimate discipline system.'
      };
    }
    return p;
  });

  return (
    <CartContext.Provider value={{
      products: displayProducts,
      loadingProducts,
      items,
      addItem,
      removeItem,
      updateQty,
      clearCart,
      cartOpen,
      setCartOpen,
      totalItems,
      getTotal,
      resolveItemPrice,
      checkoutWithShopify,
      promoCode,
      promoDiscount,
      promoLoading,
      promoError,
      applyPromoCode,
      removePromoCode,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  return ctx || defaultCartState;
}