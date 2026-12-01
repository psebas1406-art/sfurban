/* =========================================================
   SF URBAN — Configuración central
   Todo lo "de marca" vive aquí: nombre, moneda, paleta,
   tipografías, contacto. Cambiar aquí = cambia en todo el sitio.
   ========================================================= */
window.SF = window.SF || {};

SF.config = {
  brand: {
    name: 'SF Urban',
    handle: 'sfurban',
    tagline: 'Women & Men · Activewear',
    motto: 'Elegancia en movimiento',
    lema: 'Clásico de corazón, urbano por naturaleza.',     // campañas y web (manual de marca)
    lemaCorto: 'Hecho para moverse con estilo.',             // etiquetas y redes
    email: 'sfurban.1814@gmail.com',     // correo de contacto (aparece en la web y en la política de privacidad)
    whatsapp: '573125509318',                      // número para "Hablar por WhatsApp" (con indicativo, sin +), ej. 573001234567. Vacío = se oculta el botón
    // Redes: vacío = sale "Próximamente" en el menú de bienvenida
    instagram: '',        // ej. 'https://instagram.com/sfurban'
    tiktok: '',           // ej. 'https://www.tiktok.com/@sfurban'
    whatsappChannel: '',  // ej. 'https://whatsapp.com/channel/XXXX'
  },

  // Asistente de IA (servidor en Render). El chat de la web le habla a {agentUrl}/chat
  agentUrl: 'https://sfurban-agente.onrender.com',

  // Pagos en línea (Wompi).
  //   false     = la opción sale como "Próximamente" para todos.
  //   'pruebas' = solo la ven quienes abran la tienda con ?pagopruebas=1 (para probar con llaves de PRUEBA).
  //               Se quita con ?pagopruebas=0. Los clientes siguen viendo "Próximamente".
  //   true      = activo para todos (solo con llaves de PRODUCCIÓN en Render).
  pagosEnLinea: true,

  // Celulares de los administradores: reciben el aviso de cada compra nueva (con indicativo, sin +)
  adminWhatsapp: ['573125509318', '573003704630'], // +57 312 550 9318 · +57 300 370 4630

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
    telefono: '+57 312 550 9318 / +57 300 370 4630',
    // Cada documento tiene versión: si cambia el texto, se sube la versión y se pide aceptarlo de nuevo.
    versions: {
      terminos: 'T&C v1.2 · 2026-11-28',
      privacidad: 'Privacidad v2.5 · 2026-12-01',
      cookies: 'Cookies v1.0 · 2026-11-27',
      reembolsos: 'Reembolsos v1.0 · 2026-11-27',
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
  // APAGADA mientras se diseña el video nuevo de la marca vintage. Para volver: enabled: true y la ruta del video.
  intro: { enabled: false, video: '' },

  // Moneda / formato de precios (TODO: confirmar país)
  currency: { code: 'COP', locale: 'es-CO', decimals: 0 },

  shipping: { flat: 15000, freeFrom: 250000 },

  // Paleta oficial (manual de marca 2026, lámina 03): Vino · Marfil · Arena · Perla · Ónix · Piedra.
  // Proporción: 40 marfil · 22 vino · 14 arena · 12 perla · 8 ónix · 4 piedra.
  palettes: {
    vintage: {
      label: 'Vintage · Vino · Marfil · Arena · Perla · Ónix', note: 'Manual de marca 2026',
      vars: {
        '--bg': '#EFE9DF',        // Marfil (fondo principal)
        '--bg-2': '#E8E0D5',
        '--surface': '#F6F4F0',   // Perla (tarjetas)
        '--surface-2': '#E2D8CC', // entre Piedra y Arena
        '--ink': '#141212',       // Ónix
        '--ink-soft': '#6F6259',
        '--line': 'rgba(20,18,18,.13)',
        '--accent': '#6B1420',    // Vino (color insignia)
        '--accent-2': '#84202E',
        '--on-accent': '#F6F4F0',
        '--stage': '#6B1420', '--on-stage': '#EFE9DF',
        '--arena': '#CDBEAE', '--piedra': '#D9D1C7',
      },
    },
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
    // Manual 2026: Cormorant Garamond (títulos, nombre y eslogan) + Josefin Sans (texto y etiquetas)
    vintage: { label: 'Vintage — Cormorant Garamond + Josefin Sans', display: "'Cormorant Garamond', 'Cormorant', Georgia, serif", body: "'Josefin Sans', 'Futura', system-ui, sans-serif", serif: "'Cormorant Garamond', Georgia, serif" },
    oficial: { label: 'Oficial — Unbounded + Instrument Serif + Inter', display: "'Unbounded', 'Arial Black', sans-serif", body: "'Inter', system-ui, sans-serif", serif: "'Instrument Serif', Georgia, serif" },
  },

  defaults: { palette: 'vintage', font: 'vintage' },
  showStylePanel: false,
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

// Métodos de pago que el cliente elige al reservar (los usa la tienda y el panel)
SF.PAY_METHODS = [
  { id: 'contraentrega', icon: '💵', label: 'Contra entrega', hint: 'Pagas en efectivo cuando recibes tu pedido' },
  { id: 'transferencia', icon: '📱', label: 'Nequi, Daviplata o transferencia', hint: 'Te enviamos los datos por WhatsApp para pagar' },
  { id: 'efectivo', icon: '🤝', label: 'Efectivo en persona', hint: 'Pagas en efectivo cuando te lo entregamos en persona' },
  // Pago en línea con Wompi: se activa poniendo pagosEnLinea: true (después de configurar las llaves en Render)
  { id: 'wompi', icon: '💳', label: 'Pagar en línea', hint: 'Tarjeta débito o crédito, PSE, Nequi o Bancolombia · pago seguro con Wompi', online: true, get soon() { return !SF.config.pagosEnLinea; } },
];

SF.money = (n) => new Intl.NumberFormat(SF.config.currency.locale, {
  style: 'currency', currency: SF.config.currency.code,
  minimumFractionDigits: SF.config.currency.decimals, maximumFractionDigits: SF.config.currency.decimals,
}).format(n);
