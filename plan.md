# Velska — plan de implementación

## Producto
Velska es una tienda online de relojes y accesorios pensada para vender desde el móvil. El catálogo inicial reutiliza las mismas fotos, nombres y precios normales de la tienda de referencia. El precio de entrada visible es $15.000.

## Implementación
- React + Vite para la experiencia de tienda.
- Express para catálogo, autenticación del panel y operaciones de productos.
- MySQL gestionado con Drizzle para conservar productos, precios, imágenes y disponibilidad.
- Almacenamiento gestionado para imágenes cargadas desde el panel.
- Cookie HttpOnly para la sesión del creador, firmada en servidor.
- Catálogo público con búsqueda, ficha rápida, carrito local y orden por precio ascendente o descendente.
- Panel privado para crear, editar, ocultar y eliminar productos sin tocar código.

## Dirección visual

### Movimiento de diseño
Editorial watch boutique: una mezcla de sastrería contemporánea, escaparate de joyería y ecommerce directo.

### Principios
1. La fotografía manda: mucho aire, fondos cálidos y productos grandes.
2. El dorado se usa como detalle de firma, nunca como decoración excesiva.
3. La confianza aparece junto a la acción de compra, no escondida en el pie de página.
4. El lenguaje es breve, humano y seguro.

### Color
Negro tinta para la identidad y el contraste. Marfil cálido para que la tienda se sienta cuidada y cercana. Un dorado viejo, `#B38A52`, marca botones, precios destacados y pequeños detalles de navegación.

### Layout
La portada abre con un hero editorial asimétrico y una composición de relojes. La colección se presenta en un ritmo de tarjetas de distinta presencia, con una barra de controles fija visualmente y una sección de confianza que corta el catálogo sin parecer un banner genérico.

### Elementos de firma
- Wordmark VELSKA con una línea dorada fina.
- Etiquetas pequeñas en mayúsculas con tracking amplio.
- Tarjetas de producto marfil con imagen en fondo hueso y botón de acción negro.

### Interacción y animación
Las imágenes entran con un desplazamiento corto y suave. Las tarjetas elevan apenas su sombra al pasar el cursor. El carrito y el panel de administración aparecen desde el lateral con transiciones rápidas. No hay animaciones decorativas que distraigan de precio, foto o acción.

### Tipografía
`Georgia` o una serif del sistema para titulares y el wordmark. `Inter`, `Arial` o sans-serif del sistema para navegación, precios y formularios. Los titulares usan frases cortas; los controles se mantienen compactos y legibles en móvil.

### Esencia de marca
Relojes elegidos para vestir mejor todos los días, sin pagar de más.

Personalidad: fina, directa, confiable.

### Voz
Los títulos suenan seguros y tranquilos. Las llamadas son claras: “Ver la colección”, “Sumarlo al carrito”, “Consultar disponibilidad”.

### Logo
El logotipo usa VELSKA en serif de alto contraste, acompañado por una barra horizontal que funciona como aguja y subraya la idea de tiempo.

### Color propio
Dorado viejo `#B38A52`.

## Estructura
- `client/src/pages/Home.tsx`: tienda, filtros, fichas, carrito y panel de administración.
- `client/src/index.css`: sistema visual, responsive y componentes de la boutique.
- `server/catalog.ts`: API pública, sesión admin, CRUD y subida de imágenes.
- `drizzle/schema.ts`: tabla de productos junto a usuarios.
- `server/db.ts`: conexión gestionada reutilizable.
- `public/manus-routes.json`: rutas públicas del sitio.
