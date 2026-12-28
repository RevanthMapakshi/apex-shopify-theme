import test from 'node:test';
import assert from 'node:assert/strict';
import { parseProductTabs } from '../src/utils/productTabs.js';

test('parseProductTabs extracts real Fabric, Fit, and Care without inventing missing fields', () => {
  const sample = 'Fabric: 100% cotton heavyweight jersey. Fit: Unisex oversized fit with dropped shoulders. CARE: Wash inside-out in cold water, dry on low heat.';
  const result = parseProductTabs(sample);

  assert.equal(result.specs.find(s => s.label === 'Fabric')?.value, '100% cotton heavyweight jersey');
  assert.equal(result.specs.find(s => s.label === 'Fit')?.value, 'Unisex oversized fit with dropped shoulders');
  assert.equal(result.specs.find(s => s.label === 'Fabric Weight'), undefined);
  assert.equal(result.specs.find(s => s.label === 'Printing'), undefined);
  assert.equal(result.careText, 'Wash inside-out in cold water, dry on low heat');
  assert.ok(result.descriptionParagraphs.length > 0);
});

test('parseProductTabs returns empty arrays/strings when description is missing', () => {
  const result = parseProductTabs('');
  assert.deepEqual(result.specs, []);
  assert.deepEqual(result.descriptionParagraphs, []);
  assert.equal(result.careText, '');
});
