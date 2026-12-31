import { products, categories } from './products.js';
const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(n);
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
    cart[p.id] = Math.min((cart[p.id] || 0)+1, p.stock);
    save(); cartView();
  }, 'primary');
  box.append(image,el('div',money(p.price),'price'),el('p',p.description),add); body.append(box);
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
    controls.append(btn('−', () => { if (--cart[p.id] <= 0) delete cart[p.id]; save(); cartView(); },'mini'),el('span',quantity),btn('+', () => { cart[p.id] = Math.min(quantity+1,p.stock); save(); cartView(); },'mini'));
    line.append(el('strong',p.title),controls); body.append(line);
  }
  body.append(el('div','Total ' + money(total),'price'),el('p','Esta es una vista previa. La compra y el pago aún no están habilitados.','muted'));
}
$('close').addEventListener('click', () => $('dialog').close());
$('cartButton').addEventListener('click', cartView);
$('search').addEventListener('input', render);
$('sort').addEventListener('change', render);
save(); chips(); render();
