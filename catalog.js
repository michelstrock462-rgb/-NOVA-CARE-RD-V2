export const categories = ['Electrónica', 'Hogar', 'Moda', 'Vehículos', 'Deportes', 'Otros'];

export const initialProducts = [
  { id: 'p1', title: 'Audífonos inalámbricos', category: 'Electrónica', price: 2450, city: 'Santo Domingo', stock: 12, image: '/images/headphones.svg', description: 'Audífonos Bluetooth con estuche de carga.', seller: 'Audio RD' },
  { id: 'p2', title: 'Lámpara de mesa', category: 'Hogar', price: 1850, city: 'Santiago', stock: 8, image: '/images/lamp.svg', description: 'Lámpara de luz cálida para sala o dormitorio.', seller: 'Casa Norte' },
  { id: 'p3', title: 'Tenis deportivos', category: 'Deportes', price: 3200, city: 'La Vega', stock: 6, image: '/images/shoes.svg', description: 'Tenis ligeros para caminar y entrenar.', seller: 'Movimiento RD' },
  { id: 'p4', title: 'Reloj clásico', category: 'Moda', price: 2750, city: 'Punta Cana', stock: 5, image: '/images/watch.svg', description: 'Reloj de pulsera con correa ajustable.', seller: 'Estilo Isla' },
  { id: 'p5', title: 'Bocina portátil', category: 'Electrónica', price: 2100, city: 'San Cristóbal', stock: 10, image: '/images/speaker.svg', description: 'Bocina Bluetooth compacta para llevar.', seller: 'Audio RD' },
  { id: 'p6', title: 'Silla de escritorio', category: 'Hogar', price: 6900, city: 'Santo Domingo', stock: 4, image: '/images/chair.svg', description: 'Silla cómoda con altura ajustable.', seller: 'Casa Norte' }
];

export function validateProduct(input) {
  const title = String(input.title || '').trim();
  const category = String(input.category || '');
  const city = String(input.city || '').trim();
  const seller = String(input.seller || '').trim();
  const description = String(input.description || '').trim();
  const price = Number(input.price);
  const stock = Number(input.stock);
  if (!title || title.length > 100 || !city || city.length > 80 || !seller || seller.length > 80 || description.length > 1000 || !categories.includes(category) || !Number.isFinite(price) || price <= 0 || price > 100000000 || !Number.isInteger(stock) || stock < 0 || stock > 100000) {
    throw new Error('Revisa los datos del producto.');
  }
  const images = ['/images/headphones.svg', '/images/lamp.svg', '/images/shoes.svg', '/images/watch.svg', '/images/speaker.svg', '/images/chair.svg'];
  const photo = typeof input.image === 'string' && input.image.length <= 2800000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(input.image);
  const image = images.includes(input.image) || photo ? input.image : images[0];
  function paymentUrl(value) {
    const link = String(value || '').trim();
    if (!link) return '';
    let url;
    try { url = new URL(link); } catch { throw new Error('El enlace de pago no es válido.'); }
    if (url.protocol !== 'https:' || link.length > 2000) throw new Error('Usa un enlace de pago HTTPS válido.');
    return link;
  }
  return { title, category, city, seller, description, price, stock, image,
    paymentLink: paymentUrl(input.paymentLink),
    paypalLink: paymentUrl(input.paypalLink),
    cardLink: paymentUrl(input.cardLink) };
}

export function quoteCart(items, products) {
  if (!Array.isArray(items) || !items.length) throw new Error('El carrito está vacío.');
  const quantities = new Map();
  for (const item of items) {
    if (!item || !Number.isInteger(item.quantity) || item.quantity < 1) throw new Error('Cantidad inválida.');
    quantities.set(item.id, (quantities.get(item.id) || 0) + item.quantity);
  }
  const lines = [];
  for (const [id, quantity] of quantities) {
    const product = products.find(p => p.id === id);
    if (!product || quantity > product.stock) throw new Error('Un producto ya no tiene suficiente disponibilidad.');
    lines.push({ id, title: product.title, price: product.price, quantity });
  }
  return { lines, total: Math.round(lines.reduce((sum, l) => sum + l.price * l.quantity, 0) * 100) / 100 };
}
