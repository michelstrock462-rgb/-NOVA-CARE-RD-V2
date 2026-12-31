import { products, categories } from './products.js';
import { business } from './settings.js';
const $ = id => document.getElementById(id);
if (/^[1-9][0-9]{7,14}$/.test(business.whatsapp)) {
  const contact = $('whatsappContact');
  contact.href = 'https://wa.me/' + business.whatsapp + '?text=' + encodeURIComponent('Hola, quiero consultar sobre NOVA CARE RD V2.');
  contact.hidden = false;
}
const money = n => new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(n);
const limit = p => p.stock == null ? 1 : p.stock;
let category = 'Todos';
let cart = {};
try { cart = JSON.parse(localStorage.getItem('nova-preview-cart') || '{}'); } catch {}
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function btn(text, action, cls) {
  const n = el('button', text, cls);
  n.addEventListener('click', action);
  return n;
}
function save() {
  localStorage.setItem('nova-preview-cart', JSON.stringify(cart));
  $('count').textContent = Object.values(cart).reduce((a,b) => a+b, 0);
}
function modal(title) {
  $('dialogTitle').textContent = title;
  const body = $('dialogBody'); body.replaceChildren();
  if (!$('dialog').open) $('dialog').showModal();
  return body;
}
function chips() {
  $('categories').replaceChildren(...['Todos', ...categories].map(c => {
    const b = btn(c, () => { category = c; chips(); render(); }, c === category ? 'active' : '');
    b.setAttribute('aria-pressed', String(c === category)); return b;
  }));
}
function render() {
  const query = $('search').value.toLowerCase().trim();
  const list = products.filter(p => (category === 'Todos' || p.category === category) && [p.title,p.city,p.seller].join(' ').toLowerCase().includes(query));
  if ($('sort').value === 'low') list.sort((a,b) => a.price-b.price);
  if ($('sort').value === 'high') list.sort((a,b) => b.price-a.price);
  $('results').textContent = list.length + ' productos';
  const cards = list.map(p => {
    const card = el('article', undefined, 'card');
    const image = el('img'); image.src = '.' + p.image; image.alt = p.title;
    const body = el('div', undefined, 'cardBody');
    body.append(el('div',p.category,'tag'), el('h3',p.title), el('div',money(p.price),'price'), el('div',p.city + ' · ' + p.seller,'muted'), btn('Ver producto', () => details(p), 'primary'));
    card.append(image,body); return card;
  });
  $('products').replaceChildren(...(cards.length ? cards : [el('p','No hay resultados.','empty')]));
}
function details(p) {
  const body = modal(p.title);
  const box = el('div', undefined, 'stack');
  const image = el('img'); image.src = '.' + p.image; image.alt = p.title; image.style.width = '100%';
  const add = btn('Agregar al carrito', () => {
    cart[p.id] = Math.min((cart[p.id] || 0)+1, limit(p));
    save(); cartView();
  }, 'primary');
  box.append(image,el('div',money(p.price),'price'),el('p',p.description),add);
  if (p.stock == null) box.append(el('p','Disponibilidad por confirmar. Ilustración de referencia.','muted'));
  for (const [label, url] of [['Pagar con PayPal', p.paypalLink || p.paymentLink], ['Pagar con tarjeta', p.cardLink]]) {
    if (!url || (p.stock != null && p.stock < 1)) continue;
    const link = el('a', label + (p.paypalPrice && label === 'Pagar con PayPal' ? ' · US$' + p.paypalPrice.toFixed(2) : ''), 'payLink'); link.href = url;
    box.append(link);
  }
  body.append(box);
}
function cartView() {
  const body = modal('Tu carrito');
  const entries = Object.entries(cart).map(([id,quantity]) => ({p:products.find(p => p.id === id),quantity})).filter(x => x.p && x.quantity > 0);
  if (!entries.length) { body.append(el('p','Tu carrito está vacío.','empty')); return; }
  let total = 0;
  for (const {p,quantity} of entries) {
    total += p.price*quantity;
    const line = el('div',undefined,'line');
    const controls = el('div',undefined,'row');
    controls.append(btn('−', () => { if (--cart[p.id] <= 0) delete cart[p.id]; save(); cartView(); },'mini'),el('span',quantity),btn('+', () => { cart[p.id] = Math.min(quantity+1,limit(p)); save(); cartView(); },'mini'));
    line.append(el('strong',p.title),controls); body.append(line);
  }
  body.append(el('div','Total ' + money(total),'price'));
  body.append(el('p','Pago en la entrega · Resumen de pedido','muted'));
  const summary = entries.map(({p,quantity}) => quantity + ' × ' + p.title + ' — ' + money(p.price*quantity)).join('\n') + '\nTotal: ' + money(total) + '\nMétodo: pago en la entrega';
  const text = el('textarea'); text.readOnly = true; text.value = summary;
  text.setAttribute('aria-label', 'Resumen del pedido'); text.style.width = '100%'; text.style.minHeight = '130px';
  const download = btn('Guardar resumen', () => {
    const url = URL.createObjectURL(new Blob([summary], {type:'text/plain;charset=utf-8'}));
    const a = el('a'); a.href = url; a.download = 'nova-care-pedido.txt'; a.click();
    URL.revokeObjectURL(url);
  }, 'primary');
  body.append(text, download, el('p','Comparte el resumen con el vendedor para confirmar disponibilidad y entrega. Este sitio todavía no envía pedidos.','muted'));
  if (/^[1-9][0-9]{7,14}$/.test(business.whatsapp)) {
    const link = el('a', 'Enviar resumen por WhatsApp', 'payLink');
    link.href = 'https://wa.me/' + business.whatsapp + '?text=' + encodeURIComponent(summary);
    body.append(link);
  }
}
$('close').addEventListener('click', () => $('dialog').close());
$('cartButton').addEventListener('click', cartView);
$('search').addEventListener('input', render);
$('sort').addEventListener('change', render);
save(); chips(); render();
