/* =========================================================
   SF URBAN — Configuración central
   Todo lo "de marca" vive aquí: nombre, moneda, paleta,
   tipografías, contacto. Cambiar aquí = cambia en todo el sitio.
   ========================================================= */
window.SF = window.SF || {};

// Anti "clickjacking": la tienda no se deja meter dentro de otra página (iframe) para engañar clics.
// GitHub Pages no permite la cabecera X-Frame-Options, así que se hace aquí.
if (window.top !== window.self && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  try { window.top.location.replace(location.href); } catch { document.documentElement.style.display = 'none'; }
}

SF.config = {
  // Verificación anti-bots (hCaptcha) que pide Supabase al entrar, registrarse o recuperar la clave.
  // "siteKey" es PÚBLICA (dashboard.hcaptcha.com → Sites). La "secret" va SOLO en Supabase.
  captcha: { siteKey: '8a4cc764-092e-411e-a1b2-ab968f0688f8' },
  brand: {
    name: 'SF Urban',
    handle: 'sfurban',
    tagline: 'Women & Men · Activewear',
    motto: 'Versatilidad y compromiso, dos palabras una sola misión',
    lema: 'Clásico de corazón, urbano por naturaleza.',     // campañas y web (manual de marca)
    lemaCorto: 'Hecho para moverse con estilo.',             // etiquetas y redes
    email: 'sfurban.1814@gmail.com',     // correo de contacto (aparece en la web y en la política de privacidad)
    whatsapp: '573001494355',                    // número para "Hablar por WhatsApp" (con indicativo, sin +), ej. 573001234567. Vacío = se oculta el botón
    // Redes: vacío = sale "Próximamente" en el menú de bienvenida
    instagram: 'https://www.instagram.com/sfurban_store',
    tiktok: '',           // ej. 'https://www.tiktok.com/@sfurban'
    whatsappChannel: '',  // ej. 'https://whatsapp.com/channel/XXXX'
  },

  // Asistente de IA (servidor en Render). El chat de la web le habla a {agentUrl}/chat
  agentUrl: 'https://sfurban-agente.onrender.com',
  // Botón oficial "Continuar con Google": así Google muestra la tienda (y no la dirección de Supabase).
  // Es un dato PÚBLICO (no es secreto). En Google Cloud → Credenciales, este cliente debe tener
  // https://sfurban.vercel.app en "Orígenes de JavaScript autorizados". Vacío = vuelve al método anterior.
  googleClientId: '103098879227-5l3olv86ar8s5pp21eqmr76q6hp6n4sl.apps.googleusercontent.com',
  // Transportadoras para la guía de envío (página donde el cliente pega su número de guía)
  transportadoras: [
    { id: 'servientrega', name: 'Servientrega', url: 'https://www.servientrega.com/wps/portal/rastreo-envio' },
    { id: 'interrapidisimo', name: 'Interrapidísimo', url: 'https://www.interrapidisimo.com/sigue-tu-envio/' },
    { id: 'coordinadora', name: 'Coordinadora', url: 'https://coordinadora.com/rastreo/rastreo-de-guia/' },
    { id: 'envia', name: 'Envía', url: 'https://envia.co/' },
    { id: 'tcc', name: 'TCC', url: 'https://tcc.com.co/' },
    { id: 'deprisa', name: 'Deprisa', url: 'https://www.deprisa.com/' },
    { id: '472', name: '4-72', url: 'https://www.4-72.com.co/' },
    { id: 'otra', name: 'Otra / mensajero propio', url: '' },
  ],

  // Pagos en línea (Wompi).
  //   false     = la opción sale como "Próximamente" para todos.
  //   'pruebas' = solo la ven quienes abran la tienda con ?pagopruebas=1 (para probar con llaves de PRUEBA).
  //               Se quita con ?pagopruebas=0. Los clientes siguen viendo "Próximamente".
  //   true      = activo para todos (solo con llaves de PRODUCCIÓN en Render).
  pagosEnLinea: true,

  // Línea única de WhatsApp de SF Urban: recibe el aviso de cada compra nueva (con indicativo, sin +)
  adminWhatsapp: ['573001494355'], // +57 300 149 4355

  // Base de datos (Supabase). La tienda lee de aquí el inventario que cambian en admin.html.
  // La "anon key" es PÚBLICA a propósito: solo permite lo que las reglas (RLS) dejan
  // (ver prendas publicadas y crear pedidos). NUNCA poner aquí la "service_role key".
  // Vacío = la tienda usa el catálogo de products.js.
  supabase: {
    url: 'https://nhzgplcxkigdcgcjfkti.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5oemdwbGN4a2lnZGNnY2pma3RpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MjkzOTEsImV4cCI6MjExMTQwNTM5MX0.slApE5IpOgxrWwlTK9Fuy_5mMNPadL6K3xxioyp-aZ0',
  },

  /* ---------- Legal (Colombia) ----------
     Identificación del vendedor: la exige el Estatuto del Consumidor (Ley 1480/2011, art. 50)
     en toda venta por internet. Llenar con los datos REALES del responsable (persona natural
     o empresa). Mientras diga "[pendiente]", la página lo mostrará así para que no se olvide. */
  legal: {
    responsable: 'Neider Sebastián Peña González y María Fernanda Lizarazo Parada',
    documento: 'C.C. 1099342499',
    direccion: 'Piedecuesta',
    ciudad: 'Santander, Colombia',
    telefono: '+57 300 149 4355',
    // Cada documento tiene versión: si cambia el texto, se sube la versión y se pide aceptarlo de nuevo.
    versions: {
      terminos: 'T&C v1.6 · 2026-12-11',
      privacidad: 'Privacidad v2.6 · 2026-12-10',
      cookies: 'Cookies v1.0 · 2026-11-27',
      reembolsos: 'Garantía v2.0 · 2026-12-02',
    },
    docs: {
      terminos: 'terminos.html',
      privacidad: 'privacidad.html',
      cookies: 'cookies.html',
      reembolsos: 'reembolsos.html',
    },
  },

  // Menú de bienvenida (primera pantalla): Nuestro catálogo · WhatsApp · Síguenos.
  // false = se quita y se entra directo al video. ?bienvenida=1 lo fuerza para verlo.
  bienvenida: { enabled: true },

  // Intro en video al entrar (una vez por visita). ?intro=1 la fuerza.
  // Video de bienvenida (marca vintage 2026). Comprimido a ~12 MB para que cargue rápido y quepa en GitHub.
  // El original sin comprimir queda en videos/sf-urban-intro-original.mp4 (no se sube).
  intro: { enabled: true, video: 'sf-urban-intro-web.mp4', videoMovil: 'sf-urban-intro-movil.mp4' }, // celulares: 720p, ~3 MB

  // Diseño de la tienda:
  //   'maison'  = casa de moda: portada ónix con drapeado vino, fondo perla, menú arriba (actual, dic-2026)
  //   'portada' = la seda crema anterior (respaldo en respaldo-diseno-seda/)
  //   'clasico' = el primer diseño (historia + bolsa grande).
  // Para comparar sin cambiar nada: index.html?diseno=portada  o  ?diseno=clasico
  diseno: 'maison',

  // Moneda / formato de precios (TODO: confirmar país)
  currency: { code: 'COP', locale: 'es-CO', decimals: 0 },

  shipping: { flat: 15000, freeFrom: 250000 },

  // Paleta oficial (manual de marca 2026, lámina 03): Vino · Marfil · Arena · Perla · Ónix · Piedra.
  // Proporción: 40 marfil · 22 vino · 14 arena · 12 perla · 8 ónix · 4 piedra.
  // Las combinaciones de la tienda (las elige el panel en "Colores de la tienda") se arman abajo con SF.TEMAS
  palettes: {
    // Estilo anterior (urbano oscuro): se conserva por si se quiere volver
    oficial: {
      label: 'Oficial · Negro carbón · Rojo competición · Blanco hielo', note: 'Manual de marca',
      vars: {
        '--bg': '#0D0D0F',        // Negro carbón
        '--bg-2': '#141417',
        '--surface': '#1B1C1F',
        '--surface-2': '#2B2D31', // Grafito
        '--ink': '#F5F5F2',       // Blanco hielo
        '--ink-soft': '#8C8C87',  // Gris acero
        '--line': 'rgba(245,245,242,.12)',
        '--accent': '#E4002B',    // Rojo competición
        '--accent-2': '#FF1F45',
        '--on-accent': '#F5F5F2',
        '--stage': '#0D0D0F', '--on-stage': '#F5F5F2',
      },
    },
  },

  fonts: {
    // Edición 2026: Bodoni Moda (títulos y acentos, alto contraste editorial) + Hanken Grotesk (texto y etiquetas).
    // El logotipo SF URBAN conserva su Cormorant + Josefin (fuentes.css). Todas alojadas en la propia web.
    vintage: { label: 'Editorial — Bodoni Moda + Hanken Grotesk', display: "'Bodoni Moda', Didot, 'Bodoni 72', Georgia, serif", body: "'Hanken Grotesk', 'Helvetica Neue', system-ui, sans-serif", serif: "'Bodoni Moda', Didot, 'Bodoni 72', Georgia, serif" },
    oficial: { label: 'Oficial — Unbounded + Instrument Serif + Inter', display: "'Unbounded', 'Arial Black', sans-serif", body: "'Inter', system-ui, sans-serif", serif: "'Instrument Serif', Georgia, serif" },
  },

  defaults: { palette: 'vintage', font: 'vintage' },
  showStylePanel: false,
};

/* ---------- Combinaciones de color de la tienda (manual de marca 2026) ----------
   Todas salen de la paleta: Vino #6B1420 · Marfil #EFE9DF · Arena #CDBEAE · Perla #F6F4F0 · Ónix #141212 · Piedra #D9D1C7.
   El panel de administración elige una y la tienda la aplica sola a todos los clientes. */
SF.TEMAS = [
  { id: 'vintage', nombre: 'Marfil y Vino', desc: 'La clásica del manual: fondo marfil, acentos vino.', bg: '#EFE9DF', bg2: '#E8E0D5', surface: '#F6F4F0', surface2: '#E2D8CC', field: '#FBFAF7', inkSoft: '#6F6259', accent: '#6B1420', hover: '#141212' },
  { id: 'perla', nombre: 'Perla y Vino', desc: 'Más luminosa: blanco cálido con vino.', bg: '#F6F4F0', bg2: '#EFE9DF', surface: '#FCFBF8', surface2: '#E8E0D5', field: '#FFFFFF', inkSoft: '#6F6259', accent: '#6B1420', hover: '#141212' },
  { id: 'arena', nombre: 'Arena y Vino', desc: 'Cálida y de boutique: fondo arena, tarjetas marfil.', bg: '#CDBEAE', bg2: '#C2B19E', surface: '#EFE9DF', surface2: '#D9D1C7', field: '#F6F4F0', inkSoft: '#4F433B', accent: '#6B1420', hover: '#141212' },
  { id: 'piedra', nombre: 'Piedra y Ónix', desc: 'Sobria y moderna: piedra con detalles ónix.', bg: '#D9D1C7', bg2: '#CFC5B9', surface: '#F6F4F0', surface2: '#E2D8CC', field: '#FBFAF7', inkSoft: '#584D45', accent: '#141212', hover: '#6B1420' },
  { id: 'marfil-onix', nombre: 'Marfil y Ónix', desc: 'Elegancia en blanco y negro, vino al pasar el mouse.', bg: '#EFE9DF', bg2: '#E8E0D5', surface: '#F6F4F0', surface2: '#E2D8CC', field: '#FBFAF7', inkSoft: '#6F6259', accent: '#141212', hover: '#6B1420' },
  { id: 'arena-onix', nombre: 'Arena y Ónix', desc: 'Tierra y negro: fuerte y cálida a la vez.', bg: '#CDBEAE', bg2: '#C2B19E', surface: '#EFE9DF', surface2: '#D9D1C7', field: '#F6F4F0', inkSoft: '#4F433B', accent: '#141212', hover: '#6B1420' },
];
(function () {
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return `${n >> 16 & 255} ${n >> 8 & 255} ${n & 255}`; };
  SF.TEMAS.forEach(t => {
    SF.config.palettes[t.id] = {
      label: t.nombre, note: t.desc, themeColor: t.bg,
      vars: {
        '--bg': t.bg, '--bg-2': t.bg2, '--surface': t.surface, '--surface-2': t.surface2, '--field': t.field,
        '--ink': '#141212', '--ink-soft': t.inkSoft, '--line': 'rgba(20,18,18,.13)',
        '--accent': t.accent, '--accent-2': t.hover, '--on-accent': '#F6F4F0', '--stage': t.accent, '--on-stage': '#EFE9DF',
        '--vino': t.accent, '--vino-rgb': rgb(t.accent), '--accent-hover': t.hover,
        '--onix': '#141212', '--onix-rgb': '20 18 18', '--on-vino': '#F6F4F0', '--on-vino-rgb': '246 244 240',
        '--bg-rgb': rgb(t.bg), '--surface-rgb': rgb(t.surface), '--arena': '#CDBEAE', '--piedra': '#D9D1C7',
      },
    };
  });
})();

// Modo noche (lo activan los admins en el panel): ónix de fondo, marfil para el texto, arena como acento.
// La tarjeta SF Club y los detalles insignia siguen en vino.
SF.config.palettes.noche = {
  label: 'Modo noche', note: 'Ónix, marfil y arena', themeColor: '#141212',
  vars: {
    '--bg': '#141212', '--bg-2': '#1B1717', '--surface': '#211C1C', '--surface-2': '#2C2525', '--field': '#1B1717',
    '--ink': '#EFE9DF', '--ink-soft': '#B3A79C', '--line': 'rgba(239,233,223,.14)',
    '--accent': '#CDBEAE', '--accent-2': '#EFE9DF', '--on-accent': '#141212', '--stage': '#6B1420', '--on-stage': '#EFE9DF',
    '--vino': '#CDBEAE', '--vino-rgb': '205 190 174', '--accent-hover': '#EFE9DF',
    '--onix': '#EFE9DF', '--onix-rgb': '239 233 223', '--on-vino': '#141212', '--on-vino-rgb': '20 18 18',
    '--bg-rgb': '20 18 18', '--surface-rgb': '33 28 28', '--arena': '#CDBEAE', '--piedra': '#D9D1C7',
  },
};

// Modo 'pruebas': el pago en línea solo se activa en el navegador de quien prueba
(function () {
  if (SF.config.pagosEnLinea !== 'pruebas') { SF.config.pagosEnLinea = SF.config.pagosEnLinea === true; return; }
  let on = false;
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('pagopruebas')) { if (q.get('pagopruebas') === '0') localStorage.removeItem('sf-pago-pruebas'); else localStorage.setItem('sf-pago-pruebas', '1'); }
    on = localStorage.getItem('sf-pago-pruebas') === '1';
  } catch {}
  SF.config.pagosEnLinea = on;
  SF.config.pagosModoPruebas = on;
})();

/* Ajustes que eligen los administradores en el panel (tabla tienda_ajustes):
   medios de pago habilitados y modo noche. Se guardan en el navegador para aplicarse
   al instante y theme.js los actualiza con los de Supabase. */
SF.ajustes = (function () {
  // compras: false = los botones de comprar salen como "Próximamente" (se habilita en el panel → Ajustes)
  const base = { pagos: { contraentrega: false, efectivo: false }, noche: false, compras: false };
  try { const g = JSON.parse(localStorage.getItem('sfurban:kv:ajustes-tienda') || 'null'); if (g) return { ...base, ...g, pagos: { ...base.pagos, ...(g.pagos || {}) } }; } catch {}
  return base;
})();

/** ¿Se puede comprar en la tienda? Lo deciden los admins en el panel (Ajustes → Compras en la tienda). */
SF.comprasActivas = () => SF.ajustes?.compras === true;

/* =========================================================
   COSTO DE ENVÍO POR ZONA (lo ajustan los admins: panel → Ajustes → Costos de envío;
   tabla tienda_ajustes, clave 'envio'). La base de datos calcula EXACTAMENTE lo mismo
   (private.costo_envio en db/supabase-envios-zona.sql) y es la que manda al cobrar.
     valor = { base, gratisDesde, deptos: { "Antioquia": 12000, … }, ciudades: { "Antioquia|Medellín": 8000, … } }
   Orden: precio de la ciudad → precio del departamento → precio base. Gratis si el valor
   de las prendas llega a gratisDesde (0 = nunca gratis).
   ========================================================= */
SF.envio = (function () {
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const num = (v, d) => (Number.isFinite(+v) && +v >= 0 ? Math.round(+v) : d);
  // Tarifas iniciales por distancia desde Bucaramanga / Piedecuesta (iguales a las del SQL).
  // Solo se usan mientras la tienda carga las que guardaron los admins en el panel.
  const LEJOS = 25000, VECINO = 15000;
  const INICIAL = {
    base: 18000, gratisDesde: 250000,
    deptos: { 'Santander': 12000, 'Norte de Santander': VECINO, 'Boyacá': VECINO, 'Cesar': VECINO, 'Antioquia': VECINO, 'Bogotá D.C.': VECINO, 'Cundinamarca': VECINO,
      'Amazonas': LEJOS, 'Guainía': LEJOS, 'Vaupés': LEJOS, 'Vichada': LEJOS, 'Guaviare': LEJOS, 'San Andrés y Providencia': LEJOS, 'Putumayo': LEJOS, 'Chocó': LEJOS },
    ciudades: { 'Santander|Bucaramanga': 8000, 'Santander|Floridablanca': 8000, 'Santander|Girón': 8000, 'Santander|Piedecuesta': 8000 },
  };
  const tabla = () => {
    const t = SF.ajustes?.envio && Number.isFinite(+SF.ajustes.envio.base) ? SF.ajustes.envio : INICIAL;
    return { base: num(t.base, INICIAL.base), gratisDesde: num(t.gratisDesde, INICIAL.gratisDesde), deptos: t.deptos || {}, ciudades: t.ciudades || {} };
  };
  const buscar = (obj, clave) => { const n = norm(clave); for (const k in obj) if (norm(k) === n) return num(obj[k], null); return null; };
  /** Precio del envío a una zona, sin contar el envío gratis. */
  function zona(region, city) {
    const t = tabla();
    const c = region && city ? buscar(t.ciudades, region + '|' + city) : null;
    if (c != null) return { valor: c, tipo: 'ciudad' };
    const d = region ? buscar(t.deptos, region) : null;
    if (d != null) return { valor: d, tipo: 'depto' };
    return { valor: t.base, tipo: 'base' };
  }
  /** Costo final: { valor, gratis, conocido (si ya hay zona), zona: texto, faltaGratis } */
  function costo({ region = '', city = '', subtotal = 0 } = {}) {
    const t = tabla(), z = zona(region, city);
    const gratis = subtotal <= 0 || (t.gratisDesde > 0 && subtotal >= t.gratisDesde);
    return {
      valor: gratis ? 0 : z.valor, precioZona: z.valor, gratis, conocido: !!region,
      zona: [city, region].filter(Boolean).join(', '),
      gratisDesde: t.gratisDesde, faltaGratis: t.gratisDesde > 0 ? Math.max(0, t.gratisDesde - subtotal) : 0,
    };
  }
  /** Rango de precios (para decir "desde $X" antes de saber la ciudad). */
  function rango() {
    const t = tabla(); const v = [t.base, ...Object.values(t.deptos), ...Object.values(t.ciudades)].map(x => num(x, null)).filter(x => x != null);
    return { min: Math.min(...v), max: Math.max(...v), gratisDesde: t.gratisDesde };
  }
  /** Zona guardada del cliente (dirección de su perfil), si la tiene. */
  const delCliente = () => { const a = SF.auth?.user?.()?.address || {}; return { region: a.region || '', city: a.city || '' }; };
  return { costo, zona, rango, delCliente, tabla };
})();

/* Carrusel de la portada (lo editan los administradores en el panel: tienda_ajustes, clave 'carrusel').
   valor = { fotos: [{ src, p (id de prenda o ''), t (texto grande), s (texto pequeño), b (etiqueta, ej. "-20%"),
                       f (letra), c (color del texto), bc (color de la etiqueta), pos (arriba|centro|abajo) }] }
   Sin fotos guardadas, la portada usa sola las fotos de las prendas activas.
   Todo pasa por limpia(): solo fotos de la propia tienda, colores #hex y letras de la lista. */
SF.carrusel = {
  FUENTES: {
    bodoni: { n: 'Bodoni (elegante)', css: "'Bodoni Moda', Georgia, serif" },
    cormorant: { n: 'Cormorant (clásica)', css: "'Cormorant Garamond', Georgia, serif" },
    hanken: { n: 'Hanken (moderna)', css: "'Hanken Grotesk', system-ui, sans-serif" },
    josefin: { n: 'Josefin (logo)', css: "'Josefin Sans', system-ui, sans-serif" },
  },
  POS: { arriba: 'Arriba', centro: 'Centro', abajo: 'Abajo' },
  MAX: 24,
  limpia(x) {
    if (!x || typeof x !== 'object') return null;
    const src = String(x.src || '');
    const base = (SF.config.supabase?.url || '') + '/storage/v1/object/public/';
    // fotos propias: de la carpeta de la tienda (ruta relativa, sin "//" ni "javascript:") o del almacenamiento de Supabase
    const propia = /^[\w-][\w./-]*\.(png|jpe?g|webp|avif|gif)(#[\w=.,-]*)?$/i.test(src) && !src.includes('..');
    if (!(propia || (base.length > 30 && src.startsWith(base)))) return null;
    const txt = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
    const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v) : d;
    return {
      src, p: txt(x.p, 60), t: txt(x.t, 60), s: txt(x.s, 90), b: txt(x.b, 24),
      f: SF.carrusel.FUENTES[x.f] ? x.f : 'bodoni', c: hex(x.c, '#F8F3EA'), bc: hex(x.bc, '#5C0F1A'),
      pos: SF.carrusel.POS[x.pos] ? x.pos : 'abajo',
    };
  },
  // Lista final para la portada: la de los admins o, si no hay, las fotos de las prendas
  fotos() {
    const g = (SF.ajustes?.carrusel?.fotos || []).map(SF.carrusel.limpia).filter(Boolean).slice(0, SF.carrusel.MAX);
    if (g.length) return g;
    return (SF.catalog || []).filter(x => x.status === 'active').flatMap(x => (x.images || []).slice(0, 3).map(src => ({ src, p: x.id }))).filter(x => x.src).slice(0, 12);
  },
};

// Métodos de pago que el cliente elige al comprar (los usa la tienda y el panel).
// "Pago en línea" reúne tarjeta, PSE, Nequi, Daviplata y Bancolombia con Wompi.
// Contra entrega y efectivo se habilitan desde el panel (Ajustes de la tienda).
SF.PAY_METHODS = [
  { id: 'wompi', icon: '💳', label: 'Pago en línea', hint: 'Tarjeta débito o crédito, PSE, Nequi, Daviplata o Bancolombia · pago seguro con Wompi', online: true, get soon() { return !SF.config.pagosEnLinea; } },
  { id: 'contraentrega', icon: '💵', label: 'Contra entrega', hint: 'Pagas en efectivo cuando recibes tu pedido', get soon() { return !SF.ajustes.pagos.contraentrega; } },
  { id: 'efectivo', icon: '🤝', label: 'Efectivo al entregarlo', get hint() { return `Pagas en efectivo cuando te lo entregamos en persona · solo en ${SF.config.legal.direccion}`; }, get soon() { return !SF.ajustes.pagos.efectivo; } },
  // Ya no se ofrece (se paga por Wompi); se conserva para leer pedidos antiguos
  { id: 'transferencia', icon: '📱', label: 'Nequi, Daviplata o transferencia', hint: 'Te enviamos los datos por WhatsApp para pagar', hidden: true, soon: true },
];

/* Encuadre de cada foto dentro del recuadro 4:5 (lo ajustan los admins en el panel).
   Se guarda en la misma URL, después de "#sf=x,y,zoom" (el navegador ignora esa parte al
   descargar la foto), así no hace falta cambiar la base de datos.
   x/y = punto de la foto que queda al centro de atención (0-100 %) · zoom 1 a 2,5 */
SF.foto = (function () {
  const BASE = { x: 50, y: 40, z: 1 };
  const num = (v, min, max, d) => { const n = +v; return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
  const parse = (u) => {
    const m = /#sf=([\d.]+),([\d.]+),([\d.]+)$/.exec(String(u || ''));
    return m ? { x: num(m[1], 0, 100, 50), y: num(m[2], 0, 100, 40), z: num(m[3], 1, 2.5, 1) } : { ...BASE };
  };
  const limpia = (u) => String(u || '').replace(/#sf=.*$/, '');
  const con = (u, e) => {
    const c = limpia(u), r = (n) => Math.round(n * 10) / 10;
    return Math.abs(e.x - BASE.x) < .1 && Math.abs(e.y - BASE.y) < .1 && e.z <= 1.001 ? c : `${c}#sf=${r(e.x)},${r(e.y)},${e.z.toFixed(2)}`;
  };
  // Variables CSS que usan la ficha, el catálogo y la vista previa del panel
  const estilo = (u) => { const e = parse(u); return `--fx:${e.x}%;--fy:${e.y}%;--fz:${e.z}`; };
  const aplicar = (img, u) => { const e = parse(u); img.style.setProperty('--fx', e.x + '%'); img.style.setProperty('--fy', e.y + '%'); img.style.setProperty('--fz', e.z); };
  return { BASE, parse, limpia, con, estilo, aplicar };
})();

SF.money = (n) => new Intl.NumberFormat(SF.config.currency.locale, {
  style: 'currency', currency: SF.config.currency.code,
  minimumFractionDigits: SF.config.currency.decimals, maximumFractionDigits: SF.config.currency.decimals,
}).format(n);
