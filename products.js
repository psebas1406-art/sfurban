/* =========================================================
   Catálogo. Hoy es un archivo; mañana vendrá de la base de datos
   (tabla `products` + `product_variants` + `product_images`, ver db/schema.sql).
   Mantén esta misma forma de objeto para que el cambio sea transparente.
   status: 'active' | 'coming_soon' | 'draft'
   ========================================================= */
SF.catalog = [
  {
    id: 'p-0001',
    slug: 'conjunto-track-burdeos',
    name: 'Conjunto Track Burdeos',
    drop: 'Drop 01',
    category: 'conjuntos',
    gender: 'unisex',
    price: 189900,            // TODO: precio real
    compareAt: null,
    colors: [{ name: 'Burdeos / Negro', hex: '#7A1E2C' }],
    sizes: ['S', 'M', 'L', 'XL'],
    stock: { S: 5, M: 8, L: 8, XL: 4 }, // TODO: inventario real
    images: ['drop01-conjunto-burdeos.png'],
    badges: ['Nuevo', 'Edición limitada'],
    status: 'active',
    description: 'Chaqueta con capucha y pantalón jogger en tela tipo nylon, paneles curvos burdeos y negro con vivos blancos. Silueta oversized de inspiración 2000s.',
    // Puntos de la vista "Qué hay dentro" (x/y en % sobre la imagen)
    features: [
      { title: 'Capucha ajustable', text: 'Cordón con topes, cubre sin aplastar la gorra.', x: 50, y: 6 },
      { title: 'Cremallera completa', text: 'Cierre frontal de alta resistencia.', x: 47, y: 24 },
      { title: 'Vivos contrastantes', text: 'Ribete blanco que dibuja la silueta curva.', x: 70, y: 17 },
      { title: 'Puños elásticos', text: 'Ajuste en muñeca para el look bombacho.', x: 86, y: 44 },
      { title: 'Cintura con cordón', text: 'Pretina elástica, comodidad todo el día.', x: 50, y: 43 },
      { title: 'Bota con jareta', text: 'Ajusta el largo: recto o recogido.', x: 26, y: 88 },
    ],
    createdAt: '2026-11-24',
  },
  // Espacios reservados para las próximas prendas
  { id: 'p-0002', slug: 'proximamente-1', name: 'Próximamente', drop: 'Drop 01', category: 'chaquetas', gender: 'unisex', price: null, images: [], status: 'coming_soon', badges: [] },
  { id: 'p-0003', slug: 'proximamente-2', name: 'Próximamente', drop: 'Drop 01', category: 'camisetas', gender: 'unisex', price: null, images: [], status: 'coming_soon', badges: [] },
  { id: 'p-0004', slug: 'proximamente-3', name: 'Próximamente', drop: 'Drop 02', category: 'pantalones', gender: 'unisex', price: null, images: [], status: 'coming_soon', badges: [] },
  { id: 'p-0005', slug: 'proximamente-4', name: 'Próximamente', drop: 'Drop 02', category: 'buzos', gender: 'mujer', price: null, images: [], status: 'coming_soon', badges: [] },
  { id: 'p-0006', slug: 'proximamente-5', name: 'Próximamente', drop: 'Drop 02', category: 'accesorios', gender: 'unisex', price: null, images: [], status: 'coming_soon', badges: [] },
  { id: 'p-0007', slug: 'proximamente-6', name: 'Próximamente', drop: 'Drop 02', category: 'camisetas', gender: 'hombre', price: null, images: [], status: 'coming_soon', badges: [] },
  { id: 'p-0008', slug: 'proximamente-7', name: 'Próximamente', drop: 'Drop 02', category: 'accesorios', gender: 'unisex', price: null, images: [], status: 'coming_soon', badges: [] },
];

SF.categories = [
  { id: 'conjuntos', label: 'Conjuntos' },
  { id: 'chaquetas', label: 'Chaquetas' },
  { id: 'buzos', label: 'Buzos' },
  { id: 'camisetas', label: 'Camisetas' },
  { id: 'pantalones', label: 'Pantalones' },
  { id: 'accesorios', label: 'Accesorios' },
  { id: 'vestidos', label: 'Vestidos' },
];

SF.getProduct = (idOrSlug) => SF.catalog.find(p => p.id === idOrSlug || p.slug === idOrSlug);

/* Colores de una prenda, listos para mostrar: sin vacíos ni repetidos, con mayúscula inicial
   y en orden de tono (neutros de oscuro a claro, luego los colores como un arcoíris). */
SF.colores = (p) => {
  const vistos = new Set();
  const lista = (p?.colors || []).filter(c => c && c.name && /^#[0-9a-f]{6}$/i.test(c.hex || '')).filter(c => {
    const k = c.name.trim().toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true;
  }).map(c => {
    const n = parseInt(c.hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0; if (d) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const nombre = c.name.trim();
    return { name: nombre.charAt(0).toUpperCase() + nombre.slice(1), hex: c.hex, claro: (.2126 * r + .7152 * g + .0722 * b) > .78, neutro: s < .18 || l < .1 || l > .94, h, l };
  });
  const tono = (c) => (c.h + .5) % 6; // los vinos y rosas muy rojos quedan junto a los rojos
  return lista.sort((a, b) => (b.neutro - a.neutro) || (a.neutro ? a.l - b.l : tono(a) - tono(b) || a.l - b.l));
};
