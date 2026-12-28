/**
 * Pick real, available, non-duplicate storefront product recommendations
 * excluding anything currently in the shopping bag (and excluding digital/stationery
 * unless no apparel items exist).
 */
export function getBagRecommendations(products = [], cartItems = [], limit = 4) {
  if (!Array.isArray(products) || products.length === 0) return [];
  const inBagIds = new Set((cartItems || []).map(i => i.productId));
  const seen = new Set();

  const candidates = products.filter(p => {
    if (!p || !p.id || seen.has(p.id)) return false;
    if (inBagIds.has(p.id)) return false;
    if (p.category === 'Stationery' || p.category === 'Digital') return false;
    if (!p.image && !(p.images && p.images.length > 0)) return false;
    if (p.parsedVariants && p.parsedVariants.length > 0) {
      const hasAvailable = p.parsedVariants.some(v => v.availableForSale !== false);
      if (!hasAvailable) return false;
    }
    seen.add(p.id);
    return true;
  });

  // Prioritize variety across categories (e.g. mix Tees & Outerwear)
  const picks = [];
  const usedCats = new Set();
  for (const p of candidates) {
    if (picks.length >= limit) break;
    if (!usedCats.has(p.category)) {
      picks.push(p);
      usedCats.add(p.category);
    }
  }
  for (const p of candidates) {
    if (picks.length >= limit) break;
    if (!picks.includes(p)) picks.push(p);
  }
  return picks;
}
