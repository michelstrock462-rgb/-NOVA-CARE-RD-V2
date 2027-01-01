import { products, categories } from './products.js';
import { business } from './settings.js';
import { translate } from './languages.js';
const $ = id => document.getElementById(id);
let displaySettings = { theme: 'light', textSize: 'normal', language: 'es' };
try {
  const saved = JSON.parse(localStorage.getItem('nova-display-settings') || '{}');
  if (['light', 'dark', 'system'].includes(saved.theme)) displaySettings.theme = saved.theme;
  if (['normal', 'large'].includes(saved.textSize)) displaySettings.textSize = saved.textSize;
  if (['es', 'ht', 'fr', 'en'].includes(saved.language)) displaySettings.language = saved.language;
} catch {}
const t = text => typeof text === 'string' ? translate(text, displaySettings.language) : text;
document.documentElement.lang = displaySettings.language;
document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = t(node.textContent); });
$('search').placeholder = t($('search').placeholder);
$('close').textContent = t($('close').textContent);
function applyDisplaySettings() {
  document.documentElement.dataset.theme = displaySettings.theme;
  document.documentElement.dataset.textSize = displaySettings.textSize;
}
applyDisplaySettings();
function displaySettingsView() {
  const body = modal('Configuración');
  const form = el('form', undefined, 'stack');
  function selectSetting(label, values, current) {
    const wrap = el('label', label);
    const select = el('select');
    for (const [value, text] of values) {
      const option = el('option', text); option.value = value; select.append(option);
    }
    select.value = current; wrap.append(select); form.append(wrap); return select;
  }
  const language = selectSetting('Idioma', [['es','Español'],['ht','Kreyòl ayisyen'],['fr','Français'],['en','English']], displaySettings.language);
  const theme = selectSetting('Apariencia', [['light','Clara'],['dark','Oscura'],['system','Según el dispositivo']], displaySettings.theme);
  const size = selectSetting('Tamaño del texto', [['normal','Normal'],['large','Grande']], displaySettings.textSize);
  const saveButton = el('button', 'Guardar preferencias', 'primary'); saveButton.type = 'submit';
  const status = el('p', '', 'muted');
  form.append(saveButton, status);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const languageChanged = language.value !== displaySettings.language;
    displaySettings = { theme: theme.value, textSize: size.value, language: language.value }; applyDisplaySettings();
    try {
      localStorage.setItem('nova-display-settings', JSON.stringify(displaySettings));
      status.textContent = t('Preferencias guardadas en este navegador.');
      if (languageChanged) location.reload();
    } catch { status.textContent = t('Preferencias aplicadas para esta visita.'); }
  });
  body.append(form);
}
let installPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault(); installPrompt = event;
});
window.addEventListener('appinstalled', () => {
  installPrompt = null; $('installButton').hidden = true;
});
$('installButton').addEventListener('click', async () => {
  if (installPrompt) {
    const prompt = installPrompt; installPrompt = null;
    await prompt.prompt(); return;
  }
  const body = modal('Instalar NOVA CARE');
  body.append(el('p', 'En iPhone o iPad, abre el sitio en Safari, toca Compartir y elige Añadir a pantalla de inicio.'));
  body.append(el('p', 'En Android o computadora, abre el menú del navegador y busca Instalar aplicación o Añadir a pantalla de inicio.'));
});
if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('installButton').hidden = true;
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
let sellerProducts = [];
let productStore;
let sellerProfile = null;
try {
  const savedProfile = JSON.parse(localStorage.getItem('nova-seller-profile') || 'null');
  if (savedProfile && typeof savedProfile.name === 'string' && typeof savedProfile.city === 'string') sellerProfile = savedProfile;
} catch {}
function profileView() {
  const body = modal(sellerProfile ? 'Perfil de vendedor' : 'Crear perfil de vendedor');
  body.append(el('p', 'Este perfil se guarda en este navegador. Aún no es una cuenta con inicio de sesión.', 'muted'));
  const form = el('form', undefined, 'stack');
  function profileField(label, value, max) {
    const wrap = el('label', label);
    const input = el('input'); input.required = true; input.maxLength = max; input.value = value || '';
    wrap.append(input); form.append(wrap); return input;
  }
  const name = profileField('Nombre del vendedor o negocio', sellerProfile?.name, 80);
  const city = profileField('Ciudad', sellerProfile?.city, 80);
  const saveButton = el('button', 'Guardar perfil', 'primary'); saveButton.type = 'submit';
  const status = el('p', '', 'muted');
  form.append(saveButton, status);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const profile = { name: name.value.trim(), city: city.value.trim() };
    if (!profile.name || !profile.city) { status.textContent = t('Completa el nombre y la ciudad.'); return; }
    try {
      localStorage.setItem('nova-seller-profile', JSON.stringify(profile));
      sellerProfile = profile;
      status.textContent = t('Perfil guardado en este navegador.');
      body.append(btn('Mis productos', sellerView, 'primary'));
    } catch { status.textContent = t('No se pudo guardar el perfil.'); }
  });
  body.append(form);
}
let selectedSeller = '';
function publicVendors() {
  const body = modal('Vendedores');
  body.append(el('p', 'Vendedores del catálogo público.', 'muted'));
  const sellers = new Map();
  for (const product of products) {
    if (!product.seller) continue;
    if (!sellers.has(product.seller)) sellers.set(product.seller, []);
    sellers.get(product.seller).push(product);
  }
  for (const [name, items] of sellers) {
    const row = el('div', undefined, 'historyRow');
    row.append(el('strong', name), el('p', [...new Set(items.map(p => p.city))].join(' · '), 'muted'),
      el('p', items.length + ' productos'),
      btn('Ver perfil público', () => {
        const hash = new URLSearchParams({ vendedor: name }).toString();
        if (location.hash.slice(1) === hash) showPublicSeller(); else location.hash = hash;
      }, 'primary'));
    body.append(row);
  }
}
function showPublicSeller() {
  const name = new URLSearchParams(location.hash.slice(1)).get('vendedor');
  if (!name) return;
  const items = products.filter(p => p.seller === name);
  if (!items.length) return;
  const body = modal('Perfil público · ' + name);
  body.append(el('p', [...new Set(items.map(p => p.city))].join(' · '), 'muted'));
  body.append(el('p', items.length + ' productos en el catálogo público.'));
  const share = el('a', 'Enlace de este perfil', 'payLink');
  share.href = location.href;
  body.append(share);
  for (const p of items) {
    const row = el('div', undefined, 'historyRow');
    const photo = el('img'); photo.src = imageSource(p); photo.alt = p.title; photo.style.width = '90px';
    row.append(photo, el('strong', p.title), el('p', money(p.price), 'price'),
      btn('Ver producto', () => details(p), 'mini'));
    body.append(row);
  }
  body.append(btn('Ver productos del vendedor', () => {
    selectedSeller = name; favoritesOnly = false; category = 'Todos'; $('search').value = '';
    saveFavorites(); chips(); render(); $('dialog').close();
  }, 'primary'));
}
function openProductStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nova-care-products', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('products', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function productTransaction(mode, action) {
  return new Promise((resolve, reject) => {
    if (!productStore) { reject(new Error('No se pudo abrir el almacenamiento.')); return; }
    const transaction = productStore.transaction('products', mode);
    const request = action(transaction.objectStore('products'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('Operación cancelada.'));
  });
}
try {
  productStore = await openProductStore();
  sellerProducts = await productTransaction('readonly', store => store.getAll());
} catch {}
function allProducts() { return [...sellerProducts, ...products]; }
function imageSource(product) { return product.photo || '.' + product.image; }
async function readPhoto(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Elige una foto JPG, PNG o WebP.');
  if (file.size > 20 * 1024 * 1024) throw new Error('La foto debe pesar menos de 20 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally { bitmap.close(); }
}
function exportProduct(product) {
  const blob = new Blob([JSON.stringify(product, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = product.id + '.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function sellerView() {
  const body = modal('Mis productos');
  body.append(el('p', 'Agrega fotos desde tu galería. Los productos se guardan en este dispositivo y aparecen en su catálogo. Para compartirlos con todos, exporta el producto y envíalo al administrador.', 'muted'));
  body.append(btn('＋ Agregar producto', () => productEditor(), 'primary'));
  if (!sellerProducts.length) body.append(el('p', 'Todavía no has agregado productos.', 'empty'));
  for (const p of sellerProducts) {
    const row = el('div', undefined, 'historyRow');
    const photo = el('img'); photo.src = p.photo; photo.alt = p.title; photo.style.width = '90px';
    row.append(photo, el('strong', p.title), el('p', money(p.price), 'price'),
      btn('Editar', () => productEditor(p), 'mini'),
      btn('Exportar para publicar', () => exportProduct(p), 'mini'),
      btn('Eliminar', async () => {
        if (!confirm('¿Eliminar este producto de este dispositivo?')) return;
        try {
          await productTransaction('readwrite', store => store.delete(p.id));
          sellerProducts = sellerProducts.filter(item => item.id !== p.id);
          delete cart[p.id]; favorites.delete(p.id); save(); saveFavorites(); render(); sellerView();
        } catch { row.append(el('p', 'No se pudo eliminar.')); }
      }, 'mini'));
    body.append(row);
  }
}
function productEditor(existing, publicRequest = false) {
  const body = modal(publicRequest ? 'Publicar producto' : existing ? 'Editar producto' : 'Agregar producto');
  if (publicRequest) body.append(el('p', 'No necesitas crear una cuenta. Envía tu anuncio al administrador para que lo publique en el catálogo.', 'muted'));
  const form = el('form', undefined, 'stack');
  function field(label, input) {
    const wrap = el('label', label); wrap.append(input); form.append(wrap); return input;
  }
  function input(label, value, max, type = 'text') {
    const node = el('input'); node.type = type; node.value = value ?? ''; node.required = true; node.maxLength = max;
    return field(label, node);
  }
  const photo = el('input'); photo.type = 'file'; photo.accept = 'image/jpeg,image/png,image/webp'; photo.required = !existing;
  field('Elegir foto de la galería', photo);
  const preview = el('img'); preview.alt = 'Vista previa'; preview.style.width = '100%';
  preview.hidden = !existing; if (existing) preview.src = existing.photo;
  form.append(preview);
  let photoData = existing?.photo || '';
  let photoReady = Promise.resolve();
  let photoVersion = 0;
  const status = el('p', '', 'muted');
  photo.addEventListener('change', () => {
    const version = ++photoVersion;
    photoData = ''; preview.hidden = true; status.textContent = '';
    photoReady = readPhoto(photo.files[0]).then(data => {
      if (version !== photoVersion) return;
      photoData = data; preview.src = data; preview.hidden = false;
    }).catch(error => { if (version === photoVersion) status.textContent = t(error.message); });
  });
  const title = input('Nombre del producto', existing?.title, 100);
  const price = input('Precio en DOP', existing?.price, 12, 'number'); price.min = '0.01'; price.step = '0.01';
  const stock = input('Cantidad disponible', existing?.stock ?? 1, 6, 'number'); stock.min = '1'; stock.max = '99999'; stock.step = '1';
  const categoryInput = el('select');
  for (const c of categories) { const option = el('option', c); option.value = c; categoryInput.append(option); }
  if (existing) categoryInput.value = existing.category;
  field('Categoría', categoryInput);
  const city = input('Ciudad', existing?.city || sellerProfile?.city, 80);
  let sellerName, sellerPhone;
  if (publicRequest) {
    sellerName = input('Nombre del vendedor o negocio', sellerProfile?.name, 80);
    sellerPhone = input('WhatsApp del vendedor, con código de país', '', 25, 'tel');
    sellerPhone.placeholder = '+1 809 000 0000';
  }
  const description = el('textarea'); description.required = true; description.maxLength = 1000; description.value = existing?.description || '';
  field('Descripción', description);
  const submit = el('button', publicRequest ? 'Preparar anuncio' : 'Guardar producto', 'primary'); submit.type = 'submit';
  form.append(submit, btn('Volver', sellerView, 'mini'), status);
  form.addEventListener('submit', async event => {
    event.preventDefault(); submit.disabled = true;
    try {
      await photoReady;
      if (!photoData) throw new Error('Selecciona una foto válida.');
      if (!title.value.trim() || !city.value.trim() || !description.value.trim()) throw new Error('Completa los datos del producto.');
      if (publicRequest) {
        const phone = sellerPhone.value.replace(/[^0-9]/g, '');
        if (!sellerName.value.trim() || !/^[1-9][0-9]{7,14}$/.test(phone)) throw new Error('Revisa el nombre y el WhatsApp con código de país.');
        const listing = { title: title.value.trim(), price: Number(price.value), stock: Number(stock.value),
          category: categoryInput.value, city: city.value.trim(), description: description.value.trim(),
          seller: sellerName.value.trim(), sellerWhatsapp: phone, photo: photoData };
        listingShare(listing); return;
      }
      const p = { id: existing?.id || 'local-' + crypto.randomUUID(), title: title.value.trim(), price: Number(price.value),
        stock: Number(stock.value), category: categoryInput.value, city: city.value.trim(), description: description.value.trim(),
        seller: sellerProfile?.name || 'NOVA CARE RD V2', photo: photoData };
      await productTransaction('readwrite', store => store.put(p));
      sellerProducts = [p, ...sellerProducts.filter(item => item.id !== p.id)];
      category = 'Todos'; favoritesOnly = false; $('search').value = ''; saveFavorites(); chips(); render(); sellerView();
    } catch (error) { status.textContent = t(error.message || 'No se pudo guardar el producto.'); }
    finally { submit.disabled = false; }
  });
  body.append(form);
}
function listingShare(listing) {
  const body = modal('Enviar anuncio para publicar');
  const text = 'Solicitud de publicación · NOVA CARE RD V2\nProducto: ' + listing.title +
    '\nPrecio: ' + money(listing.price) + '\nCantidad: ' + listing.stock + '\nCategoría: ' + listing.category +
    '\nCiudad: ' + listing.city + '\nVendedor: ' + listing.seller + '\nWhatsApp público: +' + listing.sellerWhatsapp +
    '\nDescripción: ' + listing.description;
  const photo = el('img'); photo.src = listing.photo; photo.alt = listing.title; photo.style.width = '100%';
  body.append(photo, el('p', 'El administrador recibirá estos datos. El número indicado se mostrará como contacto del anuncio cuando se publique.', 'muted'));
  const summary = el('textarea'); summary.readOnly = true; summary.value = text; summary.style.width = '100%'; summary.style.minHeight = '180px';
  body.append(summary);
  const file = new File([Uint8Array.from(atob(listing.photo.split(',')[1]), c => c.charCodeAt(0))], 'producto.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] })) {
    body.append(btn('Compartir anuncio y foto', async () => {
      try { await navigator.share({ title: 'NOVA CARE RD V2', text, files: [file] }); } catch {}
    }, 'primary'));
  }
  const download = el('a', 'Descargar foto', 'payLink');
  download.href = listing.photo; download.download = 'producto.jpg'; body.append(download);
  if (/^[1-9][0-9]{7,14}$/.test(business.whatsapp)) {
    const link = el('a', 'Enviar al administrador por WhatsApp', 'payLink');
    link.href = 'https://wa.me/' + business.whatsapp + '?text=' + encodeURIComponent(text);
    body.append(link, el('p', 'Adjunta la foto al mensaje de WhatsApp si no la compartiste.', 'muted'));
  }
  body.append(btn('Volver', () => productEditor(undefined, true), 'mini'));
}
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
  if (Array.isArray(saved)) favorites = new Set(saved.filter(id => allProducts().some(p => p.id === id)));
} catch {}
function saveFavorites() {
  localStorage.setItem('nova-favorites', JSON.stringify([...favorites]));
  $('favoriteCount').textContent = favorites.size;
  $('favoritesButton').setAttribute('aria-pressed', String(favoritesOnly));
}
try { cart = JSON.parse(localStorage.getItem('nova-preview-cart') || '{}'); } catch {}
if (!cart || typeof cart !== 'object' || Array.isArray(cart)) cart = {};
for (const [id, qty] of Object.entries(cart)) {
  const product = allProducts().find(p => p.id === id);
  if (!product || !Number.isInteger(qty) || qty < 1 || limit(product) < 1) delete cart[id];
  else cart[id] = Math.min(qty, limit(product));
}
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = t(text);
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
  $('dialogTitle').textContent = t(title);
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
  const list = allProducts().filter(p => (!selectedSeller || p.seller === selectedSeller) && (!favoritesOnly || favorites.has(p.id)) && (category === 'Todos' || p.category === category) && normalize([p.title,p.city,p.seller,p.description,p.category].join(' ')).includes(query));
  if ($('sort').value === 'low') list.sort((a,b) => a.price-b.price);
  if ($('sort').value === 'high') list.sort((a,b) => b.price-a.price);
  $('results').textContent = list.length + ' ' + t('Productos').toLowerCase();
  const sellerFilter = $('sellerFilter');
  sellerFilter.hidden = !selectedSeller;
  sellerFilter.replaceChildren();
  if (selectedSeller) sellerFilter.append(el('span', 'Vendedor · ' + selectedSeller), btn('Ver todos', () => { selectedSeller = ''; render(); }, 'mini'));
  const cards = list.map(p => {
    const card = el('article', undefined, 'card');
    const image = el('img'); image.src = imageSource(p); image.alt = p.title;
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
  const image = el('img'); image.src = imageSource(p); image.alt = p.title; image.style.width = '100%';
  const add = btn('Agregar al carrito', () => {
    cart[p.id] = Math.min((cart[p.id] || 0)+1, limit(p));
    save(); cartView();
  }, 'primary');
  if (limit(p) < 1) add.disabled = true;
  box.append(image,el('div',money(p.price),'price'),el('p',p.description),add);
  const phone = p.sellerWhatsapp || business.whatsapp;
  if (/^[1-9][0-9]{7,14}$/.test(phone)) {
    const contact = el('a', p.sellerWhatsapp ? 'Contactar al vendedor por WhatsApp' : 'Consultar a NOVA CARE por WhatsApp', 'payLink');
    contact.href = 'https://wa.me/' + phone + '?text=' + encodeURIComponent('Hola, quiero consultar sobre ' + p.title + '.');
    box.append(contact);
  }
  if (p.stock == null) box.append(el('p','Disponibilidad por confirmar. Ilustración de referencia.','muted'));
  for (const [label, url] of [['Pagar con PayPal', p.paypalLink || p.paymentLink], ['Pagar con tarjeta', p.cardLink]]) {
    if (!url || (p.stock != null && p.stock < 1)) continue;
    const link = el('a', t(label) + (p.paypalPrice && label === 'Pagar con PayPal' ? ' · US$' + p.paypalPrice.toFixed(2) : ''), 'payLink'); link.href = url;
    box.append(link);
  }
  body.append(box);
}
function cartView() {
  const body = modal('Tu carrito');
  const entries = Object.entries(cart).map(([id,quantity]) => ({p:allProducts().find(p => p.id === id),quantity})).filter(x => x.p && x.quantity > 0);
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
      destinationNote.textContent = abroad ? t('El vendedor debe confirmar disponibilidad, envío y total antes del pago.') : '';
    });
    addField('Nombre para la entrega', 'customer', true, false, 80);
    const address = addField('Dirección y ciudad', 'address', true, true, 250);
    destination.addEventListener('change', () => {
      address.required = destination.value === 'RD';
      address.parentElement.firstChild.textContent = t(destination.value === 'RD' ? 'Dirección y ciudad' : 'Ciudad o zona (opcional)');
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
$('sellerButton').addEventListener('click', sellerView);
$('publishButton').addEventListener('click', () => productEditor(undefined, true));
$('advertiseButton').addEventListener('click', () => {
  const body = modal('Publicidad y servicios de internet');
  body.append(el('p', 'Elige el servicio que necesitas y prepara tu solicitud para WhatsApp.', 'muted'));
  const form = el('form', undefined, 'stack');
  function adField(label, multiline, max) {
    const wrap = el('label', label);
    const field = el(multiline ? 'textarea' : 'input');
    field.required = true; field.maxLength = max;
    wrap.append(field); form.append(wrap); return field;
  }
  const name = adField('Nombre del negocio', false, 80);
  const serviceLabel = el('label', 'Tipo de servicio');
  const service = el('select');
  for (const item of ['Publicidad digital', 'Redes sociales', 'Diseño de sitios web', 'Tienda en línea',
    'Aplicaciones móviles', 'Posicionamiento en Google', 'Correo y marketing', 'Dominio y alojamiento web',
    'Diseño de contenido y video', 'Conectividad a internet', 'Otro servicio de internet']) {
    const option = el('option', item); option.value = item; service.append(option);
  }
  serviceLabel.append(service); form.append(serviceLabel);
  const description = adField('Describe lo que necesitas', true, 1000);
  const platforms = el('fieldset', undefined, 'adPlatforms');
  platforms.append(el('legend', 'Plataformas (opcional)'));
  const choices = [];
  for (const platform of ['Facebook', 'TikTok', 'YouTube', 'Instagram', 'Google', 'WhatsApp', 'LinkedIn', 'Pinterest', 'Google Play Store']) {
    const label = el('label');
    const checkbox = el('input'); checkbox.type = 'checkbox'; checkbox.value = platform;
    label.append(checkbox, document.createTextNode(platform)); platforms.append(label); choices.push(checkbox);
  }
  form.append(platforms);
  const platformNote = el('p', 'Google Play Store requiere una aplicación publicada para promocionar su ficha.', 'muted');
  form.append(platformNote);
  const submit = el('button', 'Preparar solicitud', 'primary'); submit.type = 'submit';
  const result = el('div'); form.append(submit, result);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!name.value.trim() || !description.value.trim()) return;
    const selected = choices.filter(choice => choice.checked).map(choice => choice.value);
    const message = 'Hola, quiero solicitar un servicio de internet en NOVA CARE RD V2.\nNegocio: ' +
      name.value.trim() + '\nServicio: ' + service.value + '\nDescripción: ' + description.value.trim() +
      (selected.length ? '\nPlataformas: ' + selected.join(', ') : '');
    if (!/^[1-9][0-9]{7,14}$/.test(business.whatsapp)) {
      result.replaceChildren(el('p', 'El contacto de WhatsApp no está disponible.')); return;
    }
    const link = el('a', 'Enviar por WhatsApp', 'payLink');
    link.href = 'https://wa.me/' + business.whatsapp + '?text=' + encodeURIComponent(message);
    result.replaceChildren(link);
  });
  form.addEventListener('input', () => result.replaceChildren());
  body.append(form);
});
$('profileButton').addEventListener('click', profileView);
$('vendorsButton').addEventListener('click', publicVendors);
$('settingsButton').addEventListener('click', displaySettingsView);
$('favoritesButton').addEventListener('click', () => {
  selectedSeller = '';
  favoritesOnly = !favoritesOnly;
  if (favoritesOnly) { category = 'Todos'; $('search').value = ''; chips(); }
  saveFavorites(); render();
  $('results').textContent += favoritesOnly ? ' · ' + t('Favoritos') : '';
});
$('search').addEventListener('input', render);
$('sort').addEventListener('change', render);
save(); saveFavorites(); chips(); render();
window.addEventListener('hashchange', showPublicSeller);
showPublicSeller();
