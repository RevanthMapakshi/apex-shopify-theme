// A styling view changes photographs, never merchandise or variant identity.
export const STYLING_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: 'MENS', label: 'Men’s Looks' },
  { value: 'WOMENS', label: 'Women’s Looks' },
];

export function normaliseStylingLook(value) {
  const normalized = String(value || '').toUpperCase();
  if (normalized === 'MENS' || normalized === 'MEN') return 'MENS';
  if (normalized === 'WOMENS' || normalized === 'WOMEN') return 'WOMENS';
  return 'ALL';
}

// Catalog "All" keeps all products eligible, but each bomber card is a
// single model's editorial sequence. An explicit women's view opts in.
export function cardStylingLook(audience, enabled) {
  if (!enabled) return 'ALL';
  return normaliseStylingLook(audience) === 'WOMENS' ? 'WOMENS' : 'MENS';
}

// On product entry, default to one model; choosing All explicitly remains
// a gallery-only option and preserves the supplied alternating sequence.
export function productEntryStylingLook(value) {
  return value == null || value === '' ? 'MENS' : normaliseStylingLook(value);
}

export function imageSrc(image) {
  return typeof image === 'string' ? image : image?.src || image?.url || '';
}

function roleInText(value) {
  if (typeof value !== 'string' || !value) return null;
  const text = value.toLowerCase();
  // Whole tokens matter: "female" must never be treated as "male".
  const female = /(?:^|[^a-z0-9])(?:female|woman|women(?:['’]?s)?)(?=$|[^a-z0-9])/.test(text);
  const male = /(?:^|[^a-z0-9])(?:male|man|men(?:['’]?s)?)(?=$|[^a-z0-9])/.test(text);
  if (female && male) return 'SHARED';
  return female ? 'WOMENS' : male ? 'MENS' : null;
}

export function imageStylingLook(image) {
  const alt = typeof image === 'object' ? image?.altText || image?.alt : null;
  const explicit = roleInText(alt);
  if (explicit) return explicit;
  let filename = imageSrc(image).split(/[?#]/)[0].split('/').pop() || '';
  try { filename = decodeURIComponent(filename); } catch { /* keep raw on malformed escape */ }
  return roleInText(filename) || 'UNKNOWN';
}

export function hasBothStylingLooks(images = []) {
  const roles = new Set(images.filter(imageSrc).map(imageStylingLook));
  return roles.has('MENS') && roles.has('WOMENS');
}

// Scope this behavior to explicitly unisex bomber listings with verified
// metadata for both model looks; legacy/other products retain their behavior.
export function supportsBomberStyling(product, images) {
  const title = product?.title || product?.name || '';
  return /\bunisex\b/i.test(title)
    && /bomber/i.test(title + ' ' + (product?.handle || ''))
    && hasBothStylingLooks(images || []);
}

// The API's original order is the merchant's editorial sequence. Filter
// preserves order. If metadata is missing, never show an empty gallery.
export function filterStylingImages(images = [], look = 'ALL') {
  const safe = images.filter(imageSrc);
  const normalized = normaliseStylingLook(look);
  if (normalized === 'ALL') return safe;
  const matching = safe.filter(image => imageStylingLook(image) === normalized);
  return matching.length ? matching : safe;
}

export function imagesForVariantColor(images = [], variants = [], color) {
  if (!color) return images;
  // Match the product page's existing first-variant color behavior.
  const variant = variants.find(v => v.color === color);
  if (!variant) return images;
  const matched = images.filter(image => image?.variantIds?.includes(variant.id));
  return matched.length ? matched : images;
}

export function stylingProductPath(handle, look, enabled) {
  const path = '/products/' + handle;
  const normalized = normaliseStylingLook(look);
  if (!enabled || normalized === 'ALL') return path;
  return path + '?styling=' + (normalized === 'MENS' ? 'men' : 'women');
}
