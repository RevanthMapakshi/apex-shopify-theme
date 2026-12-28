import test from 'node:test';
import assert from 'node:assert/strict';
import { findSelectedVariant, selectionCanBePurchased } from '../src/utils/variantAvailability.js';

const product = {
  isShopify: true,
  parsedVariants: [
    { id: 'a', size: 'S', color: 'Black', availableForSale: true },
    { id: 'b', size: 'M', color: 'Black', availableForSale: false },
    { id: 'c', size: 'M', color: 'White', availableForSale: true },
  ],
};
test('available selections retain their exact variant', () => {
  assert.equal(findSelectedVariant(product.parsedVariants, 'M', 'White').id, 'c');
  assert.equal(selectionCanBePurchased(product, 'M', 'White'), true);
});
test('sold-out and nonexistent combinations cannot be purchased', () => {
  assert.equal(selectionCanBePurchased(product, 'M', 'Black'), false);
  assert.equal(selectionCanBePurchased(product, 'L', 'White'), false);
  assert.equal(findSelectedVariant(product.parsedVariants, 'L', 'White'), null);
});
