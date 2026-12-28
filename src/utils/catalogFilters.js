/**
 * Derive real, data-backed category counts and color families directly from
 * live Shopify products so navigation and mega-menu chips never invent
 * empty collections or fake color filters.
 */

const COLOR_FAMILY_RULES = [
  { key: 'NEUTRALS', label: 'Neutrals', dots: ['#141414', '#5A5A5E', '#D9D8D4'], match: /\b(black|charcoal|stealth|monolith|bone|white|platinum|chrome|grey|gray|silver|neutral|ice)\b/i },
  { key: 'BLUES', label: 'Blues', dots: ['#0F294A', '#1E4D8C', '#7BA7D7'], match: /\b(navy|blue|cobalt|indigo|denim|azure|emerald|teal|cyan)\b/i },
  { key: 'REDS', label: 'Reds', dots: ['#6E1A14', '#C23B22', '#E06D3B'], match: /\b(red|crimson|burgundy|rose|blood|solar|flare|amber|flame|orange|rust)\b/i },
  { key: 'GREENS', label: 'Greens', dots: ['#143628', '#1F6F54', '#3FA580'], match: /\b(green|emerald|olive|forest|teal|sage|matrix)\b/i },
  { key: 'BROWNS', label: 'Browns', dots: ['#3E2723', '#795548', '#BFA58E'], match: /\b(brown|tan|beige|camel|sand|khaki|gold|bronze|casablanca)\b/i },
  { key: 'PURPLES', label: 'Purples', dots: ['#2D1B4E', '#6B3FA0', '#A77BD6'], match: /\b(purple|violet|lilac|lavender|nebula|cosmic)\b/i },
];

export function productMatchesColorFamily(product, familyKey) {
  if (!product || !familyKey || familyKey === 'ALL') return true;
  const rule = COLOR_FAMILY_RULES.find(r => r.key === familyKey);
  if (!rule) return true;
  const haystack = [
    product.name || '',
    product.handle || '',
    ...(product.colors || []),
    ...(product.tags || []),
  ].join(' ');
  return rule.match.test(haystack);
}

export function getAvailableColorFamilies(products = []) {
  return COLOR_FAMILY_RULES
    .map(rule => ({
      ...rule,
      count: products.filter(p => productMatchesColorFamily(p, rule.key)).length,
    }))
    .filter(rule => rule.count > 0);
}

export function getAvailableMenuCategories(products = []) {
  const streetwear = products.filter(p => p.category !== 'Stationery' && p.category !== 'Digital');
  const countMatches = (cat) => streetwear.filter(p => {
    const cu = (p.category || '').toUpperCase();
    if (cat === 'T-SHIRTS') return cu === 'T-SHIRTS' || cu === 'TOPS' || /t-shirt|tee\b/i.test(p.name || '') || /tee|t-shirt/i.test(p.handle || '');
    if (cat === 'OUTERWEAR') return cu === 'OUTERWEAR' || p.sectionKey === 'outerwear' || p.sectionKey === 'couture' || /jacket|bomber|hoodie/i.test(p.name || '');
    if (cat === 'SHORTS') return cu === 'SHORTS' || /short|pant|cargo/i.test(p.name || '');
    if (cat === 'FOOTWEAR') return cu === 'FOOTWEAR' || /sneaker|shoe/i.test(p.name || '');
    if (cat === 'ACCESSORIES') return cu === 'ACCESSORIES' || /cap|hat|bag|accessory/i.test(p.name || '');
    return true;
  }).length;

  return {
    all: streetwear.length,
    tshirts: countMatches('T-SHIRTS'),
    outerwear: countMatches('OUTERWEAR'),
    shorts: countMatches('SHORTS'),
    footwear: countMatches('FOOTWEAR'),
    accessories: countMatches('ACCESSORIES'),
  };
}
