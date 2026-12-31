const $ = id => document.getElementById(id);
const categories = ['Electrónica', 'Hogar', 'Moda', 'Vehículos', 'Deportes', 'Otros'];
const pictures = ['headphones', 'lamp', 'shoes', 'watch', 'speaker', 'chair'];
const money = value => new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', maximumFractionDigits: 2 }).format(value);
let products = [];
let category = 'Todos';
let cart = {};
let knownOrders;
try { cart = JSON.parse(localStorage.getItem('nova-cart') || '{}'); } catch { cart = {}; }
let timer;
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function button(label, action, cls) {
  const el = node('button', label, cls);
  el.type = 'button';
  el.addEventListener('click', action);
  return el;
}
function notice(message) {
  $('notice').textContent = message;
  $('notice').style.display = 'block';
  clearTimeout(timer);
  timer = setTimeout(() => { $('notice').style.display = 'none'; }, 3500);
}
async function api(url, method = 'GET', data) {
  const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'No se pudo completar la solicitud.');
  return result;
}
function safe(action) {
  return async (...args) => { try { await action(...args); } catch (error) { notice(error.message); } };
}
function saveCart() {
  localStorage.setItem('nova-cart', JSON.stringify(cart));
  $('count').textContent = Object.values(cart).reduce((a, b) => a + b, 0);
}
function modal(title) {
  $('dialogTitle').textContent = title;
  const body = $('dialogBody');
  body.replaceChildren();
  if (!$('dialog').open) $('dialog').showModal();
  return body;
}
function renderCategories() {
  $('categories').replaceChildren(...['Todos', ...categories].map(c => {
    const b = button(c, () => { category = c; renderCategories(); renderProducts(); }, c === category ? 'active' : '');
    b.setAttribute('aria-pressed', String(c === category));
    return b;
  }));
}
function renderProducts() {
  const query = $('search').value.trim().toLocaleLowerCase();
  let list = products.filter(p => (category === 'Todos' || p.category === category) && [p.title, p.city, p.seller, p.description].join(' ').toLocaleLowerCase().includes(query));
  if ($('sort').value === 'low') list.sort((a, b) => a.price - b.price);
  if ($('sort').value === 'high') list.sort((a, b) => b.price - a.price);
  $('results').textContent = list.length + ' productos';
  const cards = list.map(p => {
    const card = node('article', undefined, 'card');
    const img = node('img');
    img.src = p.image; img.alt = p.title;
    const body = node('div', undefined, 'cardBody');
    body.append(node('div', p.category, 'tag'), node('h3', p.title), node('div', money(p.price), 'price'), node('div', p.city + ' · ' + p.seller, 'muted'));
    body.append(button('Ver producto', () => details(p), 'primary'));
    card.append(img, body);
    return card;
  });
  $('products').replaceChildren(...(cards.length ? cards : [node('p', 'No hay productos para esta búsqueda.', 'empty')]));
}
function details(p) {
  const body = modal(p.title);
  const box = node('div', undefined, 'stack');
  const img = node('img'); img.src = p.image; img.alt = p.title; img.style.width = '100%'; img.style.borderRadius = '12px';
  box.append(img, node('div', money(p.price), 'price'), node('p', p.description), node('p', p.city + ' · ' + p.seller, 'muted'), node('p', 'Disponibles: ' + p.stock));
  const add = button('Agregar al carrito', () => {
    if ((cart[p.id] || 0) >= p.stock) return notice('No hay más unidades disponibles.');
    cart[p.id] = (cart[p.id] || 0) + 1; saveCart(); $('dialog').close(); notice('Producto agregado.');
  }, 'primary');
  add.disabled = p.stock < 1;
  box.append(add);
  body.append(box);
}
async function refresh() {
  products = await api('/api/products');
  for (const id of Object.keys(cart)) {
    const p = products.find(x => x.id === id);
    if (!p || p.stock < 1) delete cart[id];
    else cart[id] = Math.min(cart[id], p.stock);
  }
  saveCart(); renderProducts();
}
function cartView() {
  const body = modal('Tu carrito');
  const entries = Object.entries(cart).map(([id, quantity]) => ({ p: products.find(p => p.id === id), quantity })).filter(x => x.p);
  if (!entries.length) { body.append(node('p', 'Tu carrito está vacío.', 'empty')); return; }
  let total = 0;
  for (const { p, quantity } of entries) {
    total += p.price * quantity;
    const line = node('div', undefined, 'line');
    const info = node('div');
    info.append(node('strong', p.title), node('div', money(p.price * quantity), 'muted'));
    const controls = node('div', undefined, 'row');
    controls.append(button('−', () => { if (--cart[p.id] <= 0) delete cart[p.id]; saveCart(); cartView(); }, 'mini'), node('span', quantity), button('+', () => {
      if (quantity >= p.stock) return notice('Disponibilidad insuficiente.');
      cart[p.id]++; saveCart(); cartView();
    }, 'mini'));
    line.append(info, controls); body.append(line);
  }
  const form = node('form', undefined, 'stack');
  form.style.marginTop = '16px';
  const label = node('label', 'Nombre para el pedido');
  const input = node('input'); input.required = true; input.maxLength = 80; input.name = 'customer';
  label.append(input);
  const deliveryFields = node('div', undefined, 'stack');
  field(deliveryFields, 'Teléfono de entrega', 'deliveryPhone', '', { type: 'tel', max: 25 });
  field(deliveryFields, 'Dirección de entrega', 'deliveryAddress', '', { area: true, max: 300 });
  field(deliveryFields, 'Notas de entrega', 'deliveryNotes', '', { area: true, max: 500, required: false });
  const onlineProduct = entries.length === 1 && entries[0].quantity === 1 ? entries[0].p : null;
  const paymentLabel = node('label', 'Método de pago');
  const payment = node('select');
  const methods = [['Entrega', 'Pagar en la entrega']];
  if (onlineProduct && (onlineProduct.paypalLink || onlineProduct.paymentLink)) methods.push(['PayPal', 'PayPal']);
  if (onlineProduct?.cardLink) methods.push(['Tarjeta', 'Tarjeta de crédito']);
  for (const [value, title] of methods) {
    const option = node('option', title); option.value = value; payment.append(option);
  }
  paymentLabel.append(payment);
  const paymentNote = node('p', '', 'muted');
  function describePayment() {
    paymentNote.textContent = payment.value === 'Entrega' ? 'Pagarás al recibir el pedido.' : 'Después de crear el pedido abrirás la página del proveedor. El vendedor debe verificar el pago.';
  }
  payment.addEventListener('change', describePayment); describePayment();
  const submit = node('button', 'Crear pedido', 'primary'); submit.type = 'submit';
  form.append(node('div', 'Total ' + money(total), 'price'), label, deliveryFields, paymentLabel, paymentNote, submit);
  form.addEventListener('submit', safe(async event => {
    event.preventDefault(); submit.disabled = true;
    try {
      const delivery = Object.fromEntries([...deliveryFields.querySelectorAll('input,textarea')].map(el => [el.name, el.value]));
      const order = await api('/api/orders', 'POST', { customer: input.value, ...delivery, paymentMethod: payment.value, items: entries.map(({ p, quantity }) => ({ id: p.id, quantity })) });
      cart = {}; saveCart(); await refresh();
      const result = modal('Pedido creado');
      result.append(node('p', 'Tu pedido está pendiente.'), node('p', 'Referencia: ' + order.id, 'muted'));
      if (order.checkoutUrl) {
        const link = node('a', 'Continuar al pago', 'payLink'); link.href = order.checkoutUrl;
        result.append(link, node('p', 'Guarda la referencia del pedido antes de continuar.', 'muted'));
      }
    } finally { submit.disabled = false; }
  }));
  body.append(form);
}
function field(form, labelText, name, value, options = {}) {
  const label = node('label', labelText);
  let input;
  if (options.choices) {
    input = node('select');
    for (const [v, title] of options.choices) { const option = node('option', title); option.value = v; input.append(option); }
  } else input = node(options.area ? 'textarea' : 'input');
  input.name = name; input.value = value ?? '';
  if (options.type) input.type = options.type;
  if (options.required !== false) input.required = true;
  if (options.max) input.maxLength = options.max;
  if (options.min) input.min = options.min;
  if (options.step) input.step = options.step;
  label.append(input); form.append(label);
}
function productForm(p) {
  const body = modal(p ? 'Editar producto' : 'Nuevo producto');
  const form = node('form', undefined, 'stack');
  field(form, 'Nombre', 'title', p?.title, { max: 100 });
  field(form, 'Categoría', 'category', p?.category || categories[0], { choices: categories.map(c => [c, c]) });
  field(form, 'Precio en RD$', 'price', p?.price, { type: 'number', min: '0.01', step: '0.01' });
  field(form, 'Unidades', 'stock', p?.stock ?? 1, { type: 'number', min: '0', step: '1' });
  field(form, 'Ciudad', 'city', p?.city, { max: 80 });
  field(form, 'Vendedor', 'seller', p?.seller, { max: 80 });
  field(form, 'Descripción', 'description', p?.description, { area: true, max: 1000, required: false });
  field(form, 'Enlace de pago del vendedor (opcional)', 'paymentLink', p?.paymentLink, { type: 'url', max: 2000, required: false });
  field(form, 'Enlace PayPal (opcional)', 'paypalLink', p?.paypalLink, { type: 'url', max: 2000, required: false });
  field(form, 'Enlace para tarjeta (opcional)', 'cardLink', p?.cardLink, { type: 'url', max: 2000, required: false });
  field(form, 'Ilustración', 'image', p?.image || '/images/headphones.svg', { choices: pictures.map(n => ['/images/' + n + '.svg', n]) });
  const photoLabel = node('label', 'Foto propia (opcional, hasta 2 MB)');
  const photoInput = node('input');
  photoInput.type = 'file'; photoInput.accept = 'image/png,image/jpeg,image/webp';
  photoLabel.append(photoInput); form.append(photoLabel);
  if (p?.image?.startsWith('data:')) photoLabel.append(node('span', 'El producto tiene una foto guardada.', 'muted'));
  const submit = node('button', 'Guardar', 'primary'); submit.type = 'submit'; form.append(submit);
  form.addEventListener('submit', safe(async e => {
    e.preventDefault(); submit.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(form));
      if (photoInput.files.length) {
        const file = photoInput.files[0];
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2000000) throw new Error('Usa una imagen PNG, JPEG o WebP de hasta 2 MB.');
        data.image = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('No se pudo leer la foto.'));
          reader.readAsDataURL(file);
        });
      } else if (p?.image?.startsWith('data:')) {
        data.image = p.image;
      }
      await api(p ? '/api/products/' + p.id : '/api/products', p ? 'PUT' : 'POST', data);
      await refresh(); await management(); notice('Producto guardado.');
    } finally { submit.disabled = false; }
  }));
  body.append(form);
}
async function management() {
  const orders = await api('/api/orders');
  const body = modal('Gestión del mercado');
  body.append(node('p', 'Panel de demostración local.', 'muted'), button('Nuevo producto', () => productForm(), 'primary'), node('h3', 'Productos'));
  for (const p of products) {
    const line = node('div', undefined, 'line');
    const controls = node('div', undefined, 'row');
    controls.append(button('Editar', () => productForm(p), 'mini'), button('Eliminar', safe(async () => {
      if (!confirm('¿Eliminar este producto?')) return;
      await api('/api/products/' + p.id, 'DELETE'); await refresh(); await management(); notice('Producto eliminado.');
    }), 'mini danger'));
    line.append(node('span', p.title + ' · ' + p.stock), controls); body.append(line);
  }
  body.append(node('h3', 'Pedidos'));
  if (!orders.length) body.append(node('p', 'Todavía no hay pedidos.', 'muted'));
  for (const order of orders) {
    const line = node('div', undefined, 'line');
    const info = node('div');
    info.append(node('strong', order.customer + ' · ' + money(order.total)), node('div', order.lines.map(l => l.quantity + ' × ' + l.title).join(', '), 'muted'), node('div', 'Pago: ' + (order.paymentMethod || 'Entrega') + ' · ' + (order.paymentStatus || 'Pendiente'), 'muted'));
    if (order.deliveryAddress) info.append(node('div', order.deliveryAddress + ' · ' + order.deliveryPhone, 'muted'));
    if (order.deliveryNotes) info.append(node('div', order.deliveryNotes, 'muted'));
    const select = node('select'); select.setAttribute('aria-label', 'Estado del pedido');
    for (const status of ['Pendiente', 'Preparando', 'Enviado', 'Entregado', 'Cancelado', 'Completado']) { const opt = node('option', status); opt.value = status; select.append(opt); }
    select.value = order.status;
    select.addEventListener('change', safe(async () => {
      try { await api('/api/orders/' + order.id, 'PATCH', { status: select.value }); notice('Estado actualizado.'); }
      catch (e) { select.value = order.status; throw e; }
      order.status = select.value;
    }));
    const controls = node('div', undefined, 'stack');
    const paid = node('select'); paid.setAttribute('aria-label', 'Estado del pago');
    for (const status of ['Pendiente', 'Verificado']) { const opt = node('option', status); opt.value = status; paid.append(opt); }
    paid.value = order.paymentStatus || 'Pendiente';
    paid.addEventListener('change', safe(async () => {
      try { await api('/api/orders/' + order.id, 'PATCH', { paymentStatus: paid.value }); }
      catch (e) { paid.value = order.paymentStatus || 'Pendiente'; throw e; }
      order.paymentStatus = paid.value; notice('Estado de pago actualizado.');
    }));
    controls.append(select, paid);
    line.append(info, controls); body.append(line);
  }
}
async function checkOrders() {
  try {
    const orders = await api('/api/orders');
    const pending = orders.filter(o => o.status === 'Pendiente');
    $('orderBadge').textContent = pending.length;
    $('orderBadge').hidden = !pending.length;
    const ids = new Set(orders.map(o => o.id));
    if (knownOrders && [...ids].some(id => !knownOrders.has(id))) notice('Nuevo pedido recibido.');
    knownOrders = ids;
  } catch {}
}
$('close').addEventListener('click', () => $('dialog').close());
$('cartButton').addEventListener('click', cartView);
$('manage').addEventListener('click', safe(management));
$('search').addEventListener('input', renderProducts);
$('sort').addEventListener('change', renderProducts);
renderCategories();
saveCart();
safe(refresh)();
checkOrders();
setInterval(checkOrders, 30000);
