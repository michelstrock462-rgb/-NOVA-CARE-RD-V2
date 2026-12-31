import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';

test('catalog, product management and order lifecycle', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-test-'));
  const child = spawn(process.execPath, ['server.js'], { cwd: new URL('..', import.meta.url), env: { ...process.env, PORT: '0', DATA_DIR: dir }, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    const [output] = await once(child.stdout, 'data');
    const base = String(output).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    assert.ok(base);
    const call = async (url, method = 'GET', body) => {
      const response = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: response.status, data: await response.json() };
    };
    assert.equal((await fetch(base)).status, 200);
    const initial = await call('/api/products');
    assert.equal(initial.data.length, 6);
    const created = await call('/api/products', 'POST', { title: 'Mesa', category: 'Hogar', city: 'Santiago', seller: 'Tienda', price: 100, stock: 3 });
    assert.equal(created.status, 201);
    const id = created.data.id;
    const delivery = { deliveryPhone: '8095550100', deliveryAddress: 'Calle de prueba 1' };
    assert.equal((await call('/api/products/' + id, 'PUT', { ...created.data, price: 120 })).status, 200);
    const order = await call('/api/orders', 'POST', { customer: 'Cliente', ...delivery, items: [{ id, quantity: 2 }] });
    assert.equal(order.status, 201);
    assert.equal(order.data.total, 240);
    assert.equal((await call('/api/products')).data.find(p => p.id === id).stock, 1);
    assert.equal((await call('/api/orders', 'POST', { customer: 'Cliente', items: [{ id, quantity: 2 }] })).status, 400);
    assert.equal((await call('/api/orders/' + order.data.id, 'PATCH', { status: 'Completado' })).status, 200);
    assert.equal((await call('/api/orders')).data[0].status, 'Completado');
    assert.equal((await call('/api/orders/' + order.data.id, 'PATCH', { paymentStatus: 'Verificado' })).status, 200);
    assert.equal((await call('/api/orders')).data[0].paymentStatus, 'Verificado');
    assert.equal((await call('/api/orders', 'POST', { customer: 'Cliente', ...delivery, paymentMethod: 'PayPal', items: [{ id: 'p1', quantity: 1 }] })).status, 400);
    const linked = await call('/api/products', 'POST', { title: 'Libro', category: 'Otros', city: 'Santiago', seller: 'Tienda', price: 200, stock: 2, paypalLink: 'https://example.com/pay', cardLink: 'https://example.com/card' });
    const online = await call('/api/orders', 'POST', { customer: 'Cliente', ...delivery, paymentMethod: 'PayPal', items: [{ id: linked.data.id, quantity: 1 }] });
    assert.equal(online.status, 201);
    assert.equal(online.data.checkoutUrl, 'https://example.com/pay');
    assert.equal(online.data.paymentStatus, 'Pendiente');
    assert.equal((await call('/api/products/' + id, 'DELETE')).status, 200);
    assert.ok(fs.existsSync(path.join(dir, 'market.json')));
  } finally {
    child.kill();
    if (child.exitCode === null) await once(child, 'exit');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
