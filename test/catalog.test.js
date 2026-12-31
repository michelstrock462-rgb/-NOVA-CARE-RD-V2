import test from 'node:test';
import assert from 'node:assert/strict';
import { initialProducts, validateProduct, quoteCart } from '../catalog.js';

test('validates product fields and normalizes numeric values', () => {
  const product = validateProduct({ ...initialProducts[0], title: '  Producto  ', price: '123.50', stock: '0' });
  assert.equal(product.title, 'Producto');
  assert.equal(product.price, 123.5);
  assert.equal(product.stock, 0);
  assert.throws(() => validateProduct({ ...initialProducts[0], price: -1 }));
  assert.throws(() => validateProduct({ ...initialProducts[0], category: 'Otra' }));
  assert.equal(validateProduct({ ...initialProducts[0], paymentLink: 'https://example.com/checkout' }).paymentLink, 'https://example.com/checkout');
  assert.throws(() => validateProduct({ ...initialProducts[0], paymentLink: 'invalid' }));
});
test('calculates totals from catalog prices and combines duplicate lines', () => {
  const quote = quoteCart([{ id: 'p1', quantity: 1, price: 0 }, { id: 'p1', quantity: 2 }], initialProducts);
  assert.equal(quote.total, 7350);
  assert.equal(quote.lines.length, 1);
  assert.equal(quote.lines[0].quantity, 3);
});
test('rejects empty, missing and unavailable products', () => {
  assert.throws(() => quoteCart([], initialProducts));
  assert.throws(() => quoteCart([{ id: 'missing', quantity: 1 }], initialProducts));
  assert.throws(() => quoteCart([{ id: 'p1', quantity: 1000 }], initialProducts));
  assert.throws(() => quoteCart([{ id: 'p1', quantity: -1 }], initialProducts));
});
