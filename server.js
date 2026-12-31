import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { initialProducts, validateProduct, quoteCart } from './catalog.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || path.join(root, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const dbFile = path.join(dataDir, 'market.json');
let db = fs.existsSync(dbFile) ? JSON.parse(fs.readFileSync(dbFile, 'utf8')) : { products: structuredClone(initialProducts), orders: [] };
function save(next) {
  const temp = dbFile + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(next, null, 2));
  fs.renameSync(temp, dbFile);
  db = next;
}
function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}
async function body(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 3000000) throw new Error('Solicitud demasiado grande.');
  }
  return JSON.parse(text || '{}');
}
const staticFiles = new Map([
  ['/', ['public/index.html', 'text/html']],
  ['/app.js', ['public/app.js', 'text/javascript']],
  ['/styles.css', ['public/styles.css', 'text/css']],
  ...['headphones', 'lamp', 'shoes', 'watch', 'speaker', 'chair'].map(n => ['/images/' + n + '.svg', ['public/images/' + n + '.svg', 'image/svg+xml']])
]);
const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  try {
    if (req.method === 'GET' && staticFiles.has(pathname)) {
      const [file, type] = staticFiles.get(pathname);
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
      res.end(fs.readFileSync(path.join(root, file)));
      return;
    }
    if (req.method === 'GET' && pathname === '/api/products') return json(res, 200, db.products);
    if (req.method === 'GET' && pathname === '/api/orders') return json(res, 200, db.orders);
    if (req.method === 'POST' && pathname === '/api/products') {
      const input = await body(req);
      const product = { ...validateProduct(input), id: randomUUID() };
      save({ ...db, products: [product, ...db.products] });
      return json(res, 201, product);
    }
    const productId = pathname.match(/^\/api\/products\/([a-zA-Z0-9-]+)$/)?.[1];
    if (productId && req.method === 'PUT') {
      const input = await body(req);
      if (!db.products.some(p => p.id === productId)) return json(res, 404, { error: 'Producto no encontrado.' });
      const product = { ...validateProduct(input), id: productId };
      save({ ...db, products: db.products.map(p => p.id === productId ? product : p) });
      return json(res, 200, product);
    }
    if (productId && req.method === 'DELETE') {
      if (!db.products.some(p => p.id === productId)) return json(res, 404, { error: 'Producto no encontrado.' });
      save({ ...db, products: db.products.filter(p => p.id !== productId) });
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && pathname === '/api/orders') {
      const input = await body(req);
      const quote = quoteCart(input.items, db.products);
      const customer = String(input.customer || '').trim();
      if (!customer || customer.length > 80) throw new Error('Escribe un nombre para el pedido.');
      const deliveryPhone = String(input.deliveryPhone || '').trim();
      const deliveryAddress = String(input.deliveryAddress || '').trim();
      const deliveryNotes = String(input.deliveryNotes || '').trim();
      if (!/^[+0-9 ()-]{7,25}$/.test(deliveryPhone) || !deliveryAddress || deliveryAddress.length > 300 || deliveryNotes.length > 500) throw new Error('Revisa el teléfono y la dirección de entrega.');
      const paymentMethod = input.paymentMethod || 'Entrega';
      if (!['Entrega', 'PayPal', 'Tarjeta'].includes(paymentMethod)) throw new Error('Método de pago inválido.');
      let checkoutUrl = '';
      if (paymentMethod !== 'Entrega') {
        if (quote.lines.length !== 1 || quote.lines[0].quantity !== 1) throw new Error('El pago externo solo está disponible para una unidad.');
        const product = db.products.find(p => p.id === quote.lines[0].id);
        checkoutUrl = paymentMethod === 'PayPal' ? (product.paypalLink || product.paymentLink || '') : (product.cardLink || '');
        if (!checkoutUrl) throw new Error('El vendedor no ha configurado este enlace de pago.');
      }
      const order = { id: randomUUID(), customer, deliveryPhone, deliveryAddress, deliveryNotes, ...quote, paymentMethod, paymentStatus: 'Pendiente', checkoutUrl, createdAt: new Date().toISOString(), status: 'Pendiente' };
      const quantities = new Map(quote.lines.map(l => [l.id, l.quantity]));
      save({ products: db.products.map(p => ({ ...p, stock: p.stock - (quantities.get(p.id) || 0) })), orders: [order, ...db.orders] });
      return json(res, 201, order);
    }
    const orderId = pathname.match(/^\/api\/orders\/([a-zA-Z0-9-]+)$/)?.[1];
    if (orderId && req.method === 'PATCH') {
      const input = await body(req);
      if (input.status !== undefined && !['Pendiente', 'Preparando', 'Enviado', 'Entregado', 'Cancelado', 'Completado'].includes(input.status)) throw new Error('Estado inválido.');
      if (input.paymentStatus !== undefined && !['Pendiente', 'Verificado'].includes(input.paymentStatus)) throw new Error('Estado de pago inválido.');
      if (input.status === undefined && input.paymentStatus === undefined) throw new Error('No hay cambios.');
      if (!db.orders.some(o => o.id === orderId)) return json(res, 404, { error: 'Pedido no encontrado.' });
      const changes = {};
      if (input.status !== undefined) changes.status = input.status;
      if (input.paymentStatus !== undefined) changes.paymentStatus = input.paymentStatus;
      save({ ...db, orders: db.orders.map(o => o.id === orderId ? { ...o, ...changes } : o) });
      return json(res, 200, { ok: true });
    }
    json(res, 404, { error: 'Ruta no encontrada.' });
  } catch (error) {
    json(res, 400, { error: error.message || 'No se pudo completar la solicitud.' });
  }
});
server.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => {
  console.log('NOVA CARE RD V2: http://127.0.0.1:' + server.address().port);
});
