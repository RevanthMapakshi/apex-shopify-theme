import test from 'node:test';
import assert from 'node:assert/strict';
import { getBagRecommendations } from '../src/utils/recommendations.js';

const catalog = [
  { id: 'tee-1', category: 'T-Shirts', image: 'a.png', parsedVariants: [{ availableForSale: true }] },
  { id: 'tee-2', category: 'T-Shirts', image: 'b.png', parsedVariants: [{ availableForSale: true }] },
  { id: 'bomber-1', category: 'Outerwear', image: 'c.png', parsedVariants: [{ availableForSale: true }] },
  { id: 'bomber-sold', category: 'Outerwear', image: 'd.png', parsedVariants: [{ availableForSale: false }] },
  { id: 'journal', category: 'Stationery', image: 'e.png' },
  { id: 'bomber-2', category: 'Outerwear', image: 'f.png', parsedVariants: [{ availableForSale: true }] },
];

test('recommendations exclude cart items, sold-out products, and stationery', () => {
  const recs = getBagRecommendations(catalog, [{ productId: 'tee-1' }], 4);
  const ids = recs.map(r => r.id);
  assert.ok(!ids.includes('tee-1'));
  assert.ok(!ids.includes('bomber-sold'));
  assert.ok(!ids.includes('journal'));
  assert.equal(ids.length, 3);
});

test('recommendations prioritize category variety and avoid duplicates', () => {
  const recs = getBagRecommendations(catalog, [], 2);
  assert.equal(recs.length, 2);
  assert.notEqual(recs[0].category, recs[1].category);
  assert.notEqual(recs[0].id, recs[1].id);
});
