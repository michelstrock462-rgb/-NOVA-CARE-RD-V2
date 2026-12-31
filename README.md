# NOVA CARE RD V2

Mercado local para República Dominicana. Esta primera versión permite explorar productos, buscar por ciudad o vendedor, filtrar por categoría, preparar un carrito y registrar pedidos en pesos dominicanos.

## Iniciar

Instala Node.js 20 o posterior. Desde la carpeta del proyecto ejecuta

    npm start

Abre http://127.0.0.1:3000 en el navegador. No hay dependencias externas que instalar.

## Funciones

- Catálogo adaptable a móvil con seis productos de ejemplo e ilustraciones originales.
- Búsqueda, categorías, orden por precio y detalles de cada producto.
- Carrito guardado en el navegador y registro de pedidos con cálculo de totales y actualización de existencias.
- Panel de gestión local para crear, editar y eliminar productos, añadir fotos PNG, JPEG o WebP de hasta 2 MB y cambiar el estado de pedidos.
- El comprador puede elegir pagar en la entrega. Para una sola unidad de un producto, también puede elegir PayPal o tarjeta si el vendedor configuró el enlace correspondiente al precio del producto.
- El panel permite registrar manualmente un pago verificado. El comprador continúa al sitio del proveedor para pagar. La aplicación no recibe datos de tarjetas ni confirma pagos automáticamente. El inventario se descuenta al crear el pedido, incluso si el pago queda pendiente.
- Datos guardados en `data/market.json`, que se crea al iniciar. La variable `DATA_DIR` permite elegir otra carpeta y `PORT` permite cambiar el puerto.

## Pruebas

    npm test

## Alcance

El servidor local registra nombre, teléfono, dirección y notas de entrega. El panel muestra estos datos, permite cambiar el estado de entrega y avisa de pedidos nuevos mientras está abierto el navegador. La base Supabase existente admite el valor `paypal` en su tipo de método de pago. La aplicación pública todavía no escribe pedidos en esa base.

Esta versión es una demostración local. El panel de gestión y los pedidos son accesibles desde la misma aplicación local. No incluye cuentas individuales, cobros integrados, envío ni notificaciones. No debe publicarse tal cual como servicio abierto. Para operar un mercado público hacen falta cuentas y roles reales, una base de datos compartida, un proveedor de pagos si se desea cobrar en línea, gestión de imágenes y una configuración de alojamiento adecuada.

## Estructura

- `server.js` sirve la aplicación y gestiona productos y pedidos.
- `catalog.js` contiene los datos iniciales, categorías y cálculos.
- `public/` contiene la interfaz y las ilustraciones.
- `test/` contiene las pruebas automatizadas.

## Vista pública

Los campos vacíos `paypalLink` y `cardLink` están en cada producto de `site/products.js`. El número comercial de WhatsApp se deja vacío en `site/settings.js`.

La carpeta `site/` contiene un catálogo estático de demostración para alojamiento web. Incluye búsqueda, filtros y carrito guardado en el navegador. No recibe pedidos ni procesa pagos y no comparte los datos de la aplicación local. Los productos de muestra se editan en `site/products.js`.

Para mostrar enlaces de pago alojados por el vendedor, añade `paypalLink` o `cardLink` al producto de `site/products.js`. Usa enlaces HTTPS públicos del proveedor correspondientes al producto y su precio. El carrito permite guardar un resumen para pago en la entrega. El vendedor debe recibirlo y confirmar el pedido por separado.
