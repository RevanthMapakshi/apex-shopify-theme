import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAvailableColorFamilies,
  getAvailableMenuCategories,
  productMatchesColorFamily,
} from '../src/utils/catalogFilters.js';

const sampleProducts = [
  { name: 'TriLayer Terry Oversized Tee', handle: 'trilayer-terry-oversized-tee-3', category: 'T-Shirts', colors: ['Black'], tags: [] },
  { name: 'Unisex Liquid Marble Crimson Void Bomber Jacket', handle: 'crimson-bomber', category: 'Outerwear', colors: ['Black'], tags: [] },
  { name: 'Unisex Cyber Emerald Matrix Bomber Jacket', handle: 'emerald-bomber', category: 'Outerwear', colors: [], tags: [] },
  { name: 'The Arc Journal', handle: 'journal-arc', category: 'Stationery', colors: [], tags: [] },
];

test('color families only return real populated product buckets', () => {
  const families = getAvailableColorFamilies(sampleProducts.filter(p => p.category !== 'Stationery'));
  const keys = families.map(f => f.key);
  assert.ok(keys.includes('NEUTRALS'));
  assert.ok(keys.includes('REDS'));
  assert.ok(keys.includes('GREENS'));
  assert.ok(!keys.includes('PURPLES'));
});

test('productMatchesColorFamily filters accurately and passes ALL', () => {
  assert.equal(productMatchesColorFamily(sampleProducts[1], 'ALL'), true);
  assert.equal(productMatchesColorFamily(sampleProducts[1], 'REDS'), true);
  assert.equal(productMatchesColorFamily(sampleProducts[1], 'GREENS'), false);
});

test('getAvailableMenuCategories excludes stationery and counts real categories', () => {
  const counts = getAvailableMenuCategories(sampleProducts);
  assert.equal(counts.all, 3);
  assert.equal(counts.tshirts, 1);
  assert.equal(counts.outerwear, 2);
  assert.equal(counts.shorts, 0);
  assert.equal(counts.footwear, 0);
  assert.equal(counts.accessories, 0);
});
