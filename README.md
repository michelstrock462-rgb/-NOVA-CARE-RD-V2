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
- Cada producto puede incluir un enlace de pago proporcionado por el vendedor. El comprador lo abre en el sitio del proveedor. Estos pagos externos no actualizan automáticamente los pedidos ni el inventario.
- Datos guardados en `data/market.json`, que se crea al iniciar. La variable `DATA_DIR` permite elegir otra carpeta y `PORT` permite cambiar el puerto.

## Pruebas

    npm test

## Alcance

Esta versión es una demostración local. El panel de gestión y los pedidos son accesibles desde la misma aplicación local. No incluye cuentas individuales, cobros integrados, envío ni notificaciones. No debe publicarse tal cual como servicio abierto. Para operar un mercado público hacen falta cuentas y roles reales, una base de datos compartida, un proveedor de pagos si se desea cobrar en línea, gestión de imágenes y una configuración de alojamiento adecuada.

## Estructura

- `server.js` sirve la aplicación y gestiona productos y pedidos.
- `catalog.js` contiene los datos iniciales, categorías y cálculos.
- `public/` contiene la interfaz y las ilustraciones.
- `test/` contiene las pruebas automatizadas.
