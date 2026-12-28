/**
 * Parse real Shopify product description text into structured tab content
 * without inventing specs, fabric weights, care instructions, or shipping promises.
 */
export function parseProductTabs(rawDesc = '') {
  const clean = (rawDesc || '').replace(/\s+/g, ' ').trim();
  if (!clean) {
    return {
      specs: [],
      descriptionParagraphs: [],
      careText: '',
    };
  }

  // Extract explicit CARE section if present in Shopify description
  let careText = '';
  let mainText = clean;
  const careMatch = clean.match(/CARE:\s*([\s\S]*?)(?=(?:FIT\s*&?\s*SIZING:|FIT\s*&?\s*STYLING:|FABRIC\s*&?\s*BUILD\s*SPECS:|KEY\s*FEATURES:|SIZE\s*GUIDE|$))/i);
  if (careMatch) {
    careText = careMatch[1].trim().replace(/\.+$/, '');
    mainText = clean.replace(careMatch[0], ' ').replace(/\s+/g, ' ').trim();
  }

  // Extract explicit labeled spec fields supported by Shopify text
  const stopLookahead = '(?=\\s+\\b(?:Fabric|Fabrics|Material|Fit|Print|Printing|Design|Hardware|Trim|Care|Sole|Upper|Insole|Outsole|Closure|Weight|Lining)\\b:|\\s*[.;]|$)';
  const specPatterns = [
    { label: 'Fabric', regex: new RegExp(`\\b(?:Fabric|Fabrics|Material):\\s*([^.;]+?)${stopLookahead}`, 'i') },
    { label: 'Fit', regex: new RegExp(`\\bFit:\\s*([^.;]+?)${stopLookahead}`, 'i') },
    { label: 'Fabric Weight', regex: new RegExp(`\\b(?:Fabric\\s+Weight|Weight):\\s*([^.;]+?)${stopLookahead}`, 'i') },
    { label: 'Printing', regex: new RegExp(`\\b(?:Printing|Print):\\s*([^.;]+?)${stopLookahead}`, 'i') },
    { label: 'Hardware', regex: new RegExp(`\\bHardware:\\s*([^.;]+?)${stopLookahead}`, 'i') },
    { label: 'Sole', regex: new RegExp(`\\bSole:\\s*([^.;]+?)${stopLookahead}`, 'i') },
  ];

  const specs = [];
  const usedLabels = new Set();
  for (const { label, regex } of specPatterns) {
    const match = mainText.match(regex);
    if (match && match[1]) {
      const value = match[1].trim().replace(/[.:,\s]+$/, '');
      if (value && value.length <= 120 && !usedLabels.has(label)) {
        specs.push({ label, value });
        usedLabels.add(label);
      }
    }
  }

  // Keep complete readable paragraphs from Shopify without duplicating the Care section
  const paragraphs = mainText
    .split(/\n{2,}|(?<=\.)\s+(?=(?:THE ARTISTRY|FIT & STYLING|FABRIC & BUILD SPECS|KEY FEATURES):)/i)
    .map(p => p.trim())
    .filter(p => p && !/^CARE:/i.test(p));

  const descriptionParagraphs = paragraphs.length > 0 ? paragraphs : (mainText ? [mainText] : []);

  return {
    specs,
    descriptionParagraphs,
    careText,
  };
}
