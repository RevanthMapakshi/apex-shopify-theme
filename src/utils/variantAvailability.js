// Match the exact selection. Never substitute another Shopify variant.
export function findSelectedVariant(variants, size, color) {
  if (!Array.isArray(variants)) return null;
  return variants.find(variant =>
    (!size || variant.size === size) && (!color || variant.color === color)
  ) || null;
}

export function selectionCanBePurchased(product, size, color) {
  if (!product?.isShopify) return true;
  const variant = findSelectedVariant(product.parsedVariants, size, color);
  return Boolean(variant && variant.availableForSale !== false);
}
