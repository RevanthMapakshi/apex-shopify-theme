import { supportsBomberStyling } from './styling.js';

// ── APEX by The ARC — Shopify Storefront API Client ──────────────────────────
export const SHOPIFY_STORE_DOMAIN = '7pa67t-b7.myshopify.com';
export const SHOPIFY_STOREFRONT_TOKEN = '35d14ff4a8404121ef461b675f002932';
export const SHOPIFY_API_VERSION = '2026-10';

const GRAPHQL_ENDPOINT = `https://${SHOPIFY_STORE_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`;

export function stripGsm(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/\b\d+\s*GSM\b/gi, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export async function shopifyFetch(query, variables = {}) {
  const res = await fetch(GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': SHOPIFY_STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`Shopify API error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(json.errors.map(e => e.message).join(', '));
  }
  return json.data;
}

/**
 * Streetwear Product Gallery Image Ranker (Phase 1)
 * Extracts the image role based on recognized naming patterns.
 * Ordering Hierarchy:
 *   1. Clean Ghost-Mannequin Front (isolated garment front shot)
 *   2. Clean Ghost-Mannequin Back (full back graphic artwork)
 *   3. Editorial / Lookbook / Duo Hero
 *   4. Male Model Front
 *   5. Male Model Back
 *   6. Female Model Front
 *   7. Female Model Back
 *   999. Unranked / Unrecognized metadata
 */
export function getProductImageRank(url) {
  if (!url || typeof url !== 'string') return 999;
  const clean = decodeURIComponent(url.split('?')[0].toLowerCase());
  const fn = clean.substring(clean.lastIndexOf('/') + 1);

  // 1. Clean ghost-mannequin front
  if (fn.includes('ghost_mannequin_front') || (fn.includes('front_ghost') && !fn.includes('back'))) {
    return 1;
  }
  // 2. Ghost-mannequin back
  if (fn.includes('ghost_mannequin_back') || (fn.includes('back_ghost') && !fn.includes('front'))) {
    return 2;
  }
  // 3. Duo Hero / Editorial Lookbook
  if (fn.includes('duo_hero') || fn.includes('lookbook')) {
    return 3;
  }
  // 6 & 7. Female Model Shots (checked before male to avoid substring collision)
  if (fn.includes('female_front')) {
    return 6;
  }
  if (fn.includes('female_back')) {
    return 7;
  }
  // 4 & 5. Male Model Shots
  if (!fn.includes('female') && fn.includes('male_front')) {
    return 4;
  }
  if (!fn.includes('female') && fn.includes('male_back')) {
    return 5;
  }

  return 999;
}

/**
 * Sorts product gallery images according to the streetwear presentation hierarchy.
 * Includes a safe fallback that preserves original Shopify API ordering if no
 * recognized metadata is present, or for footwear/accessories with custom indexing.
 */
export function sortProductImages(rawImages, isFootwear = false) {
  if (!rawImages || rawImages.length <= 1) return rawImages || [];
  // Footwear uses strict fixed index pairing (0: Clean White, 1: Stealth Black)
  if (isFootwear) return rawImages;

  const ranks = rawImages.map(url => getProductImageRank(url));
  const hasRecognizableRoles = ranks.some(r => r < 999);

  // Safe fallback: preserve exact Shopify order if images lack recognized role metadata
  if (!hasRecognizableRoles) {
    return rawImages;
  }

  // Stable sort by rank, preserving original relative index for ties/unranked items
  const indexed = rawImages.map((url, idx) => ({ url, rank: ranks[idx], idx }));
  indexed.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    return a.idx - b.idx;
  });

  return indexed.map(item => item.url);
}

export async function fetchShopifyProducts() {
  const query = `
    {
      products(first: 50) {
        edges {
          node {
            id
            title
            handle
            descriptionHtml
            tags
            productType
            priceRange {
              minVariantPrice {
                amount
                currencyCode
              }
            }
            images(first: 20) {
              edges {
                node {
                  url
                  altText
                }
              }
            }
            options {
              name
              values
            }
            variants(first: 50) {
              edges {
                node {
                  id
                  title
                  availableForSale
                  price {
                    amount
                    currencyCode
                  }
                  selectedOptions {
                    name
                    value
                  }
                  image {
                    url
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  const data = await shopifyFetch(query);
  if (!data?.products?.edges) return [];

  const unrankedProducts = data.products.edges.map(({ node: p }) => {
    const titleUpper = p.title.toUpperCase();
    const isSignature = titleUpper.includes('SIGNATURE');

    const pType = (p.productType || '').toUpperCase();
    const tagsUpper = (p.tags || []).map(t => (t || '').toUpperCase());

    const isFootwear = 
      pType.includes('SHOE') || 
      pType.includes('FOOTWEAR') || 
      pType.includes('SNEAKER') ||
      tagsUpper.includes('FOOTWEAR') ||
      tagsUpper.includes('SHOES') ||
      titleUpper.includes('SNEAKER') ||
      titleUpper.includes('HIGH TOP') ||
      titleUpper.includes('HIGH-TOP') ||
      titleUpper.includes('LOW TOP') ||
      titleUpper.includes('LOW-TOP') ||
      titleUpper.includes('SLIP-ON');

    const isStationery =
      pType.includes('STATIONERY') ||
      tagsUpper.includes('STATIONERY') ||
      titleUpper.includes('JOURNAL') ||
      titleUpper.includes('PLANNER') ||
      titleUpper.includes('NOTEBOOK') ||
      titleUpper.includes('TRACKER');

    const isDigital =
      pType.includes('DIGITAL') ||
      tagsUpper.includes('DIGITAL') ||
      titleUpper.includes('EBOOK') ||
      titleUpper.includes('SALARY TRAP');

    const isAccessory = 
      pType.includes('ACCESSOR') ||
      pType.includes('CAP') ||
      pType.includes('HAT') ||
      tagsUpper.includes('ACCESSORIES') ||
      tagsUpper.includes('CAP') ||
      tagsUpper.includes('HAT') ||
      titleUpper.includes('CAP') ||
      titleUpper.includes('HAT') ||
      titleUpper.includes('BEANIE') ||
      Boolean(p.handle && (p.handle.includes('cap') || p.handle.includes('hat')));

    let category = 'Apparel';
    if (isFootwear) {
      category = 'Footwear';
    } else if (isAccessory) {
      category = 'Accessories';
    } else if (titleUpper.includes('T-SHIRT') || titleUpper.includes('TEE') || titleUpper.includes('TOP') || pType.includes('SHIRT')) {
      category = 'T-Shirts';
    } else if (titleUpper.includes('JACKET') || titleUpper.includes('HOODIE') || pType.includes('OUTERWEAR')) {
      category = 'Outerwear';
    } else if (titleUpper.includes('SHORT')) {
      category = 'Shorts';
    } else if (isStationery) {
      category = 'Stationery';
    } else if (isDigital) {
      category = 'Digital';
    } else if (p.productType && p.productType.trim() !== '') {
      category = p.productType.trim();
    } else {
      category = 'Apparel';
    }

    const currencyCode = p.priceRange?.minVariantPrice?.currencyCode || 'INR';
    const rawAmount = parseFloat(p.priceRange?.minVariantPrice?.amount || '0');

    // ── Drop 001 Synced Pricing (Taken directly from Shopify store) ──
    let priceINR = 0;
    let priceUSD = 0;

    if (rawAmount > 0) {
      if (currencyCode === 'INR') {
        priceINR = Math.round(rawAmount * 100);
        priceUSD = Math.round((rawAmount / 83.5) * 100);
      } else {
        priceUSD = Math.round(rawAmount * 100);
        priceINR = Math.round(rawAmount * 83.5 * 100);
      }
    }

    const rawDescHtml = p.descriptionHtml || '';

    // Protect interactive accordions (<details>...</details>) containing size charts from table stripping
    const detailsBlocks = [];
    let preservedHtml = rawDescHtml.replace(/<details[\s\S]*?<\/details>/gi, (match) => {
      detailsBlocks.push(match);
      return `__DETAILS_BLOCK_${detailsBlocks.length - 1}__`;
    });

    let cleanDescHtml = preservedHtml
      .replace(/<table[^>]*>[\s\S]*?<\/table>/gi, '')
      .replace(/<p>\s*(?:&nbsp;|\s)*<\/p>/gi, '')
      .replace(/<p>\s*<br\s*\/?>\s*<\/p>/gi, '')
      .replace(/style="[^"]*"/gi, '')
      .trim();

    // If the HTML lacks paragraph tags but contains section keywords, structure it cleanly
    if (!/<(?:p|ul|li|div|br)[^>]*>/i.test(cleanDescHtml) && cleanDescHtml) {
      const parts = cleanDescHtml.split(/(FABRIC\s*&amp;?\s*BUILD\s*SPECS:|FIT\s*&amp;?\s*STYLING:|FIT\s*&amp;?\s*SIZING:|CARE:|KEY\s*FEATURES:)/i);
      let structured = '';
      for (let i = 0; i < parts.length; i++) {
        const seg = parts[i].trim();
        if (!seg) continue;
        if (/^(FABRIC\s*&amp;?\s*BUILD\s*SPECS:|FIT\s*&amp;?\s*STYLING:|FIT\s*&amp;?\s*SIZING:|CARE:|KEY\s*FEATURES:)$/i.test(seg)) {
          structured += `<p><strong>${seg}</strong></p>`;
        } else {
          structured += `<p>${seg}</p>`;
        }
      }
      if (structured) cleanDescHtml = structured;
    }

    // Restore protected accordions
    detailsBlocks.forEach((block, idx) => {
      cleanDescHtml = cleanDescHtml.replace(`__DETAILS_BLOCK_${idx}__`, block);
    });

    cleanDescHtml = cleanDescHtml.trim();

    let cleanDesc = stripGsm(
      cleanDescHtml
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim()
    );

    const originalImages = p.images?.edges?.map(e => e.node).filter(img => img?.url) || [];
    const originalFirstImage = originalImages[0]?.url || '';
    const imageMetadata = new Map(originalImages.map(img => [img.url, img.altText || '']));
    const hasStylingViews = supportsBomberStyling(p, originalImages);
    // Respect merchant-curated male/female editorial order for styled bombers.
    // Preserve all existing legacy ranking behavior for other products.
    const rawImages = hasStylingViews
      ? originalImages.map(img => img.url)
      : sortProductImages(originalImages.map(img => img.url), isFootwear);

    const sizesSet = new Set();
    const colorsSet = new Set();

    const parsedVariants = p.variants?.edges?.map(({ node: v }) => {
      let sizeVal = '';
      let colorVal = '';

      v.selectedOptions?.forEach(opt => {
        const name = opt.name.toLowerCase();
        if (name.includes('size')) sizeVal = opt.value;
        if (name.includes('color') || name.includes('colour') || name.includes('sole') || isFootwear) {
          if (isFootwear) {
            const optVal = (opt.value || '').toLowerCase();
            if (optVal.includes('white')) colorVal = 'Clean White';
            else if (optVal.includes('black')) colorVal = 'Stealth Black';
            else if (optVal.includes('sole')) colorVal = opt.value;
            else if (name.includes('color') || name.includes('sole')) colorVal = opt.value;
          } else {
            // Filter out Printify's non-selectable seam-thread auto-match label
            const rawColor = opt.value || '';
            if (!rawColor.toLowerCase().includes('seam thread') && !rawColor.toLowerCase().includes('automatically matched')) {
              colorVal = rawColor;
            }
          }
        }
      });

      if (!sizeVal && !v.selectedOptions?.length && v.title !== 'Default Title') {
        const parts = v.title.split('/').map(s => s.trim());
        for (const pt of parts) {
          if (!pt.toLowerCase().includes('seam thread') && !pt.toLowerCase().includes('automatically matched')) {
            sizeVal = pt;
            break;
          }
        }
      }

      if (isFootwear && colorVal) {
        const cLower = colorVal.toLowerCase();
        if (cLower.includes('white')) colorVal = 'Clean White';
        else if (cLower.includes('black')) colorVal = 'Stealth Black';
      }

      if (sizeVal) sizesSet.add(sizeVal);
      if (colorVal) colorsSet.add(colorVal);

      const vCurr = v.price?.currencyCode || currencyCode;
      const vAmt = parseFloat(v.price?.amount || rawAmount.toString());
      let vPriceINR = vCurr === 'INR' ? Math.round(vAmt * 100) : Math.round(vAmt * 83.5 * 100);
      let vPriceUSD = vCurr === 'USD' ? Math.round(vAmt * 100) : Math.round((vAmt / 83.5) * 100);

      if (vAmt <= 0) {
        vPriceINR = priceINR;
        vPriceUSD = priceUSD;
      }

      let variantImg = v.image?.url || null;
      if (variantImg && variantImg === originalFirstImage && rawImages[0]) {
        variantImg = rawImages[0];
      }

      return {
        id: v.id,
        shopifyVariantId: v.id,
        availableForSale: v.availableForSale,
        size: sizeVal,
        color: colorVal,
        priceINR: vPriceINR,
        priceUSD: vPriceUSD,
        image: variantImg,
      };
    }) || [];

    const APPAREL_SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL', '5XL'];
    const sizes = Array.from(sizesSet).sort((a, b) => {
      const ai = APPAREL_SIZE_ORDER.indexOf(a.toUpperCase());
      const bi = APPAREL_SIZE_ORDER.indexOf(b.toUpperCase());
      if (ai !== -1 && bi !== -1) return ai - bi;
      if (ai !== -1) return -1;
      if (bi !== -1) return 1;
      return a.localeCompare(b, undefined, { numeric: true });
    });

    const COLOR_ORDER = ['Clean White', 'Stealth Black'];
    const colors = Array.from(colorsSet).sort((a, b) => {
      if (isFootwear) {
        const ai = COLOR_ORDER.indexOf(a);
        const bi = COLOR_ORDER.indexOf(b);
        return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      }
      return a.localeCompare(b);
    });

    const N = rawImages.length;
    const half = Math.floor(N / 2);
    const whiteVariantIds = parsedVariants.filter(v => v.color === 'Clean White').map(v => v.id);
    const blackVariantIds = parsedVariants.filter(v => v.color === 'Stealth Black').map(v => v.id);

    // Build color to image map
    const colorImages = {};
    parsedVariants.forEach(v => {
      if (v.color && v.image && !colorImages[v.color]) {
        colorImages[v.color] = v.image;
      }
    });

    // In Printify footwear uploads to Shopify:
    // Index 0: Clean White main profile
    // Index 1: Stealth Black main profile
    if (isFootwear && N >= 2) {
      if (!colorImages['Clean White'] && rawImages[0]) colorImages['Clean White'] = rawImages[0];
      if (!colorImages['Stealth Black'] && rawImages[1]) colorImages['Stealth Black'] = rawImages[1];
    }

    const whiteIndices = new Set([0]);
    const blackIndices = new Set([1]);
    for (let i = 2; i < 1 + half; i++) {
      whiteIndices.add(i);
    }
    for (let i = 1 + half; i < N; i++) {
      blackIndices.add(i);
    }

    const parsedImages = rawImages.map((url, idx) => {
      let variantIds = [];
      if (isFootwear && colors.length === 2 && N >= 8) {
        if (whiteIndices.has(idx)) {
          variantIds = whiteVariantIds;
        } else if (blackIndices.has(idx)) {
          variantIds = blackVariantIds;
        } else {
          variantIds = parsedVariants.map(v => v.id);
        }
      } else {
        variantIds = parsedVariants.map(v => v.id);
      }
      return {
        src: url,
        altText: imageMetadata.get(url) || '',
        variantIds,
      };
    });

    const PRODUCT_METADATA = {
      'the-arc-origins-high-top-sneakers-signature-edition': {
        fabricTag: 'Drop 001',
        specTag: 'Dual-Density Vulcanized Sole // Signature Edition',
        tagline: 'Dual-density vulcanized rubber with 16oz duck canvas.',
      },
      'the-arc-vector-grid-high-top-sneakers-geometric-edition': {
        fabricTag: 'Drop 001',
        specTag: 'Geometric Vector Print // Vulcanized Outsole',
        tagline: 'High-frequency isometric vector grid on 16oz canvas.',
      },
      'the-arc-liquid-marble-low-top-sneakers-crimson-edition': {
        fabricTag: 'Drop 001',
        specTag: 'Crimson Fluid Marble // Low-Top Profile',
        tagline: 'Hand-lasted low-top profile with crimson fluid marble grain.',
      },
      'the-arc-urban-camo-high-top-sneakers-stealth-stripe-edition': {
        fabricTag: 'Drop 001',
        specTag: 'Stealth Urban Camo // Dual-Density Sole',
        tagline: 'Stealth stripe architectural camouflage craft silhouette.',
      },
      'the-arc-cosmic-void-high-top-sneakers-nebula-edition': {
        fabricTag: 'Drop 001',
        specTag: 'Nebula Cosmic Void // Vulcanized Rubber',
        tagline: 'Deep space cosmic nebula grain on hand-lasted canvas.',
      },
      'the-arc-kanagawa-wave-high-top-sneakers-ukiyo-e-edition': {
        fabricTag: 'Drop 001',
        specTag: 'Ukiyo-e Wave Art // Dual-Density Sole',
        tagline: 'Ukiyo-e wave art rendered across heavy canvas.',
      },
      'the-arc-origins-womens-high-top-sneakers-signature-edition': {
        fabricTag: 'Drop 001',
        specTag: "Women's Specific Last // Signature Edition",
        tagline: "Tailored women's silhouette with signature crimson heel loop.",
      },
      'the-arc-monolith-active-shorts-stealth-modular-edition': {
        fabricTag: 'Drop 001',
        specTag: 'Water-Resistant Zips // Double-Needle Hem',
        tagline: 'Architectural minimalism. Deep shadow geometry built for high-output movement.',
      },
      'the-arc-vector-grid-active-shorts-geometric-edition': {
        fabricTag: 'Drop 001',
        specTag: 'Isometric Vector Print // Technical Cut',
        tagline: 'Wireframe brutalism. High-density techwear tailored for digital nomads.',
      },
      'apex-liquid-marble-fluid-shorts-crimson-void': {
        fabricTag: 'Drop 001',
        specTag: 'Crimson Void Fluid Flow // Athletic Cut',
        tagline: 'Molten veins of crimson suspended in obsidian stone. Chaos frozen in time.',
      },
      'apex-spec-001-heavyweight-washed-boxy-tee': {
        fabricTag: 'Drop 001',
        specTag: 'Oversized Architectural Cut // Limited Edition',
        tagline: 'Heavyweight architectural boxy armor, worn-in soul. Wear what others can\'t.',
      },
      'unisex-tie-dye-oversized-t-shirt': {
        fabricTag: 'Drop 001',
        specTag: 'Oversized Streetwear Cut // Limited Edition',
        tagline: 'Organic wash streetwear silhouette, worn-in soul. Wear what others can\'t.',
      },

      // ── HAUTE COUTURE BOMBER JACKETS (Drop 001 Qikink Native) ──
      'unisex-gothic-bomber-jacket': {
        title: 'APEX "Gothic Blood Rose" Haute Couture Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Gothic Rose & Smoke // Ribbed Trim',
        tagline: 'Dark romance tailored in thorns, smoke, and silk-twill drama.',
      },
      'unisex-gothic-bomber-jacket-1': {
        title: 'APEX "Gothic Blood Rose" Couture Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Gothic Rose & Smoke // Ribbed Trim',
        tagline: 'Dark romantic poetry cut for bold feminine elegance.',
      },
      'unisex-dragon-bomber-jacket': {
        title: 'APEX "Imperial Gold Dragon" Sukajan Bomber Jacket V2 (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Gold Sukajan Tapestry // YKK Hardware',
        tagline: 'Gilded myth meets Tokyo street couture. Relentless power in 24-karat hues.',
      },
      'unisex-dragon-bomber-jacket-1': {
        title: 'APEX "Imperial Gold Dragon" Sukajan Bomber Jacket V2 (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Gold Sukajan Tapestry // YKK Hardware',
        tagline: 'Ancient gilded royalty reimagined for the modern vanguard.',
      },
      'apex-samurai-oni-the-great-wave-couture-bomber-jacket-mens': {
        title: 'APEX "Samurai Oni & The Great Wave" Couture Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Ukiyo-e Tapestry // Matte Hardware',
        tagline: 'Demon armor born from cresting storms. Chaos harnessed into pure couture.',
      },
      'apex-samurai-oni-the-great-wave-couture-bomber-jacket-womens-1': {
        title: 'APEX "Samurai Oni & The Great Wave" Couture Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Ukiyo-e Tapestry // Matte Hardware',
        tagline: 'Untamed ocean tempest meets ancient warrior mysticism.',
      },
      'apex-baroque-burgundy-oil-tapestry-bomber-jacket-mens': {
        title: 'APEX "Baroque Burgundy" Oil Tapestry Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Baroque Oil Tapestry // Matte Trim',
        tagline: 'Old-world palace opulence. Renaissance oil masterpiece cut for the modern vanguard.',
      },
      'apex-baroque-burgundy-oil-tapestry-bomber-jacket-womens': {
        title: 'APEX "Baroque Burgundy" Oil Tapestry Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Baroque Oil Tapestry // Matte Trim',
        tagline: 'Palatial Renaissance grandeur woven in deep wine and gilded gold.',
      },
      'apex-casablanca-palais-silk-twill-tennis-club-bomber-jacket-mens': {
        title: 'APEX "Casablanca Palais" Silk-Twill Tennis Club Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Mediterranean Palais // YKK Hardware',
        tagline: 'Mediterranean sun drenched in North African grandeur. The pinnacle of leisure couture.',
      },
      'apex-casablanca-palais-silk-twill-tennis-club-bomber-jacket-womens': {
        title: 'APEX "Casablanca Palais" Silk-Twill Tennis Club Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Mediterranean Palais // YKK Hardware',
        tagline: 'Sun-drenched Riviera leisure meets opulent architectural grace.',
      },
      'apex-dark-romance-bone-wings-couture-bomber-jacket-mens': {
        title: 'APEX "Dark Romance Bone Wings" Couture Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Bone Wings Tapestry // Ribbed Trim',
        tagline: 'Ossuary royalty. Symmetrical bone wings and vertebrae spine forged in dark romance.',
      },
      'apex-dark-romance-bone-wings-couture-bomber-jacket-womens': {
        title: 'APEX "Dark Romance Bone Wings" Couture Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Bone Wings Tapestry // Ribbed Trim',
        tagline: 'Fallen angel anatomy. Sculpted bone wings and crimson neural veins.',
      },

      // ── HAUTE COUTURE BOMBER JACKETS (Master Section 1 - Legacy Fallbacks) ──
      'men-s-bomber-jacket-gothic-red-rose-smoke-all-over-print': {
        title: 'APEX "Gothic Blood Rose" Haute Couture Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Gothic Rose & Smoke // Ribbed Trim',
        tagline: 'Dark romance tailored in thorns, smoke, and silk-twill drama.',
      },
      'vintage-gothic-rose-bomber-jacket': {
        title: 'APEX "Gothic Blood Rose" Couture Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Gothic Rose & Smoke // Ribbed Trim',
        tagline: 'Dark romantic poetry cut for bold feminine elegance.',
      },
      'dragon-wave-bomber-jacket-gold-asian-dragon-sakura-design': {
        title: 'APEX "Imperial Gold Dragon" Sukajan Bomber Jacket V2 (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Gold Sukajan Tapestry // YKK Hardware',
        tagline: 'Gilded myth meets Tokyo street couture. Relentless power in 24-karat hues.',
      },
      'dragon-cherry-blossom-bomber-jacket': {
        title: 'APEX "Imperial Gold Dragon" Sukajan Bomber Jacket V2 (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Gold Sukajan Tapestry // YKK Hardware',
        tagline: 'Ancient gilded royalty reimagined for the modern vanguard.',
      },
      'japanese-oni-mask-wave-bomber-jacket-sakura-great-wave-aop': {
        title: 'APEX "Samurai Oni & The Great Wave" Couture Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Ukiyo-e Tapestry // Matte Hardware',
        tagline: 'Demon armor born from cresting storms. Chaos harnessed into pure couture.',
      },
      'apex-samurai-oni-the-great-wave-couture-bomber-jacket-womens': {
        title: 'APEX "Samurai Oni & The Great Wave" Couture Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Ukiyo-e Tapestry // Matte Hardware',
        tagline: 'Untamed ocean tempest meets ancient warrior mysticism.',
      },
      'baroque-floral-bomber-jacket-gold-ornate-vase-design': {
        title: 'APEX "Baroque Burgundy" Oil Tapestry Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Baroque Oil Tapestry // Matte Trim',
        tagline: 'Old-world palace opulence. Renaissance oil masterpiece cut for the modern vanguard.',
      },
      'baroque-rose-bomber-jacket': {
        title: 'APEX "Baroque Burgundy" Oil Tapestry Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Baroque Oil Tapestry // Matte Trim',
        tagline: 'Palatial Renaissance grandeur woven in deep wine and gilded gold.',
      },
      'apex-casablanca-palais-silk-twill-bomber-jacket-mens': {
        title: 'APEX "Casablanca Palais" Silk-Twill Tennis Club Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Mediterranean Palais // YKK Hardware',
        tagline: 'Mediterranean sun drenched in North African grandeur. The pinnacle of leisure couture.',
      },
      'apex-casablanca-palais-silk-twill-bomber-jacket-womens': {
        title: 'APEX "Casablanca Palais" Silk-Twill Tennis Club Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Mediterranean Palais // YKK Hardware',
        tagline: 'Sun-drenched Riviera leisure meets opulent architectural grace.',
      },
      'gothic-winged-skull-bomber-jacket': {
        title: 'APEX "Dark Romance Bone Wings" Couture Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Bone Wings Tapestry // Ribbed Trim',
        tagline: 'Ossuary royalty. Symmetrical bone wings and vertebrae spine forged in dark romance.',
      },

      // ── ARCHIVAL KINETIC & STREETWEAR OUTERWEAR (Master Section 4) ──
      'red-liquid-marble-bomber-jacket': {
        title: 'APEX "Liquid Marble Crimson Void" Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Crimson Void Fluid // YKK Zipper',
        tagline: 'Hypnotic molten crimson suspended in obsidian space. Raw kinetic street presence.',
      },
      'black-bomber-jacket-classic-mens-aop-zip-up': {
        title: 'APEX "Origins Stealth Monolith" Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Stealth Monolith AOP // Classic Ribbing',
        tagline: 'Architectural blackout minimalism. Monolithic prism geometry engineered for the shadows.',
      },
      'mens-flame-swirl-bomber-jacket-orange-abstract-aop-outerwear': {
        title: 'APEX "Solar Eclipse Dark Flare" Bomber Jacket (Men\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Solar Flame Swirl // Ribbed Cuffs',
        tagline: 'Molten solar ember flare surging through the cosmic void. Fiery street kineticism.',
      },
      'swirling-amber-flame-bomber-jacket': {
        title: 'APEX "Solar Eclipse Dark Flare" Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'All-Over Amber Flame Print // YKK Zipper',
        tagline: 'Radiant golden solar flares and burning embers woven into obsidian silk.',
      },
      'teal-wave-abstract-bomber-jacket': {
        title: 'APEX "Cyber Emerald Matrix" Bomber Jacket (Women\'s)',
        fabricTag: 'Drop 001',
        specTag: 'Teal Wave Hydro Print // Matte Hardware',
        tagline: 'Electric bioluminescent teal and cyber emerald cut for high-fashion nightlife.',
      },
      'unisex-varsity-jacket': {
        title: 'APEX "Shadow Division" Heavy Cotton Varsity Jacket',
        fabricTag: 'Drop 001',
        specTag: 'Ribbed Collar & Cuffs // Matte Snap Fasteners',
        tagline: 'Heritage collegiate silhouette stripped down to pure stealth luxury. Wear what others can\'t.',
      },
    };

    const meta = PRODUCT_METADATA[p.handle] || {};
    const defaultFabric = 'Drop 001';

    // Gender Determination
    const titleLower = (meta.title || p.title).toLowerCase();
    const tagsLower = (p.tags || []).map(t => (t || '').toLowerCase());
    const isWomensOnly = titleLower.includes("women's") || titleLower.includes("womens") || tagsLower.includes("women's clothing") || tagsLower.includes("women bomber") || tagsLower.includes("women jacket") || tagsLower.includes("gifting jacket") || tagsLower.includes("gift for her");
    const isMensOnly = titleLower.includes("(men's)") || titleLower.includes("men's") || titleLower.includes("mens") || tagsLower.includes("men's clothing") || tagsLower.includes("men bomber") || tagsLower.includes("men streetwear") || tagsLower.includes("gift for him");

    let gender = 'Unisex';
    if (isWomensOnly && !isMensOnly) gender = "Women's";
    else if (isMensOnly && !isWomensOnly) gender = "Men's";
    else if (titleLower.includes("women's")) gender = "Women's";
    else if (titleLower.includes("(men's)") || titleLower.includes("men's")) gender = "Men's";

    if (hasStylingViews) gender = 'Unisex';

    const COUTURE_HANDLES = new Set([
      'unisex-gothic-bomber-jacket',                                  // Model 01 Men's
      'unisex-gothic-bomber-jacket-1',                                // Model 01 Women's
      'unisex-dragon-bomber-jacket',                                  // Model 02 Men's
      'unisex-dragon-bomber-jacket-1',                                // Model 02 Women's
      'apex-samurai-oni-the-great-wave-couture-bomber-jacket-mens',   // Model 03 Men's
      'apex-samurai-oni-the-great-wave-couture-bomber-jacket-womens-1', // Model 03 Women's
      'apex-baroque-burgundy-oil-tapestry-bomber-jacket-mens',        // Model 04 Men's
      'apex-baroque-burgundy-oil-tapestry-bomber-jacket-womens',      // Model 04 Women's
      'apex-casablanca-palais-silk-twill-tennis-club-bomber-jacket-mens', // Model 05 Men's
      'apex-casablanca-palais-silk-twill-tennis-club-bomber-jacket-womens', // Model 05 Women's
      'apex-dark-romance-bone-wings-couture-bomber-jacket-mens',      // Model 06 Men's
      'apex-dark-romance-bone-wings-couture-bomber-jacket-womens',    // Model 06 Women's
      // Legacy Fallbacks
      'men-s-bomber-jacket-gothic-red-rose-smoke-all-over-print',
      'vintage-gothic-rose-bomber-jacket',
      'dragon-wave-bomber-jacket-gold-asian-dragon-sakura-design',
      'dragon-cherry-blossom-bomber-jacket',
      'japanese-oni-mask-wave-bomber-jacket-sakura-great-wave-aop',
      'apex-samurai-oni-the-great-wave-couture-bomber-jacket-womens',
      'baroque-floral-bomber-jacket-gold-ornate-vase-design',
      'baroque-rose-bomber-jacket',
      'apex-casablanca-palais-silk-twill-bomber-jacket-mens',
      'apex-casablanca-palais-silk-twill-bomber-jacket-womens',
      'gothic-winged-skull-bomber-jacket',
    ]);

    let sectionKey = 'active';
    if (category === 'Accessories' || isAccessory) {
      sectionKey = 'accessories';
    } else if (category === 'T-Shirts' || titleUpper.includes('T-SHIRT') || titleUpper.includes('TEE')) {
      sectionKey = 'tshirts';
    } else if (COUTURE_HANDLES.has(p.handle)) {
      sectionKey = 'couture';
    } else if (p.handle === 'unisex-varsity-jacket') {
      sectionKey = 'collegiate';
    } else if (category === 'Outerwear') {
      sectionKey = 'outerwear';
    } else if (category === 'Footwear') {
      sectionKey = 'footwear';
    } else if (category === 'Shorts' || titleUpper.includes('SHORT')) {
      sectionKey = 'shorts';
    } else {
      sectionKey = 'active';
    }

    const isBrowser = typeof window !== 'undefined';
    const resolveAsset = (key, fallback) => (isBrowser && window.APEX_ASSETS?.[key]) ? window.APEX_ASSETS[key] : fallback;
    const LOCAL_EDITORIAL_OVERRIDES = {
      'unisex-acid-washed-oversized-tee-black-1': [
        { src: resolveAsset('acidWashTeeFront', '/assets/apex-acid-wash-tee-front.jpg'), altText: 'APEX Acid Washed Oversized Tee Black editorial front' },
        { src: resolveAsset('acidWashTeeBack', '/assets/apex-acid-wash-tee-back.jpg'), altText: 'APEX Acid Washed Oversized Tee Black editorial back' },
      ],
      'unisex-oversized-classic-t-shirt': [
        { src: resolveAsset('classicTeeFront', '/assets/apex-classic-tee-front.jpg'), altText: 'APEX Oversized Classic T-Shirt Ice White editorial front' },
        { src: resolveAsset('classicTeeDetail', '/assets/apex-classic-tee-detail.jpg'), altText: 'APEX Oversized Classic T-Shirt Ice White editorial detail' },
      ],
    };
    const editorialOverride = isBrowser ? LOCAL_EDITORIAL_OVERRIDES[p.handle] : null;
    const finalParsedImages = editorialOverride
      ? [
          ...editorialOverride.map(img => ({ src: img.src, altText: img.altText, variantIds: parsedVariants.map(v => v.id) })),
          ...parsedImages,
        ]
      : parsedImages;
    const finalLeadImage = editorialOverride ? editorialOverride[0].src : (rawImages[0] || '');
    const finalColorImages = editorialOverride
      ? Object.fromEntries(colors.map(c => [c, editorialOverride[0].src]))
      : colorImages;
    const finalParsedVariants = editorialOverride
      ? parsedVariants.map(v => ({ ...v, image: editorialOverride[0].src }))
      : parsedVariants;

    return {
      id: p.handle,
      shopifyId: p.id,
      handle: p.handle,
      name: stripGsm(p.title || meta.title),
      category,
      gender,
      hasStylingViews,
      sectionKey,
      priceUSD,
      priceINR,
      image: finalLeadImage,
      images: finalParsedImages,
      colorImages: finalColorImages,
      fabricTag: stripGsm(meta.fabricTag || defaultFabric),
      specTag: stripGsm(meta.specTag || (isFootwear ? 'Dual-Density Sole // Drop 001' : (category === 'Shorts' ? 'Performance Micro-Knit' : ''))),
      tagline: stripGsm(meta.tagline || ''),
      tags: (p.tags || []).map(t => stripGsm(t)),
      parsedVariants: finalParsedVariants,
      desc: cleanDesc,
      descHtml: cleanDescHtml,
      sizes,
      requiresSize: sizes.length > 0,
      colors: colors.length > 0 ? colors : (isFootwear ? ['Clean White', 'Stealth Black'] : []),
      requiresColor: colors.length > 0,
      waitlist: false,
      digital: false,
      limited: !isSignature,
      signature: isSignature,
      isShopify: true,
    };
  });

  // Curated Drop 001 Handle Sequence (Strictly aligned with APEX_WEBSITE_PRODUCT_MASTER.md)
  const DEFAULT_HANDLE_ORDER = [
    // ── 1. Flagship Haute Couture Bomber Jackets (Sequential: Model 01 -> Model 06, Men's & Women's) ──
    'unisex-gothic-bomber-jacket',                                  // Model 01 Gothic Blood Rose Men's
    'unisex-gothic-bomber-jacket-1',                                // Model 01 Gothic Blood Rose Women's
    'unisex-dragon-bomber-jacket',                                  // Model 02 Imperial Gold Dragon V2 Men's
    'unisex-dragon-bomber-jacket-1',                                // Model 02 Imperial Gold Dragon V2 Women's
    'apex-samurai-oni-the-great-wave-couture-bomber-jacket-mens',   // Model 03 Samurai Oni & Great Wave Men's
    'apex-samurai-oni-the-great-wave-couture-bomber-jacket-womens-1', // Model 03 Samurai Oni & Great Wave Women's
    'apex-baroque-burgundy-oil-tapestry-bomber-jacket-mens',        // Model 04 Baroque Burgundy Men's
    'apex-baroque-burgundy-oil-tapestry-bomber-jacket-womens',      // Model 04 Baroque Burgundy Women's
    'apex-casablanca-palais-silk-twill-tennis-club-bomber-jacket-mens', // Model 05 Casablanca Palais Men's
    'apex-casablanca-palais-silk-twill-tennis-club-bomber-jacket-womens', // Model 05 Casablanca Palais Women's
    'apex-dark-romance-bone-wings-couture-bomber-jacket-mens',      // Model 06 Dark Romance Bone Wings Men's
    'apex-dark-romance-bone-wings-couture-bomber-jacket-womens',    // Model 06 Dark Romance Bone Wings Women's
    // Legacy Printify Handle Fallbacks
    'men-s-bomber-jacket-gothic-red-rose-smoke-all-over-print',
    'vintage-gothic-rose-bomber-jacket',
    'dragon-wave-bomber-jacket-gold-asian-dragon-sakura-design',
    'dragon-cherry-blossom-bomber-jacket',
    'japanese-oni-mask-wave-bomber-jacket-sakura-great-wave-aop',
    'apex-samurai-oni-the-great-wave-couture-bomber-jacket-womens',
    'baroque-floral-bomber-jacket-gold-ornate-vase-design',
    'baroque-rose-bomber-jacket',
    'apex-casablanca-palais-silk-twill-bomber-jacket-mens',
    'apex-casablanca-palais-silk-twill-bomber-jacket-womens',
    'gothic-winged-skull-bomber-jacket',

    // ── 2. Archival Kinetic & Streetwear Outerwear (Master Section 4) ──
    'red-liquid-marble-bomber-jacket',                              // Model 01 Liquid Marble Crimson Void Men's
    'black-bomber-jacket-classic-mens-aop-zip-up',                 // Model 03 Origins Stealth Monolith Men's
    'mens-flame-swirl-bomber-jacket-orange-abstract-aop-outerwear',   // Model 04 Solar Eclipse Dark Flare Men's
    'swirling-amber-flame-bomber-jacket',                          // Model 04 Solar Eclipse Dark Flare Women's
    'teal-wave-abstract-bomber-jacket',                            // Model 05 Cyber Emerald Matrix Women's

    // ── 3. Collegiate Outerwear (Dedicated Spotlight Section) ──
    'unisex-varsity-jacket',                                       // Model 11 Shadow Division Varsity Jacket

    // ── 4. Hand-Lasted Craft Footwear (Origins Signature First) ──
    'the-arc-origins-high-top-sneakers-signature-edition',
    'the-arc-origins-womens-high-top-sneakers-signature-edition',
    'the-arc-urban-camo-high-top-sneakers-stealth-stripe-edition',
    'the-arc-vector-grid-high-top-sneakers-geometric-edition',
    'the-arc-liquid-marble-low-top-sneakers-crimson-edition',
    'the-arc-cosmic-void-high-top-sneakers-nebula-edition',
    'the-arc-kanagawa-wave-high-top-sneakers-ukiyo-e-edition',

    // ── 5. Heavyweight Streetwear T-Shirts ──
    'apex-spec-001-heavyweight-washed-boxy-tee',
    'unisex-tie-dye-oversized-t-shirt',

    // ── 6. Architectural Active Bottoms (Modular Shorts) ──
    'the-arc-monolith-active-shorts-stealth-modular-edition',
    'the-arc-vector-grid-active-shorts-geometric-edition',
    'apex-liquid-marble-fluid-shorts-crimson-void'
  ];

  return unrankedProducts.sort((a, b) => {
    // 1. Merchant priority tag set in Shopify Admin: order:N, priority:N, rank:N
    const getTagOrder = (item) => {
      for (const t of (item.tags || [])) {
        const m = t.match(/^(?:order|priority|rank):(\d+)$/i);
        if (m) return parseInt(m[1], 10);
      }
      return null;
    };
    const orderA = getTagOrder(a);
    const orderB = getTagOrder(b);
    if (orderA !== null && orderB !== null) return orderA - orderB;
    if (orderA !== null) return -1;
    if (orderB !== null) return 1;

    // 2. Curated default order
    const idxA = DEFAULT_HANDLE_ORDER.indexOf(a.handle);
    const idxB = DEFAULT_HANDLE_ORDER.indexOf(b.handle);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;

    return a.name.localeCompare(b.name);
  });
}

export async function createShopifyCheckout(lines, country = 'IN', discountCodes = []) {
  const mutation = `
    mutation CreateCart($lines: [CartLineInput!]!, $discountCodes: [String!], $country: CountryCode) @inContext(country: $country) {
      cartCreate(input: { lines: $lines, discountCodes: $discountCodes }) {
        cart {
          id
          checkoutUrl
          discountCodes {
            code
            applicable
          }
          cost {
            subtotalAmount {
              amount
              currencyCode
            }
            totalAmount {
              amount
              currencyCode
            }
          }
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const variables = { lines, country };
  if (discountCodes && discountCodes.length > 0) {
    variables.discountCodes = discountCodes.filter(Boolean);
  }

  const data = await shopifyFetch(mutation, variables);
  const cartResult = data?.cartCreate;

  if (cartResult?.userErrors && cartResult.userErrors.length > 0) {
    throw new Error(cartResult.userErrors.map(e => e.message).join(', '));
  }

  return cartResult?.cart;
}

export async function redirectToShopifyCheckout(lines, country = 'IN', discountCodes = []) {
  const cart = await createShopifyCheckout(lines, country, discountCodes);
  if (cart?.checkoutUrl) {
    let finalUrl = cart.checkoutUrl;
    // Ensure any applicable or requested discount code is preserved in query params
    const activeCode = (cart.discountCodes || []).find(d => d.applicable)?.code || (discountCodes && discountCodes[0]);
    if (activeCode && !finalUrl.includes('discount=')) {
      const sep = finalUrl.includes('?') ? '&' : '?';
      finalUrl += `${sep}discount=${encodeURIComponent(activeCode)}`;
    }
    window.location.href = finalUrl;
  } else {
    throw new Error('Failed to generate Shopify checkout URL');
  }
}

export async function validateShopifyDiscount(code, lines = [], country = 'IN') {
  if (!code || !code.trim()) {
    return { valid: false, message: 'Please enter a promo code.' };
  }
  const cleanCode = code.trim().toUpperCase();

  if (!lines || lines.length === 0) {
    if (cleanCode === 'APEX10') {
      return {
        valid: true,
        code: 'APEX10',
        pendingCheckout: true,
        message: 'APEX10 saved. 10% discount will be verified and deducted by Shopify at checkout.'
      };
    }
    return {
      valid: false,
      code: cleanCode,
      message: 'Add items to bag to validate promo code.'
    };
  }

  try {
    const cart = await createShopifyCheckout(lines, country, [cleanCode]);
    const matched = cart?.discountCodes?.find(d => d.code.toUpperCase() === cleanCode);
    if (matched && matched.applicable) {
      const subtotal = parseFloat(cart.cost?.subtotalAmount?.amount || '0');
      const total = parseFloat(cart.cost?.totalAmount?.amount || '0');
      const savings = subtotal > total ? Math.round((subtotal - total) * 100) / 100 : 0;
      return {
        valid: true,
        code: cleanCode,
        subtotal,
        total,
        savings,
        currencyCode: cart.cost?.totalAmount?.currencyCode || (country === 'IN' ? 'INR' : 'USD'),
        message: `Promo code ${cleanCode} applied! 10% OFF verified.`
      };
    } else {
      return {
        valid: false,
        code: cleanCode,
        message: `Promo code "${cleanCode}" is invalid or not applicable to your bag.`
      };
    }
  } catch (err) {
    if (cleanCode === 'APEX10') {
      return {
        valid: true,
        code: 'APEX10',
        pendingCheckout: true,
        message: 'APEX10 saved. Discount will be applied by Shopify at checkout.'
      };
    }
    return {
      valid: false,
      code: cleanCode,
      message: err.message || 'Unable to validate discount code at this moment.'
    };
  }
}
