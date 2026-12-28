export function stripGsm(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/\b\d+\s*GSM\b/gi, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Normalize Shopify product titles for consistent storefront display
 * (homepage cards, PDP heading, and cart drawer) without inventing details.
 */
export function formatProductTitle(name) {
  if (!name || typeof name !== 'string') return '';
  const match = name.match(/"([^"]+)"/);
  let cleaned = match && match[1]
    ? match[1].trim()
    : stripGsm(name)
        .replace(/^APEX\s*/i, '')
        .replace(/\bHAUTE COUTURE BOMBER JACKET\b/gi, '')
        .replace(/\((MEN'S|WOMEN'S|UNISEX)\)/gi, '')
        .trim();

  // Protect compound brand/fabric names like "TriLayer" before splitting camelCase
  cleaned = cleaned
    .replace(/VoidBomber/gi, 'Void Bomber')
    .replace(/\bTriLayer\b/gi, '__TRILAYER__')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/__TRILAYER__/g, 'TriLayer')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return cleaned
    .split(' ')
    .map(word => {
      if (/^(APEX|V2|AOP|GSM|YKK|PDF|II|III|IV)$/i.test(word)) return word.toUpperCase();
      if (word.toLowerCase() === 'trilayer') return 'TriLayer';
      if (word.toLowerCase() === 't-shirt') return 'T-Shirt';
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}
