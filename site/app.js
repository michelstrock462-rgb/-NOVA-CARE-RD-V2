import { products, categories } from './products.js';
import { business } from './settings.js';
const $ = id => document.getElementById(id);
if (/^[1-9][0-9]{7,14}$/.test(business.whatsapp)) {
  const contact = $('whatsappContact');
  contact.href = 'https://wa.me/' + business.whatsapp + '?text=' + encodeURIComponent('Hola, quiero consultar sobre NOVA CARE RD V2.');
  contact.hidden = false;
  const international = $('internationalContact');
  international.href = 'https://wa.me/' + business.whatsapp + '?text=' + encodeURIComponent('Hola, quiero consultar una compra fuera de República Dominicana. ¿Qué opciones de entrega tienen?');
  international.hidden = false;
}
const money = n => new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP' }).format(n);
const limit = p => p.stock == null ? 1 : p.stock;
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
let category = 'Todos';
let cart = {};
let favorites = new Set();
let favoritesOnly = false;
let requests = [];
try {
  const saved = JSON.parse(localStorage.getItem('nova-requests') || '[]');
  if (Array.isArray(saved)) requests = saved.filter(r => r && typeof r.reference === 'string' && Array.isArray(r.items));
} catch {}
function saveRequests() {
  localStorage.setItem('nova-requests', JSON.stringify(requests.slice(0, 30)));
}
function requestHistory() {
  const body = modal('Mis solicitudes');
  body.append(el('p', 'Historial guardado solo en este navegador. No confirma pagos ni entregas.', 'muted'));
  if (!requests.length) { body.append(el('p', 'Todavía no tienes solicitudes guardadas.', 'empty')); return; }
  for (const request of requests) {
    const row = el('div', undefined, 'historyRow');
    row.append(el('strong', request.reference), el('p', new Date(request.date).toLocaleString('es-DO'), 'muted'));
    for (const item of request.items) row.append(el('p', item.quantity + ' × ' + item.title));
    row.append(el('p', 'Total estimado ' + money(request.total), 'price'), el('p', 'Preparada para WhatsApp', 'muted'));
    if (/^[1-9][0-9]{7,14}$/.test(business.whatsapp)) {
      const link = el('a', 'Consultar por WhatsApp', 'payLink');
      const items = request.items.map(i => i.quantity + ' × ' + i.title).join('\n');
      link.href = 'https://wa.me/' + business.whatsapp + '?text=' + encodeURIComponent('Hola, consulto la solicitud ' + request.reference + '\n' + items);
      row.append(link);
    }
    row.append(btn('Eliminar del historial', () => {
      if (!confirm('¿Eliminar esta solicitud del historial del navegador?')) return;
      requests = requests.filter(r => r.reference !== request.reference); saveRequests(); requestHistory();
    }, 'mini'));
    body.append(row);
  }
}
try {
  const saved = JSON.parse(localStorage.getItem('nova-favorites') || '[]');
  if (Array.isArray(saved)) favorites = new Set(saved.filter(id => products.some(p => p.id === id)));
} catch {}
function saveFavorites() {
  localStorage.setItem('nova-favorites', JSON.stringify([...favorites]));
  $('favoriteCount').textContent = favorites.size;
  $('favoritesButton').setAttribute('aria-pressed', String(favoritesOnly));
}
try { cart = JSON.parse(localStorage.getItem('nova-preview-cart') || '{}'); } catch {}
if (!cart || typeof cart !== 'object' || Array.isArray(cart)) cart = {};
for (const [id, qty] of Object.entries(cart)) {
  const product = products.find(p => p.id === id);
  if (!product || !Number.isInteger(qty) || qty < 1 || limit(product) < 1) delete cart[id];
  else cart[id] = Math.min(qty, limit(product));
}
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
  const query = normalize($('search').value);
  const list = products.filter(p => (!favoritesOnly || favorites.has(p.id)) && (category === 'Todos' || p.category === category) && normalize([p.title,p.city,p.seller,p.description,p.category].join(' ')).includes(query));
  if ($('sort').value === 'low') list.sort((a,b) => a.price-b.price);
  if ($('sort').value === 'high') list.sort((a,b) => b.price-a.price);
  $('results').textContent = list.length + ' productos';
  const cards = list.map(p => {
    const card = el('article', undefined, 'card');
    const image = el('img'); image.src = '.' + p.image; image.alt = p.title;
    const body = el('div', undefined, 'cardBody');
    const favorite = btn(favorites.has(p.id) ? '★ Guardado' : '☆ Guardar', () => {
      if (favorites.has(p.id)) favorites.delete(p.id); else favorites.add(p.id);
      saveFavorites(); render();
    }, 'favoriteToggle');
    favorite.setAttribute('aria-pressed', String(favorites.has(p.id)));
    favorite.setAttribute('aria-label', (favorites.has(p.id) ? 'Quitar de favoritos: ' : 'Guardar en favoritos: ') + p.title);
    body.append(el('div',p.category,'tag'), el('h3',p.title), el('div',money(p.price),'price'), el('div',p.city + ' · ' + p.seller,'muted'), favorite, btn('Ver producto', () => details(p), 'primary'));
    card.append(image,body); return card;
  });
  $('products').replaceChildren(...(cards.length ? cards : [el('p',favoritesOnly ? 'No hay favoritos para estos filtros.' : 'No hay resultados.','empty')]));
}
function details(p) {
  const body = modal(p.title);
  const box = el('div', undefined, 'stack');
  const image = el('img'); image.src = '.' + p.image; image.alt = p.title; image.style.width = '100%';
  const add = btn('Agregar al carrito', () => {
    cart[p.id] = Math.min((cart[p.id] || 0)+1, limit(p));
    save(); cartView();
  }, 'primary');
  if (limit(p) < 1) add.disabled = true;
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
  body.append(el('p','Pago en la entrega · Solicitud de pedido','muted'));
  const summary = entries.map(({p,quantity}) => quantity + ' × ' + p.title + ' — ' + money(p.price*quantity)).join('\n') + '\nTotal: ' + money(total) + '\nMétodo: pago en la entrega';
  const text = el('textarea'); text.readOnly = true; text.value = summary;
  text.setAttribute('aria-label', 'Resumen del pedido'); text.style.width = '100%'; text.style.minHeight = '130px';
  const download = btn('Guardar resumen', () => {
    const url = URL.createObjectURL(new Blob([summary], {type:'text/plain;charset=utf-8'}));
    const a = el('a'); a.href = url; a.download = 'nova-care-pedido.txt'; a.click();
    URL.revokeObjectURL(url);
  }, 'primary');
  body.append(text, download, el('p','Confirma disponibilidad y entrega con el vendedor.','muted'));
  if (/^[1-9][0-9]{7,14}$/.test(business.whatsapp)) {
    const guest = el('details', undefined, 'guestCheckout');
    const guestTitle = el('summary', 'Continuar como invitado');
    guest.append(guestTitle, el('p', 'No necesitas crear una cuenta para solicitar tu pedido.', 'muted'));
    const form = el('form', undefined, 'stack');
    function addField(label, name, required, multiline, max) {
      const wrapper = el('label', label);
      const input = el(multiline ? 'textarea' : 'input');
      input.name = name; input.required = required; input.maxLength = max;
      wrapper.append(input); form.append(wrapper);
      return input;
    }
    const destinationLabel = el('label', 'Destino');
    const destination = el('select'); destination.name = 'destination';
    for (const [value, label] of [['RD','República Dominicana'], ['Exterior','Fuera de República Dominicana']]) {
      const option = el('option', label); option.value = value; destination.append(option);
    }
    destinationLabel.append(destination); form.append(destinationLabel);
    const country = addField('País de destino (si es fuera de RD)', 'country', false, false, 80);
    country.parentElement.hidden = true;
    const destinationNote = el('p', '', 'muted'); form.append(destinationNote);
    destination.addEventListener('change', () => {
      const abroad = destination.value === 'Exterior';
      country.parentElement.hidden = !abroad; country.required = abroad;
      destinationNote.textContent = abroad ? 'El vendedor debe confirmar disponibilidad, envío y total antes del pago.' : '';
    });
    addField('Nombre para la entrega', 'customer', true, false, 80);
    const address = addField('Dirección y ciudad', 'address', true, true, 250);
    destination.addEventListener('change', () => {
      address.required = destination.value === 'RD';
      address.parentElement.firstChild.textContent = destination.value === 'RD' ? 'Dirección y ciudad' : 'Ciudad o zona (opcional)';
    });
    addField('Notas de entrega (opcional)', 'notes', false, true, 300);
    const prepare = el('button', 'Preparar mensaje de WhatsApp', 'primary'); prepare.type = 'submit';
    const result = el('div');
    form.append(prepare, result);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(form);
      const abroad = data.get('destination') === 'Exterior';
      const reference = 'NC-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      const orderSummary = abroad ? summary.replace('\nMétodo: pago en la entrega', '\nPago y envío por confirmar') : summary;
      const message = (abroad ? 'Hola, quiero consultar este pedido internacional en NOVA CARE RD V2.' : 'Hola, quiero solicitar este pedido en NOVA CARE RD V2.') + '\nReferencia: ' + reference + '\n\n' + orderSummary +
        '\nDestino: ' + (abroad ? data.get('country') : 'República Dominicana') +
        '\nNombre: ' + data.get('customer') + '\nDirección o ciudad: ' + data.get('address') +
        (data.get('notes') ? '\nNotas: ' + data.get('notes') : '') + '\nPor favor, confirmen disponibilidad y entrega.';
      const link = el('a', 'Abrir WhatsApp para enviar', 'payLink');
      link.href = 'https://wa.me/' + business.whatsapp + '?text=' + encodeURIComponent(message);
      let savedReference = '';
      link.addEventListener('click', () => {
        if (savedReference) return;
        savedReference = reference;
        requests.unshift({ reference: savedReference, date: new Date().toISOString(),
          items: entries.map(({p,quantity}) => ({ title: p.title, quantity })), total });
        requests = requests.slice(0, 30); saveRequests();
      });
      result.replaceChildren(link, el('p', 'Revisa el mensaje en WhatsApp antes de enviarlo.', 'muted'));
    });
    form.addEventListener('input', () => result.replaceChildren());
    guest.append(form);
    body.append(guest);
  }
}
$('close').addEventListener('click', () => $('dialog').close());
$('cartButton').addEventListener('click', cartView);
$('historyButton').addEventListener('click', requestHistory);
$('favoritesButton').addEventListener('click', () => {
  favoritesOnly = !favoritesOnly;
  if (favoritesOnly) { category = 'Todos'; $('search').value = ''; chips(); }
  saveFavorites(); render();
  $('results').textContent += favoritesOnly ? ' · Favoritos' : '';
});
$('search').addEventListener('input', render);
$('sort').addEventListener('change', render);
save(); saveFavorites(); chips(); render();
