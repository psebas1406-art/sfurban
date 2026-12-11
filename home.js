/* =========================================================
   Aplicación principal (index.html)
   Intro → logo al header → vistas controladas por la barra flotante:
   #inicio · #explorar · #favoritos · #carrito · #pagos · #perfil
   ========================================================= */
(function () {
  const { $, $$, esc, icon } = SF;
  SF.mountLayout();

  const app = $('[data-app]'), view = $('[data-view]');
  const historia = {
    lead: 'Todo comienza con una idea y las mismas ganas de salir adelante, crecer y construir algo propio. Un sueño compartido que hoy empieza a convertirse en realidad gracias al esfuerzo, la dedicación y la ilusión de llegar lejos.',
    sub: 'Así nace <strong>SF Urban</strong>, un proyecto que lleva nuestra esencia y el reflejo de nuestros sueños, con el propósito de ofrecerte estilo, actitud y calidad en cada prenda.',
    thanks: 'Gracias por confiar en nosotros y ser parte de esta historia.',
  };

  /* ---------------- Portada (diseño nuevo) ----------------
     Pantalla completa de seda ónix y vino con la historia a la izquierda y espacio a la
     derecha para la foto de las dos personas. "Ver catálogo" (o deslizar hacia abajo)
     la sube y aparece el catálogo; deslizar hacia arriba desde el inicio la devuelve. */
  const portada = SF.disenoPortada ? (() => {
    const el = document.createElement('section');
    el.className = 'portada'; el.setAttribute('aria-label', 'Portada SF Urban'); el.hidden = true;
    el.innerHTML = `
      <div class="portada__fondo" aria-hidden="true"><canvas></canvas><span class="seda-grano"></span></div>
      <svg class="portada__hilo" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><mask id="hiloMask" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1640" height="1100">
          <path class="hilo__m" pathLength="1" d="M-40 90 C 150 140, 210 330, 120 480 S 70 760, 260 960"/><path class="hilo__m hilo__m--2" pathLength="1" d="M1490 -40 C 1300 110, 1390 300, 1320 440 S 1220 690, 1370 800 S 1450 900, 1520 960"/></mask></defs>
        <g mask="url(#hiloMask)">
          <path class="hilo__sombra" d="M-40 90 C 150 140, 210 330, 120 480 S 70 760, 260 960" transform="translate(1.5 2.5)"/><path class="hilo__p" d="M-40 90 C 150 140, 210 330, 120 480 S 70 760, 260 960"/>
          <path class="hilo__sombra" d="M1490 -40 C 1300 110, 1390 300, 1320 440 S 1220 690, 1370 800 S 1450 900, 1520 960" transform="translate(1.5 2.5)"/><path class="hilo__p" d="M1490 -40 C 1300 110, 1390 300, 1320 440 S 1220 690, 1370 800 S 1450 900, 1520 960"/>
        </g>
      </svg>
      <div class="portada__txt">
        <div class="portada__sello" style="--d:0">
          <svg class="portada__bolsa" viewBox="-4 -2 54 66" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
            <path pathLength="1" d="M5 21h28v35H5z"/><path pathLength="1" d="M33 21l7 2.6v31.2L33 56"/><path pathLength="1" d="M14 21.5v-6.5a5 5 0 0 1 10 0v6.5"/>
            <circle pathLength="1" cx="14" cy="22.6" r="1.6"/><circle pathLength="1" cx="24" cy="22.6" r="1.6"/></svg>
          <span class="portada__regla" aria-hidden="true"></span>
          <span class="portada__motto">${esc(SF.config.brand.motto)}</span>
        </div>
        <span class="portada__eyebrow" style="--d:1">Nuestra historia</span>
        <h1 class="portada__title" style="--d:2">Elegancia <span>en movimiento</span></h1>
        <p class="portada__lead" style="--d:3">${historia.lead}</p>
        <p class="portada__sub" style="--d:4">${historia.sub}</p>
        <p class="portada__thanks" style="--d:5">${historia.thanks}</p>
      </div>
      ${SF.disenoMaison ? '<div class="portada__vitrina" data-vitrina aria-label="Prendas de la colección"></div>' : ''}
      <button class="portada__cta" type="button" data-portada-go aria-label="Ver catálogo">
        <span class="portada__cta-txt">Ver catálogo</span>
        <span class="portada__riel" aria-hidden="true"></span>
        <span class="portada__flechas" aria-hidden="true"><i></i><i></i></span>
      </button>`;
    $('#siteHeader').after(el);
    const root = document.documentElement;
    let seda = null, arriba = false, quieto = 0, topDesde = 0;
    const p = {
      el,
      get arriba() { return arriba; },
      // Muestra la portada (al entrar al Inicio)
      mostrar(animar = true) {
        arriba = false; quieto = Date.now() + (animar ? 1100 : 300);
        el.hidden = false; el.classList.toggle('is-quiet', !animar);
        requestAnimationFrame(() => { el.classList.remove('is-up'); requestAnimationFrame(() => el.classList.remove('is-quiet')); });
        root.classList.add('en-portada', 'portada-lock');
        seda = seda || SF.seda($('canvas', el), SF.disenoMaison ? 'maison' : 'portada'); seda.start(); SF.fondoSeda?.stop();
        view.querySelector('.view--inicio')?.classList.remove('catalogo-in', 'catalogo-listo');
        SF.irA ? SF.irA(0, { suave: false }) : scrollTo({ top: 0, behavior: 'instant' });
      },
      // La sube y muestra el catálogo con animación
      subir(animar = true) {
        if (arriba) return; arriba = true; quieto = Date.now() + 1100; topDesde = Date.now() + 700;
        el.classList.toggle('is-quiet', !animar); el.classList.add('is-up');
        root.classList.remove('en-portada', 'portada-lock');
        SF.fondoSeda?.start(); SF.dockShow?.();
        const v = view.querySelector('.view--inicio');
        if (v) { v.classList.remove('catalogo-in', 'catalogo-listo'); void v.offsetWidth; v.classList.add(animar ? 'catalogo-in' : 'catalogo-listo'); }
        setTimeout(() => SF.aparecer?.revisar(), animar ? 380 : 0);   // las prendas aparecen mientras sube
        setTimeout(() => { if (arriba) { seda?.stop(); el.hidden = true; } }, animar ? 1150 : 50);
        if (animar) SF.track?.('ver_catalogo');
      },
      // Fuera del Inicio la portada no se ve
      ocultar() { arriba = true; el.classList.add('is-quiet', 'is-up'); el.hidden = true; seda?.stop(); SF.fondoSeda?.start(); root.classList.remove('en-portada', 'portada-lock'); },
      libre: () => Date.now() > quieto,
    };
    // Ver catálogo · rueda hacia abajo · deslizar hacia arriba · teclas
    el.addEventListener('click', (e) => { if (e.target.closest('[data-portada-go]')) p.subir(); });
    el.addEventListener('wheel', (e) => { e.preventDefault(); if (e.deltaY > 12 && p.libre()) p.subir(); }, { passive: false });
    let y0 = null;
    el.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchmove', (e) => { if (y0 !== null && y0 - e.touches[0].clientY > 45 && p.libre()) { y0 = null; p.subir(); } }, { passive: true });
    addEventListener('keydown', (e) => {
      if (arriba || el.hidden || document.querySelector('.is-open[data-scrim], .modal.is-open, .settings.is-open')) return;
      if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.target.closest('input,textarea,select')) { e.preventDefault(); p.subir(); }
    });
    // De vuelta a la portada: estando arriba del todo en el catálogo, rueda o deslizar hacia arriba
    addEventListener('scroll', () => { if (scrollY > 0) topDesde = 0; else if (!topDesde) topDesde = Date.now(); }, { passive: true });
    const puedeVolver = () => shown === 'inicio' && arriba && scrollY <= 0 && topDesde && Date.now() - topDesde > 450 && p.libre()
      && !document.querySelector('.is-open[data-scrim], .modal.is-open, .settings.is-open, .chat-panel.is-open');
    addEventListener('wheel', (e) => { if (e.deltaY < -12 && puedeVolver()) p.mostrar(); }, { passive: true });
    let ty = null;
    addEventListener('touchstart', (e) => { ty = scrollY <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    addEventListener('touchmove', (e) => { if (ty !== null && e.touches[0].clientY - ty > 70 && puedeVolver()) { ty = null; p.mostrar(); } }, { passive: true });
    // Vitrina (maison): tres prendas de la colección en marcos que flotan a la derecha del texto
    const vitrina = () => {
      const box = $('[data-vitrina]', el); if (!box) return;
      const ps = SF.catalog.filter(x => x.status === 'active' && x.images?.[0]).sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0)).slice(0, 3);
      const firma = ps.map(x => x.id + x.images[0]).join('|'); if (box.dataset.firma === firma) return; box.dataset.firma = firma;
      box.innerHTML = ps.map((x, i) => `<a class="vitrina__f vitrina__f--${i + 1}" href="producto.html?id=${esc(x.id)}" style="--v:${i}" aria-label="${esc(x.name)}"><img src="${esc(x.images[0])}" alt="" style="${SF.foto?.estilo ? SF.foto.estilo(x.images[0]) : ''}"><span class="vitrina__n">${esc(x.name)}</span></a>`).join('');
      cinta();
    };
    // Cinta (maison, solo celular): las fotos de la colección pasan despacio al fondo, como un carrusel
    // que alguien va deslizando; el texto queda encima y se sigue leyendo. En computador no se muestra.
    // En computador va grande a la derecha (reemplaza la vitrina) y se puede tocar cada foto.
    // Las fotos, textos y etiquetas de descuento los eligen en el panel (SF.carrusel en config.js).
    const cinta = () => {
      let c = $('[data-cinta]', el);
      if (!c) { c = document.createElement('div'); c.className = 'portada__cinta'; c.dataset.cinta = ''; c.setAttribute('aria-label', 'Prendas de la colección'); $('.portada__txt', el).before(c); }
      const fotos = SF.carrusel.fotos();
      const firma = JSON.stringify(fotos); if (c.dataset.firma === firma) return; c.dataset.firma = firma;
      if (!fotos.length) { c.innerHTML = ''; return; }
      const lista = [...fotos]; while (lista.length < 6) lista.push(...fotos.slice(0, 6 - lista.length));
      const F = SF.carrusel.FUENTES, nombre = (id) => SF.catalog.find(x => x.id === id)?.name || '';
      const item = (x) => {
        const txt = x.t || x.s || x.b ? `<span class="cinta__txt cinta__txt--${x.pos || 'abajo'}" style="--cc:${x.c || '#F8F3EA'};--cf:${F[x.f]?.css || F.bodoni.css};--cb:${x.bc || '#5C0F1A'}">${x.b ? `<b class="cinta__b">${esc(x.b)}</b>` : ''}${x.t ? `<strong>${esc(x.t)}</strong>` : ''}${x.s ? `<small>${esc(x.s)}</small>` : ''}</span>` : '';
        const img = `<img src="${esc(x.src)}" alt="" loading="lazy" decoding="async" style="${SF.foto?.estilo ? SF.foto.estilo(x.src) : ''}">`;
        return x.p && SF.catalog.some(y => y.id === x.p)
          ? `<a class="cinta__f" href="producto.html?id=${encodeURIComponent(x.p)}" tabindex="-1" aria-label="${esc(nombre(x.p))}">${img}${txt}</a>`
          : `<span class="cinta__f">${img}${txt}</span>`;
      };
      const col = (l) => `<div class="cinta__col"><div class="cinta__rueda">${l.map(item).join('')}${l.map(item).join('')}</div></div>`;
      c.innerHTML = col(lista.filter((_, i) => i % 2 === 0)) + col(lista.filter((_, i) => i % 2 === 1));
    };
    addEventListener('sf:ajustes', cinta); addEventListener('sf:catalog', cinta);
    vitrina(); addEventListener('sf:catalog', vitrina);
    return p;
  })() : null;
  SF.portada = portada;
  const active = () => SF.catalog.filter(p => p.status === 'active');
  const soon = () => SF.catalog.filter(p => p.status !== 'active');
  const catLabel = (id) => SF.categories.find(c => c.id === id)?.label || '';

  const startIntro = (o = {}) => SF.runIntro({ ...o, onDone: () => requestAnimationFrame(() => { app.classList.add('is-in'); portada?.el.classList.add('is-in'); }) });
  SF.runWelcome ? SF.runWelcome(startIntro) : startIntro();

  /* ---------------- Piezas reutilizables ---------------- */
  const card = (p) => {
    if (p.status !== 'active') {
      const n = String(SF.catalog.indexOf(p) + 1).padStart(2, '0');
      return `<article class="pcard pcard--soon">
        <div class="pcard__media"><span class="num">${n}</span><span class="lbl">Próximamente</span></div>
        <div class="pcard__info"><span class="pcard__name">Espacio reservado</span></div>
        <div class="pcard__sub">${esc(catLabel(p.category))} · ${esc(p.drop)}</div>
        <button class="btn btn--ghost btn--sm btn--block" data-notify="${p.id}">Avísame</button>
      </article>`;
    }
    const w = SF.wish.has(p.id);
    return `<article class="pcard">
      <a class="pcard__media" href="producto.html?id=${p.id}" aria-label="${esc(p.name)}">
        ${p.images[0] ? `<img src="${p.images[0]}" alt="" loading="lazy" style="${SF.foto.estilo(p.images[0])}">` : ''}
        ${SF.disenoMaison && p.images[1] ? `<img class="pcard__alt" src="${p.images[1]}" alt="" loading="lazy" style="${SF.foto.estilo(p.images[1])}">` : ''}
        ${p.badges[0] ? `<span class="tag tag--accent pcard__tag">${esc(p.badges[0])}</span>` : ''}
      </a>
      <button class="icon-btn pcard__wish ${w ? 'is-on' : ''}" data-wish="${p.id}" aria-pressed="${w}" aria-label="Guardar en favoritos">${icon.heart}</button>
      <div class="pcard__info"><a class="pcard__name" href="producto.html?id=${p.id}">${esc(p.name)}</a><span class="pcard__price">${SF.money(p.price)}</span></div>
      ${subCard(p)}
      ${SF.apartar ? `<button type="button" class="pcard__apartar" data-apartar="${p.id}" aria-label="Reservar ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-3.6L7 20z"/></svg>Reservar</button>` : ''}
    </article>`;
  };
  // Debajo de cada prenda: sus colores (puntos con el nombre al pasar) y las tallas
  function subCard(p) {
    // Maison: los colores solo se muestran dentro de la ficha de la prenda; aquí basta con las tallas
    if (SF.disenoMaison) {
      const t = !p.sizes.length ? '' : p.sizes.length === 1 ? (/^[úu]nica$/i.test(p.sizes[0]) ? 'Talla única' : `Talla ${esc(p.sizes[0])}`) : `Tallas ${esc(p.sizes[0])}–${esc(p.sizes[p.sizes.length - 1])}`;
      return t ? `<div class="pcard__sub pcard__sub--tallas"><span>${t}</span></div>` : '';
    }
    const cols = SF.colores(p), MAX = 6;
    const tallas = !p.sizes.length ? '' : p.sizes.length === 1 ? (/^[úu]nica$/i.test(p.sizes[0]) ? 'Talla única' : `Talla ${esc(p.sizes[0])}`) : `Tallas ${esc(p.sizes[0])}–${esc(p.sizes[p.sizes.length - 1])}`;
    const puntos = cols.slice(0, MAX).map(c => `<i class="${c.claro ? 'is-claro' : ''}" style="--c:${c.hex}" title="${esc(c.name)}"></i>`).join('');
    const txt = cols.length === 1 ? esc(cols[0].name) : cols.length ? `${cols.length} colores` : '';
    return `<div class="pcard__sub pcard__sub--tonos">${cols.length ? `<span class="pcard__tonos" role="img" aria-label="Colores: ${esc(cols.map(c => c.name).join(', '))}">${puntos}${cols.length > MAX ? `<em>+${cols.length - MAX}</em>` : ''}</span>` : ''}<span>${[txt, tallas].filter(Boolean).join(' · ')}</span></div>`;
  }
  const lineColor = (l) => SF.cart.colorHtml(l);
  // Con sesión, algunos títulos le hablan al cliente por su apodo; sin sesión, quedan para todo el mundo
  const hi = (withNick, plain) => { const n = SF.auth.nick(); return n ? withNick(`<span class="serif nick">${esc(n)}</span>`) : plain; };
  const head = (title, sub, extra = '') => `<header class="view-head"><div><h1 class="display h-m">${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div>${extra}</header>`;
  const empty = (ic, title, text, btn) => `<div class="empty"><div class="empty__icon">${icon[ic]}</div><h3>${title}</h3><p>${text}</p>${btn || ''}</div>`;

  /* ---------------- Estado de Explorar ---------------- */
  const ex = { q: '', cat: 'all', size: 'all', sort: 'new', soon: true };
  // Al volver del pago de una reserva, el perfil abre en la pestaña Reservas
  try { const t = sessionStorage.getItem('sf-ptab'); if (t) { ex.ptab = t; sessionStorage.removeItem('sf-ptab'); } } catch {}

  /* ---------- Reservas del cliente (prendas sobre pedido) ---------- */
  const misRes = { list: null, cargando: false, error: '' };
  async function cargarMisReservas() {
    const cfg = SF.config.supabase || {};
    if (misRes.cargando || !cfg.url || !SF.auth.user()) return;
    misRes.cargando = true;
    try {
      const t = await SF.auth.token();
      const r = await fetch(`${cfg.url}/rest/v1/reservas?select=id,numero,created_at,producto,foto,talla,color,cantidad,precio,total,estado,pagada_at,updated_at&order=created_at.desc&limit=50`,
        { headers: { apikey: cfg.anonKey, Authorization: `Bearer ${t}` }, cache: 'no-store' });
      misRes.list = r.ok ? await r.json() : []; misRes.error = r.ok ? '' : 'No pudimos cargar tus reservas.';
    } catch { misRes.list = misRes.list || []; misRes.error = 'Sin conexión. Revisa tu internet.'; }
    misRes.cargando = false;
    if (shown === 'perfil' && (ex.ptab || 'pedidos') === 'reservas') render(true);
  }
  const RES_PASOS = [['pagada', 'Pagada'], ['encargada', 'Encargada al proveedor'], ['lista', 'Lista · va hacia ti'], ['entregada', 'Entregada']];
  const RES_TXT = {
    nueva: 'Pago sin completar: la prenda todavía no está reservada.',
    pagada: 'Recibimos tu pago. Ya la estamos encargando al proveedor.',
    encargada: 'Ya la encargamos al proveedor. La despacha en 3 a 4 días hábiles.',
    lista: 'Tu prenda está lista y va hacia ti. Te escribimos para coordinar la entrega.',
    entregada: '¡Entregada! Gracias por comprar en SF Urban.',
    cancelada: 'Reserva cancelada. Si ya habías pagado, te escribimos para devolverte el dinero.',
  };
  function reservasPane() {
    if (misRes.list === null) { cargarMisReservas(); return `<div class="panel"><p class="muted">Cargando tus reservas…</p></div>`; }
    // Los intentos sin pagar de hace más de 2 días no se muestran: no son reservas
    const list = misRes.list.filter(r => r.estado !== 'nueva' || Date.now() - new Date(r.created_at) < 48 * 3600e3);
    if (!list.length) return (misRes.error ? `<p class="muted">${esc(misRes.error)}</p>` : '') + empty('box', 'Sin reservas todavía', 'Cuando reserves una prenda sobre pedido, aquí verás cada paso: pagada, encargada, lista y entregada.', `<button class="btn btn--ghost" data-go="explorar">Explorar</button>`);
    return `<div class="panel mres">${list.map(r => {
      const idx = RES_PASOS.findIndex(x => x[0] === r.estado), total = r.total || (r.precio || 0) * (r.cantidad || 1);
      const det = [r.talla && 'Talla ' + r.talla, r.color, r.cantidad > 1 && r.cantidad + ' unidades'].filter(Boolean).join(' · ');
      return `<article class="mres__item mres__item--${esc(r.estado)}">
        <div class="mres__top">
          <span class="mres__foto">${r.foto ? `<img src="${esc(r.foto)}" alt="" loading="lazy">` : ''}</span>
          <div class="mres__info"><strong>${esc(r.producto)}</strong><span class="muted">${esc(det)}</span><span class="muted">Reserva ${esc(r.numero)} · ${new Date(r.created_at).toLocaleDateString('es-CO')}</span></div>
          <strong class="mres__total">${SF.money(total)}</strong>
        </div>
        ${r.estado === 'nueva' || r.estado === 'cancelada' ? '' : `<ol class="mres__pasos" aria-label="Estado de la reserva">${RES_PASOS.map(([k, l], i) => `<li class="${i < idx ? 'is-done' : i === idx ? 'is-now' : ''}"${i === idx ? ' aria-current="step"' : ''}><i>${i <= idx ? '✓' : i + 1}</i><span>${l}</span></li>`).join('')}</ol>`}
        <p class="mres__txt">${esc(RES_TXT[r.estado] || '')}</p>
        ${r.estado === 'nueva' && SF.config.pagosEnLinea ? `<button class="btn btn--accent btn--sm" data-res-pagar="${esc(r.numero)}">Pagar ahora · ${SF.money(total)}</button>` : ''}
      </article>`;
    }).join('')}<p class="muted small">Te avisamos cada cambio por correo${SF.auth.user()?.phone ? ' y WhatsApp' : ''}.</p></div>`;
  }

  /* ---------------- Filtro del catálogo ---------------- */
  const gen = (p) => p.gender || 'unisex';
  const FILTROS = [
    { id: 'todo', t: 'Todo', f: () => true },
    { id: 'mujer', t: 'Mujer', f: p => gen(p) !== 'hombre' },
    { id: 'hombre', t: 'Hombre', f: p => gen(p) !== 'mujer' && p.category !== 'vestidos' },
    { id: 'vestidos', t: 'Vestidos', f: p => p.category === 'vestidos' },
    { id: 'conjuntos', t: 'Conjuntos', f: p => p.category === 'conjuntos' },
  ];
  let catF = 'todo';
  /* ---------------- Vistas ---------------- */
  const views = {
    inicio() {
      // Catálogo completo: la destacada primero, luego las disponibles y al final las que vienen
      const list = [...active()].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0)).concat(soon());
      // Diseño nuevo: la historia va en la portada; aquí solo el catálogo (cada tarjeta con su turno de entrada)
      if (portada) {
        // Todas las prendas publicadas, en orden alfabético, con un filtro (Mujer · Hombre · Vestidos · Conjuntos)
        const items = [...active()].sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }));
        const tags = (p) => FILTROS.filter(x => x.f(p)).map(x => x.id).join(' ');
        const cuenta = (x) => items.filter(x.f).length;
        if (!FILTROS.some(x => x.id === catF)) catF = 'todo';
        const visibles = items.filter(FILTROS.find(x => x.id === catF).f).length;
        return `
      <section class="sec catalog" id="catalogo">
        <div class="sec__head"><h2 class="sec__title">${hi(n => `Mira nuestro catálogo, ${n}`, 'Catálogo')}</h2><span class="muted" data-cat-count>${visibles} ${visibles === 1 ? 'prenda' : 'prendas'}</span></div>
        <div class="cat-barra" data-cat-barra>
          <button type="button" class="cat-btn" data-cat-abrir aria-expanded="false" aria-controls="catMenu">
            <svg class="cat-btn__ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>
            <span>Filtros</span>
            <em class="cat-btn__sel" data-cat-sel ${catF === 'todo' ? 'hidden' : ''}>${FILTROS.find(x => x.id === catF).t}</em>
            <svg class="cat-btn__flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <span class="cat-velo" data-cat-cerrar aria-hidden="true"></span>
          <nav class="cat-menu" id="catMenu" data-cat-menu aria-label="Categorías del catálogo" inert>
            ${catTop()}
            ${FILTROS.map(x => `<button type="button" class="cat-op ${x.id === catF ? 'is-on' : ''}" data-cat-f="${x.id}" aria-pressed="${x.id === catF}"><span>${x.t}</span><small>${cuenta(x)}</small><svg class="cat-op__ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></button>`).join('')}
          </nav>
        </div>
        ${items.length ? `<div class="grid2 catalog__grid catalog__grid--todo" data-cat-grid>${items.map(p => card(p).replace('<article class="pcard"', `<article data-f="${tags(p)}"${tags(p).split(' ').includes(catF) ? '' : ' hidden'} class="pcard"`)).join('')}</div>` : ''}
        <p class="cat-nada" data-cat-nada ${visibles ? 'hidden' : ''}>Muy pronto tendremos prendas aquí. Mira las demás mientras tanto.</p>
      </section>
      <section class="sec club">
        <div>${SF.isoSVG}<h2 class="sec__title">SF <span class="serif">Club</span></h2><p class="muted">Acceso anticipado a cada drop, favoritos guardados y seguimiento de tus pedidos.</p></div>
        <button class="btn btn--accent" data-go="perfil">${SF.auth.user() ? 'Ir a mi perfil' : 'Unirme gratis'} ${icon.arrow}</button>
      </section>`;
      }
      return `
      <section class="story">
        <div class="story__txt">
          <span class="eyebrow">Nuestra historia</span>
          <h1 class="display story__title">Elegancia <span class="serif">en movimiento</span></h1>
          <p class="story__lead">Todo comienza con una idea y las mismas ganas de salir adelante, crecer y construir algo propio. Un sueño compartido que hoy empieza a convertirse en realidad gracias al esfuerzo, la dedicación y la ilusión de llegar lejos.</p>
          <p class="muted">Así nace <strong>SF Urban</strong>, un proyecto que lleva nuestra esencia y el reflejo de nuestros sueños, con el propósito de ofrecerte estilo, actitud y calidad en cada prenda.</p>
          <p class="story__thanks serif">Gracias por confiar en nosotros y ser parte de esta historia.</p>
          <a class="btn btn--accent story__cta" href="#catalogo" data-to-catalog>Ver la colección <span class="story__down" aria-hidden="true">↓</span></a>
        </div>
        <div class="story__fig" data-logo3d aria-hidden="true">
          <div class="hero-bag">
            <div class="hero-bag__stage">
              <div class="hero-bag__swing">
                <svg class="hero-bag__svg" viewBox="-4 -2 54 66" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
                  <path class="hb-draw hb-1" pathLength="1" d="M5 21h28v35H5z"/>
                  <path class="hb-draw hb-2" pathLength="1" d="M33 21l7 2.6v31.2L33 56"/>
                  <path class="hb-draw hb-3" pathLength="1" d="M14 21.5v-6.5a5 5 0 0 1 10 0v6.5"/>
                  <circle class="hb-draw hb-4" pathLength="1" cx="14" cy="22.6" r="1.6"/>
                  <circle class="hb-draw hb-4" pathLength="1" cx="24" cy="22.6" r="1.6"/>
                </svg>
                <span class="hero-bag__tag"><i></i>SF</span>
              </div>
              <span class="hero-bag__shadow"></span>
            </div>
            <div class="hero-brand">
              <span class="hero-brand__name">${'SF URBAN'.split('').map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</span>
              <span class="hero-brand__rule"></span>
              <span class="hero-brand__desc">Women &amp; Men · Activewear</span>
              <span class="hero-brand__motto">${esc(SF.config.brand.motto)}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="sec catalog" id="catalogo">
        <div class="sec__head"><h2 class="sec__title">${hi(n => `Mira nuestro catálogo, ${n}`, 'Catálogo')}</h2><span class="muted">${active().length} ${active().length === 1 ? 'prenda disponible' : 'prendas disponibles'}</span></div>
        <div class="grid2 catalog__grid">${list.map(card).join('')}</div>
      </section>

      <section class="sec club" data-reveal>
        <div>${SF.isoSVG}<h2 class="sec__title">SF <span class="serif">Club</span></h2><p class="muted">Acceso anticipado a cada drop, favoritos guardados y seguimiento de tus pedidos.</p></div>
        <button class="btn btn--accent" data-go="perfil">${SF.auth.user() ? 'Ir a mi perfil' : 'Unirme gratis'} ${icon.arrow}</button>
      </section>`;
    },

    explorar() {
      return `
        ${head(hi(n => `¿Qué buscas hoy, ${n}?`, 'Explorar'), `${active().length} ${active().length === 1 ? 'prenda disponible' : 'prendas disponibles'} · ${soon().length} en camino`)}
        <label class="searchbox">${icon.search}<input type="search" placeholder="Busca prendas, colores, drops…" value="${esc(ex.q)}" data-ex-q aria-label="Buscar"></label>
        <div class="filters">
          <div class="cat-barra cat-barra--ex" data-cat-barra>
            <button type="button" class="cat-btn" data-cat-abrir aria-expanded="false" aria-controls="exCatMenu">
              <svg class="cat-btn__ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>
              <span>Categorías</span>
              <em class="cat-btn__sel" data-cat-sel ${ex.cat === 'all' ? 'hidden' : ''}>${esc(([{ id: 'all', label: 'Todo' }, ...SF.categories].find(c => c.id === ex.cat) || {}).label || '')}</em>
              <svg class="cat-btn__flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <span class="cat-velo" data-cat-cerrar aria-hidden="true"></span>
            <nav class="cat-menu" id="exCatMenu" data-cat-menu aria-label="Categorías" inert>
              ${catTop()}
              ${[{ id: 'all', label: 'Todo' }, ...SF.categories].map(c => `<button type="button" class="cat-op ${ex.cat === c.id ? 'is-on' : ''}" data-ex-cat="${c.id}"><span>${c.label}</span><small>${(c.id === 'all' ? active() : active().filter(p => p.category === c.id)).length}</small><svg class="cat-op__ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></button>`).join('')}
            </nav>
          </div>
          <div class="filters__row">
            <div class="chips">${['all', 'S', 'M', 'L', 'XL'].map(s => `<button class="chip chip--size ${ex.size === s ? 'is-on' : ''}" data-ex-size="${s}">${s === 'all' ? 'Todas las tallas' : s}</button>`).join('')}</div>
            <div class="filters__end">
              <label class="mini-switch"><input type="checkbox" class="switch" data-ex-soon ${ex.soon ? 'checked' : ''}> Próximamente</label>
              <select class="select" data-ex-sort aria-label="Ordenar"><option value="new">Recientes</option><option value="price-asc">Menor precio</option><option value="price-desc">Mayor precio</option></select>
            </div>
          </div>
        </div>
        <div class="grid2" data-ex-results></div>`;
    },

    favoritos() {
      const list = SF.wish.list().map(SF.getProduct).filter(Boolean);
      return `${head(hi(n => `Tus favoritos, ${n}`, 'Favoritos'), list.length ? `${list.length} ${list.length === 1 ? 'prenda guardada' : 'prendas guardadas'}` : '')}
        ${list.length ? `<div class="grid2">${list.map(card).join('')}</div>`
          : empty('heart', 'Aún no guardas nada', 'Toca el corazón en cualquier prenda y aparecerá aquí.', `<button class="btn btn--ghost" data-go="explorar">Explorar prendas</button>`)}`;
    },

    carrito() {
      const lines = SF.cart.detailed(), t = SF.cart.totals();
      if (!lines.length) return `${head(hi(n => `Tu carrito, ${n}`, 'Carrito'))}${empty('cart', 'Tu carrito está vacío', hi(n => `${n}, cuando añadas prendas aparecerán aquí.`, 'Cuando añadas prendas aparecerán aquí.'), `<button class="btn btn--accent" data-go="explorar">Explorar prendas</button>`)}`;
      const pct = t.freeFrom ? Math.min(100, (t.subtotal / t.freeFrom) * 100) : 0;
      // Envío según la zona del cliente (si la tiene guardada); si no, se avisa que depende de la ciudad
      const e = t.envio || {}, rg = SF.envio.rango();
      const envioTxt = e.gratis ? 'Gratis' : e.conocido ? SF.money(t.shipping) : (rg.min === rg.max ? SF.money(rg.min) : `Desde ${SF.money(rg.min)}`);
      return `${head(hi(n => `Tu carrito, ${n}`, 'Carrito'), `${SF.cart.count()} ${SF.cart.count() === 1 ? 'artículo' : 'artículos'}`)}
        <div class="cart-layout">
          <div class="panel">
            ${t.freeFrom ? `<div class="free-ship"><p>${t.missingForFree ? `Te faltan <strong>${SF.money(t.missingForFree)}</strong> para envío gratis` : '¡Tienes <strong>envío gratis</strong>!'}</p><div class="bar"><span style="width:${pct}%"></span></div></div>` : ''}
            ${lines.map(l => `
            <div class="cart-line">
              <a href="producto.html?id=${l.productId}" class="cart-line__img"><img src="${l.product.images[0]}" alt="${esc(l.product.name)}"></a>
              <div class="cart-line__info">
                <a href="producto.html?id=${l.productId}" class="cart-line__name">${esc(l.product.name)}</a>
                <span class="muted">Talla ${esc(l.size)}</span>
                ${lineColor(l)}
                <div class="qty" data-line="${SF.cart.lineKey(l)}"><button data-q="-1" aria-label="Menos">−</button><span>${l.qty}</span>${l.qty >= SF.cart.maxQty(l.productId, l.size) ? `<button data-q="1" aria-label="Más" disabled title="Ya no hay más disponibles en esta talla">+</button>` : '<button data-q="1" aria-label="Más">+</button>'}</div>
              </div>
              <div class="cart-line__end"><strong>${SF.money(l.lineTotal)}</strong><button class="link-btn" data-rm="${SF.cart.lineKey(l)}">Quitar</button></div>
            </div>`).join('')}
          </div>
          <aside class="panel summary">
            <h2>Resumen</h2>
            <div class="sum-row"><span>Subtotal</span><span>${SF.money(t.subtotal)}</span></div>
            ${t.discount ? `<div class="sum-row sum-row--loyal"><span>${SF.isoSVG} Tarjeta SF Club · 60%</span><span>−${SF.money(t.discount)}</span></div>` : ''}
            <div class="sum-row muted"><span>Envío${e.conocido && !e.gratis ? ` <small>a ${esc(e.zona)}</small>` : ''}</span><span>${envioTxt}</span></div>
            <div class="sum-row sum-row--total"><span>Total${e.conocido || e.gratis ? '' : ' <small>sin envío</small>'}</span><span>${SF.money(e.conocido || e.gratis ? t.total : t.total - t.shipping)}</span></div>
            ${!e.conocido && !e.gratis ? '<p class="legal-note envio-nota">El envío depende de tu departamento y ciudad: lo ves exacto al poner tu dirección.</p>' : ''}
            ${SF.comprasActivas() ? `<a class="btn btn--accent btn--block" href="checkout.html">Ir a pagar ${icon.arrow}</a>` : `<div class="cart-pronto"><button class="btn btn--accent btn--block" disabled aria-disabled="true">Comprar · Próximamente</button><p>Por ahora puedes <b>reservar</b> cada prenda desde su ficha. Se paga al reservar con Wompi: sin pago, la prenda no queda reservada.</p></div>`}
            <button class="btn btn--ghost btn--block" data-go="explorar">Seguir explorando</button>
            <button class="pay-strip" data-go="pagos">${icon.card}${icon.bank}${icon.phone}${icon.cash}<span>Ver medios de pago</span></button>
          </aside>
        </div>`;
    },

    pagos() {
      const pend = SF.orders.mine().filter(o => o.status === 'pending_payment');
      const online = !!SF.config.pagosEnLinea;
      // Los mismos medios que se eligen al comprar (SF.PAY_METHODS); cada uno lleva a comprar
      const ICS = { wompi: 'card', contraentrega: 'cash', efectivo: 'bank' };
      const methods = SF.PAY_METHODS.filter(m => !m.hidden).map(m => ({ ic: ICS[m.id] || 'card', t: m.label, d: m.hint + '.', on: !m.soon }));
      const hayCarrito = SF.cart.count() > 0;
      return `${head('Medios de pago', 'Cómo puedes pagar tus pedidos')}
        <div class="pay-layout">
          ${SF.loyaltyCard.html()}
          <div class="methods">
            ${methods.map(m => `<button class="method ${m.on ? '' : 'is-soon'}" ${m.on ? (hayCarrito ? 'data-go-checkout' : 'data-go="explorar"') : `data-soon="${esc(m.t)}"`}><span class="method__ic">${icon[m.ic]}</span><div><b>${m.t}</b><small>${m.d}</small></div><span class="method__go">${m.on ? (hayCarrito ? 'Pagar' : 'Comprar') : 'No disponible'}${m.on ? icon.arrow : ''}</span></button>`).join('')}
          </div>
        </div>
        <div class="notice mt-2">${online ? 'Eliges el medio de pago al <strong>finalizar tu compra</strong>. Con pago en línea pagas al instante en la ventana segura de Wompi; con los demás, tu pedido queda <strong>reservado</strong> y te escribimos para coordinar.' : 'Por ahora tu pedido queda <strong>reservado</strong> y te contactamos para completar el pago.'}</div>
        ${pend.length ? `<section class="sec sec--tight"><div class="sec__head"><h2 class="sec__title">Pendientes de pago</h2></div>
          <div class="panel">${pend.map(o => `<div class="order"><div><strong>${esc(o.number)}</strong> <span class="muted">· ${new Date(o.createdAt).toLocaleDateString('es')}</span><br><span class="muted">${o.items.map(i => `${esc(i.name)} (${esc(SF.detallePrenda(i))}) x${i.qty}`).join(', ')}</span></div><div style="text-align:right"><strong>${SF.money(o.total)}</strong><br><span class="status">Pendiente</span>${online ? `<br><button class="btn btn--accent btn--sm order-pay" data-paynow="${esc(o.number)}">Pagar ahora</button>` : ''}</div></div>`).join('')}</div></section>` : ''}
        <section class="sec sec--tight">
          <div class="sec__head"><h2 class="sec__title">Compra <span class="serif">segura</span></h2></div>
          <div class="trust">
            <div>${icon.shield}<b>Pasarela certificada</b><small>${online ? 'Los pagos en línea los procesa Wompi (Bancolombia).' : 'Los pagos los procesará un proveedor especializado.'}</small></div>
            <div>${icon.card}<b>Sin guardar tarjetas</b><small>SF Urban no ve ni almacena los datos de tu tarjeta.</small></div>
            <div>${icon.truck}<b>Envío con seguimiento</b><small>Te avisamos en cada paso de tu pedido.</small></div>
          </div>
        </section>`;
    },

    perfil() {
      const u = SF.auth.user();
      if (!u) return `
        ${head('Perfil')}
        <div class="welcome panel">
          <div class="avatar-xl">${SF.isoSVG}</div>
          <h2 class="display h-s">Únete al <span class="serif">club</span></h2>
          <p class="muted">Guarda favoritos, sigue tus pedidos y entérate primero de cada drop.</p>
          <div class="welcome__cta"><button class="btn btn--accent" data-auth="register">Crear cuenta</button><button class="btn btn--ghost" data-auth="login">Iniciar sesión</button></div>
          <ul class="perks-list"><li>${icon.box} Seguimiento de pedidos</li><li>${icon.heart} Tus favoritos guardados</li><li>${icon.truck} Direcciones guardadas</li></ul>
        </div>`;
      const tab = ex.ptab || 'pedidos';
      const orders = SF.orders.mine(), a = u.address || {};
      const initials = ((u.name || u.email || '?').trim().split(/\s+/).map(s => s[0]).slice(0, 2).join('') || '?').toUpperCase();
      const statusTxt = { pending_payment: 'Pendiente de pago', paid: 'Pagado · preparando', shipped: 'En camino', delivered: 'Entregado', cancelled: 'Cancelado', refunded: 'Reembolsado' };
      // Guía de rastreo (la registra la tienda al despachar)
      const trackHtml = (o) => {
        const s = o.shippingInfo; if (!s?.guia || !['shipped', 'delivered'].includes(o.status)) return '';
        const c = (SF.config.transportadoras || []).find(x => x.id === s.transportadora_id);
        const url = s.url || c?.url || '';
        return `<div class="order__track"><span class="order__track-lbl">${o.status === 'delivered' ? 'Entregado por' : 'Va en camino con'}</span>
          <span><b>${esc(s.transportadora || c?.name || 'Transportadora')}</b> · guía <b class="order__guia">${esc(s.guia)}</b></span>
          <span class="order__track-btns"><button class="btn btn--ghost btn--sm" data-copy-guia="${esc(s.guia)}">Copiar guía</button>${url ? `<a class="btn btn--accent btn--sm" href="${esc(url)}" target="_blank" rel="noopener">Rastrear</a>` : ''}</span></div>`;
      };
      const panes = {
        pedidos: orders.length ? `<div class="panel">${orders.map(o => `<div class="order"><div><strong>${esc(o.number)}</strong> <span class="muted">· ${new Date(o.createdAt).toLocaleDateString('es')}</span><br><span class="muted">${o.items.map(i => `${esc(i.name)} (${esc(SF.detallePrenda(i))}) x${i.qty}`).join(', ')}</span></div><div style="text-align:right"><strong>${SF.money(o.total)}</strong><br><span class="status">${statusTxt[o.status] || o.status}</span>${o.status === 'pending_payment' && SF.config.pagosEnLinea ? `<br><button class="btn btn--accent btn--sm order-pay" data-paynow="${esc(o.number)}">Pagar ahora</button>` : ''}</div>${trackHtml(o)}</div>`).join('')}</div>`
          : empty('box', 'Sin pedidos todavía', 'Cuando compres, verás aquí el estado de cada pedido.', `<button class="btn btn--ghost" data-go="explorar">Explorar</button>`),
        get reservas() { return reservasPane(); },
        datos: `<div class="panel"><form class="form" data-profile>
            <div class="form-row"><label>Nombres<input name="nombres" autocomplete="given-name" value="${esc(u.nombres || '')}" required></label><label>Apellidos<input name="apellidos" autocomplete="family-name" value="${esc(u.apellidos || '')}" required></label></div>
            <label>Apodo <span class="muted">(cómo te llamamos en la tienda)</span><input name="nickname" maxlength="30" value="${esc(u.nickname || '')}" placeholder="${esc(String(u.nombres || u.name || '').split(' ')[0])}"></label>
            <div class="form-row"><label>Correo<input value="${esc(u.email)}" disabled></label><label>Celular / WhatsApp <span class="muted">(opcional: entregas y avisos si los autorizas)</span><input name="phone" type="tel" inputmode="tel" value="${esc(u.phone || '')}"></label></div>
            <button class="btn btn--accent" style="justify-self:start">Guardar cambios</button></form></div>`,
        privacidad: (() => {
          const hist = SF.consent.history(u.email);
          const label = { terminos: 'Términos y condiciones', privacidad: 'Tratamiento de datos (Privacidad)', marketing: 'Publicidad por correo', mayoria_edad: 'Mayor de 18 años', cookies_analitica: 'Cookies de analítica' };
          const where = { registro: 'Registro', checkout: 'Compra', 'banner-cookies': 'Aviso de cookies', perfil: 'Perfil' };
          return `
          <div class="panel privacy-pane">
            <h2>Tus autorizaciones</h2>
            <label class="set-row"><span><b>Publicidad por correo</b><small>Novedades, lanzamientos y descuentos. Puedes retirarla cuando quieras.</small></span><input type="checkbox" class="switch" data-marketing ${u.marketing ? 'checked' : ''}></label>
            <label class="set-row"><span><b>Avisos por WhatsApp</b><small>Descuentos de Black Friday, lanzamientos y promociones${u.phone ? ` al ${esc(u.phone)}` : ''}. Tú decides: sí o no, y puedes cambiarlo cuando quieras.</small></span><input type="checkbox" class="switch" data-whatsapp ${u.whatsapp ? 'checked' : ''}></label>
            <label class="set-row"><span><b>Cookies de analítica</b><small>Nos ayuda a saber qué prendas interesan más.</small></span><input type="checkbox" class="switch" data-analytics ${SF.consent.cookies.analytics() ? 'checked' : ''}></label>
            <h2 class="mt-2">Registro de consentimientos</h2>
            <p class="legal-note">Cada vez que aceptas o retiras una autorización queda registrada con fecha, hora y versión del documento.</p>
            ${hist.length ? `<div class="consent-table" role="table">${hist.map(h => `
              <div class="consent-row" role="row"><span>${new Date(h.at).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })}</span><span><b>${esc(label[h.purpose] || h.purpose)}</b><small>${esc(h.docVersion)} · ${esc(where[h.form] || h.form)}</small></span><span class="status ${h.granted ? 'status--ok' : ''}">${h.granted ? 'Aceptó' : 'No / retiró'}</span></div>`).join('')}</div>`
              : '<p class="muted">Aún no hay registros en este dispositivo.</p>'}
            <h2 class="mt-2">Tus derechos</h2>
            <p class="legal-note">Puedes conocer, actualizar, rectificar y suprimir tus datos, o revocar tu autorización (Ley 1581 de 2012). <a href="${SF.config.legal.docs.privacidad}#derechos">Cómo ejercerlos</a></p>
            <div class="privacy-actions">
              <button class="btn btn--ghost btn--sm" data-export>Descargar mis datos</button>
              <a class="btn btn--ghost btn--sm" href="mailto:${esc(SF.config.brand.email)}?subject=${encodeURIComponent('Solicitud de datos personales - SF Urban')}">Escribir una solicitud</a>
              <button class="btn btn--ghost btn--sm btn--danger" data-delete-account>Eliminar mi cuenta</button>
            </div>
          </div>`;
        })(),
        direccion: `<div class="panel"><form class="form" data-address>
            <label>Dirección<input name="line1" value="${esc(a.line1 || '')}" autocomplete="address-line1"></label>
            <label>Apartamento, barrio, referencias<input name="line2" value="${esc(a.line2 || '')}" autocomplete="address-line2"></label>
            ${SF.lugar ? SF.lugar.html({ region: a.region, city: a.city }) : `<div class="form-row"><label>Ciudad<input name="city" value="${esc(a.city || '')}" autocomplete="address-level2"></label><label>Departamento / Estado<input name="region" value="${esc(a.region || '')}" autocomplete="address-level1"></label></div>`}
            <button class="btn btn--accent" style="justify-self:start">Guardar dirección</button></form></div>`,
      };
      return `
        <div class="me">
          <label class="me__av ${u.avatar ? 'has-photo' : ''}" title="Cambiar foto de perfil">
            ${u.avatar ? `<img src="${esc(u.avatar)}" alt="Tu foto de perfil">` : esc(initials)}
            <span class="me__av-edit" aria-hidden="true">${icon.camera || '✎'}</span>
            <input type="file" accept="image/*" data-avatar hidden>
            <span class="sr-only">Cambiar foto de perfil</span>
          </label>
          ${u.avatar ? '<button class="link-btn me__av-rm" data-avatar-rm>Quitar foto</button>' : ''}
          <div class="me__txt"><h1 class="display h-s">Hola, <span class="serif nick">${esc(SF.auth.nick() || u.name)}</span></h1><p class="muted">${esc(u.name)} · ${esc(u.email)} · Miembro desde ${new Date(u.createdAt).toLocaleDateString('es', { month: 'long', year: 'numeric' })}</p></div>
          <button class="btn btn--ghost btn--sm" data-logout>${icon.logout} Salir</button>
        </div>
        <div class="me__stats"><div><b>${orders.length}</b><span>Pedidos</span></div><div><b>${SF.wish.list().length}</b><span>Favoritos</span></div><div><b>${SF.cart.count()}</b><span>En carrito</span></div></div>
        <div class="seg" role="tablist">${[['pedidos', 'Pedidos'], ['reservas', 'Reservas'], ['datos', 'Mis datos'], ['direccion', 'Dirección'], ['privacidad', 'Privacidad']].map(([k, l]) => `<button role="tab" class="${tab === k ? 'is-on' : ''}" data-ptab="${k}">${l}</button>`).join('')}</div>
        ${panes[tab]}`;
    },
  };

  /* ---------------- Resultados de Explorar (sin re-pintar el buscador) ---------------- */
  function renderResults() {
    const box = $('[data-ex-results]'); if (!box) return;
    const q = ex.q.trim().toLowerCase();
    let a = active().filter(p =>
      (ex.cat === 'all' || p.category === ex.cat) &&
      (ex.size === 'all' || (p.stock?.[ex.size] > 0)) &&
      (!q || [p.name, p.category, p.drop, p.description, ...(p.colors || []).map(c => c.name)].join(' ').toLowerCase().includes(q)));
    if (ex.sort === 'price-asc') a.sort((x, y) => x.price - y.price);
    if (ex.sort === 'price-desc') a.sort((x, y) => y.price - x.price);
    const s = ex.soon && !q && ex.size === 'all' ? soon().filter(p => ex.cat === 'all' || p.category === ex.cat) : [];
    box.innerHTML = a.length || s.length ? [...a, ...s].map(card).join('')
      : `<div class="empty" style="grid-column:1/-1"><div class="empty__icon">${icon.search}</div><h3>Sin resultados</h3><p>${q ? `No encontramos “${esc(ex.q)}”… todavía.` : 'Prueba con otros filtros.'}</p></div>`;
    const sel = $('[data-ex-sort]'); if (sel) sel.value = ex.sort;
  }

  /* ---------------- Router ---------------- */
  const alias = { tienda: 'explorar', drop: 'inicio', nosotros: 'inicio', club: 'perfil', guardados: 'favoritos', cuenta: 'perfil', pedidos: 'perfil' };
  const current = () => { const h = (location.hash || '#inicio').slice(1); return views[h] ? h : (alias[h] || 'inicio'); };
  let shown = null;
  function render(force) {
    const id = current();
    if (id !== shown) SF.irA ? SF.irA(0, { suave: false }) : scrollTo({ top: 0, behavior: 'instant' });
    const prev = shown;
    view.innerHTML = `<div class="view view--${id}">${views[id]()}</div>`;
    shown = id; SF.setDock(id);
    // Portada: al entrar al Inicio se muestra; si ya se había subido (re-pintado por carrito/sesión) se queda arriba
    if (portada) {
      if (id !== 'inicio') portada.ocultar();
      else if (force && prev === 'inicio' && portada.arriba) $('.view--inicio', view).classList.add('catalogo-listo');
      else if (location.hash === '#catalogo') { portada.mostrar(false); portada.subir(false); }
      else portada.mostrar(prev !== null);
    }
    document.title = (id === 'inicio' ? 'SF Urban — Women & Men Activewear' : `${SF.views.find(v => v.id === id).label} — SF Urban`);
    if (id === 'explorar') renderResults();
    const ins = $('[data-inside]', view);
    if (ins) {
      new IntersectionObserver(([en], io) => { if (en.isIntersecting) { ins.classList.add('is-in'); io.disconnect(); } }, { threshold: .2 }).observe(ins);
      const hi = (i) => $$('[data-f]', ins).forEach(el => el.classList.toggle('is-active', el.dataset.f === String(i)));
      ins.addEventListener('mouseover', (e) => { const t = e.target.closest('[data-f]'); hi(t ? t.dataset.f : -1); });
      ins.addEventListener('mouseleave', () => hi(-1));
    }
    SF.reveal(view);
    if (!force) SF.track('view', { view: id });
  }
  addEventListener('hashchange', () => render());

  /* ---------------- Logo del inicio: se inclina siguiendo el cursor ---------------- */
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
  let tiltRaf = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduced()) return;
    const fig = $('[data-logo3d]', view); if (!fig) return;
    cancelAnimationFrame(tiltRaf);
    tiltRaf = requestAnimationFrame(() => {
      const r = fig.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)));
      const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)));
      fig.style.setProperty('--ry', (x * 18).toFixed(2) + 'deg');
      fig.style.setProperty('--rx', (-y * 14).toFixed(2) + 'deg');
    });
  }, { passive: true });

  // Catálogo: filtrar sin recargar (las prendas que quedan entran suave)
  // Botón "Filtros": abre y cierra el menú de categorías
  // Encabezado de la tablita de categorías: volver y cerrar
  function catTop() {
    return `<div class="cat-menu__top"><button type="button" class="cat-menu__x" data-cat-cerrar aria-label="Volver"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg></button><strong>Categorías</strong><button type="button" class="cat-menu__x" data-cat-cerrar aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`;
  }
  const menuCat = (abrir) => {
    const barra = $('[data-cat-barra]', view); if (!barra) return;
    const btn = $('[data-cat-abrir]', barra), menu = $('[data-cat-menu]', barra);
    const on = abrir ?? !barra.classList.contains('is-open');
    barra.classList.toggle('is-open', on);
    btn.setAttribute('aria-expanded', on);
    menu.inert = !on;
    document.documentElement.classList.toggle('cat-abierta', on);
    document.documentElement.classList.toggle('no-scroll', on);
    if (on) $('.cat-op.is-on', menu)?.focus({ preventScroll: true });
  };
  view.addEventListener('click', (e) => {
    if (e.target.closest('[data-cat-abrir]')) menuCat();
    else if (e.target.closest('[data-cat-cerrar]')) { menuCat(false); $('[data-cat-abrir]', view)?.focus({ preventScroll: true }); }
    else if (e.target.closest('[data-cat-menu] [data-ex-cat]')) {     // Explorar: al elegir, la tablita se cierra y se ve la elección
      const b = e.target.closest('[data-ex-cat]'), sel = $('[data-cat-sel]', view);
      if (sel) { sel.textContent = b.querySelector('span').textContent; sel.hidden = b.dataset.exCat === 'all'; }
      setTimeout(() => menuCat(false), 120);
    }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-cat-barra]')) menuCat(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const barra = $('[data-cat-barra].is-open', view); if (!barra) return;
    menuCat(false); $('[data-cat-abrir]', barra)?.focus();
  });

  view.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat-f]'); if (!b) return;
    menuCat(false);
    if (b.dataset.catF === catF) return;
    catF = b.dataset.catF;
    const sel = $('[data-cat-sel]', view);
    if (sel) { sel.textContent = FILTROS.find(x => x.id === catF).t; sel.hidden = catF === 'todo'; }
    $$('[data-cat-f]', view).forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
    let n = 0, i = 0;
    $$('[data-cat-grid] > .pcard', view).forEach(c => {
      const ok = c.dataset.f.split(' ').includes(catF);
      c.hidden = !ok; c.classList.remove('pcard--filtro');
      if (ok) { n++; c.style.setProperty('--fi', i++); void c.offsetWidth; c.classList.add('pcard--filtro'); }
    });
    const cnt = $('[data-cat-count]', view); if (cnt) cnt.textContent = `${n} ${n === 1 ? 'prenda' : 'prendas'}`;
    const nada = $('[data-cat-nada]', view); if (nada) nada.hidden = !!n;
    SF.track?.('catalogo_filtro', { filtro: catF });
  });  // "Ver catálogo": baja suave al catálogo (sin cambiar de vista)
  view.addEventListener('click', (e) => {
    if (!e.target.closest('[data-to-catalog]')) return;
    e.preventDefault();
    const cat = $('#catalogo', view); if (cat) SF.irA ? SF.irA(cat) : cat.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------------- Interacciones ---------------- */
  // Pagar en línea un pedido que quedó pendiente
  view.addEventListener('click', async (e) => {
    if (e.target.closest('[data-go-checkout]')) { location.href = 'checkout.html'; return; }
    const cg = e.target.closest('[data-copy-guia]');
    if (cg) { try { await navigator.clipboard.writeText(cg.dataset.copyGuia); cg.textContent = 'Copiada'; setTimeout(() => { cg.textContent = 'Copiar guía'; }, 1800); } catch { SF.toast?.('Guía: ' + cg.dataset.copyGuia); } return; }
    const rp = e.target.closest('[data-res-pagar]');
    if (rp) { const u = SF.auth.user(); if (!u) return; rp.disabled = true; const tx = rp.textContent; rp.textContent = 'Abriendo el pago…'; try { await SF.payReserva(rp.dataset.resPagar, u.email); } catch (ex2) { rp.disabled = false; rp.textContent = tx; SF.toast(ex2.message, 'err'); } return; }
    const b = e.target.closest('[data-paynow]'); if (!b) return;
    const u = SF.auth.user(); if (!u) return;
    b.disabled = true; const txt = b.textContent; b.textContent = 'Abriendo el pago…';
    const o = SF.orders.mine().find(x => x.number === b.dataset.paynow);
    try { await SF.payOnline(b.dataset.paynow, o?.customer?.email || u.email); }
    catch (ex) { b.disabled = false; b.textContent = txt; SF.toast(ex.message, 'err'); }
  });
  view.addEventListener('click', (e) => {
    const t = e.target.closest('[data-go],[data-cat-go],[data-ex-cat],[data-ex-size],[data-notify],[data-auth],[data-ptab],[data-export],[data-delete-account]');
    if (!t) return;
    if (t.matches('[data-export]')) {
      const data = SF.auth.exportData(); if (!data) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = `mis-datos-sfurban-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    if (t.matches('[data-delete-account]')) {
      if (!confirm('¿Eliminar tu cuenta? Se borran tus datos, pedidos y favoritos de este dispositivo y retiras tu autorización. No se puede deshacer.')) return;
      SF.auth.deleteAccount().then(() => { SF.toast('Tu cuenta fue eliminada'); SF.goView('inicio'); });
      return;
    }
    if (t.matches('[data-go]')) SF.goView(t.dataset.go);
    else if (t.matches('[data-cat-go]')) { ex.cat = t.dataset.catGo; SF.goView('explorar'); }
    else if (t.matches('[data-ex-cat]')) { ex.cat = t.dataset.exCat; $$('[data-ex-cat]').forEach(b => b.classList.toggle('is-on', b === t)); renderResults(); SF.track('filter', { category: ex.cat }); }
    else if (t.matches('[data-ex-size]')) { ex.size = t.dataset.exSize; $$('[data-ex-size]').forEach(b => b.classList.toggle('is-on', b === t)); renderResults(); }
    else if (t.matches('[data-auth]')) SF.openAuth(t.dataset.auth);
    else if (t.matches('[data-ptab]')) { ex.ptab = t.dataset.ptab; if (ex.ptab === 'reservas') misRes.list = null; render(true); }
    else if (t.matches('[data-notify]')) {
      const u = SF.auth.user();
      if (!u) { SF.openAuth('register'); SF.toast('Crea tu cuenta y te avisamos cuando llegue', 'info'); return; }
      if (!SF.db.where('notify', x => x.userId === u.id && x.productId === t.dataset.notify).length) SF.db.insert('notify', { userId: u.id, productId: t.dataset.notify });
      t.textContent = 'Te avisaremos'; t.disabled = true; SF.track('notify_me', { productId: t.dataset.notify });
    }
  });
  let qTimer;
  view.addEventListener('input', (e) => {
    if (e.target.matches('[data-ex-q]')) { ex.q = e.target.value; renderResults(); clearTimeout(qTimer); qTimer = setTimeout(() => ex.q && SF.track('search', { q: ex.q }), 800); }
  });
  view.addEventListener('change', (e) => {
    if (e.target.matches('[data-ex-sort]')) { ex.sort = e.target.value; renderResults(); }
    if (e.target.matches('[data-ex-soon]')) { ex.soon = e.target.checked; renderResults(); }
    if (e.target.matches('[data-marketing]')) SF.auth.setMarketing(e.target.checked).then(() => SF.toast(e.target.checked ? 'Autorizaste recibir novedades' : 'Ya no te enviaremos publicidad', 'info'));
    if (e.target.matches('[data-whatsapp]')) {
      const on = e.target.checked, u = SF.auth.user();
      if (on && !SF.auth.cleanPhone(u.phone)) {
        e.target.checked = false; ex.ptab = 'datos'; render(true);
        SF.toast('Primero escribe tu número de WhatsApp en "Celular" y guarda; luego activa los avisos.', 'info');
        setTimeout(() => $('[data-profile] [name="phone"]')?.focus(), 100);
        return;
      }
      SF.auth.setWhatsapp(on, u.phone).then(() => SF.toast(on ? 'Listo: te avisaremos por WhatsApp' : 'Ya no te enviaremos avisos por WhatsApp', 'info'))
        .catch(ex => { e.target.checked = !on; SF.toast(ex.message, 'err'); });
    }
    if (e.target.matches('[data-avatar]') && e.target.files[0]) {
      SF.toast('Subiendo tu foto…', 'info');
      SF.auth.uploadAvatar(e.target.files[0]).then(() => SF.toast('Foto de perfil actualizada')).catch(ex => SF.toast(ex.message, 'err'));
    }
    if (e.target.matches('[data-analytics]')) SF.consent.cookies.set(e.target.checked, 'interruptor en el perfil').then(() => { SF.toast('Preferencia de cookies actualizada', 'info'); render(true); });
  });
  view.addEventListener('submit', (e) => {
    const f = e.target; e.preventDefault();
    if (f.matches('[data-profile]')) {
      const nombres = f.nombres.value.trim(), apellidos = f.apellidos.value.trim();
      if (nombres.length < 2 || apellidos.length < 2) { SF.toast('Escribe tus nombres y tus apellidos.', 'err'); (nombres.length < 2 ? f.nombres : f.apellidos).focus(); return; }
      SF.auth.updateProfile({ nombres, apellidos, phone: f.phone.value });
      SF.auth.setNickname(f.nickname.value).then(() => SF.toast(`Datos guardados. ${SF.auth.nick() ? '¡Listo, ' + SF.auth.nick() + '!' : ''}`)).catch(ex => SF.toast(ex.message, 'err'));
    }
    if (f.matches('[data-address]')) {
      const mal = SF.lugar?.revisar(f);
      if (mal && (f.region.value || f.city.value || mal.el.value.trim())) { SF.toast(mal.msg, 'err'); mal.el.focus(); return; }
      SF.auth.updateProfile({ address: { line1: f.line1.value, line2: f.line2.value, city: f.city.value, region: f.region.value } }); SF.toast('Dirección guardada');
    }
  });

  // Mantener las vistas al día cuando cambian carrito, favoritos o sesión
  SF.cart.onChange(() => { if (['carrito', 'favoritos', 'perfil'].includes(shown)) render(true); else $$('[data-wish]', view).forEach(b => b.classList.toggle('is-on', SF.wish.has(b.dataset.wish))); });
  SF.auth.onChange(() => { if (['perfil', 'pagos', 'inicio', 'carrito', 'favoritos', 'explorar'].includes(shown)) render(true); });
  view.addEventListener('click', (e) => {
    if (!e.target.closest('[data-avatar-rm]')) return;
    SF.auth.removeAvatar().then(() => SF.toast('Foto quitada')).catch(ex => SF.toast(ex.message, 'err'));
  });
  // El inventario cambió en la base de datos (desde el panel privado) → se vuelve a pintar
  // Los admins cambiaron medios de pago o modo noche: se actualiza la vista de Pagos
  addEventListener('sf:ajustes', () => { if (['pagos', 'carrito'].includes(shown)) render(true); });
  addEventListener('sf:catalog', () => {
    const q = $('[data-ex-q]'), had = q && document.activeElement === q;
    if (shown === 'explorar' && $('[data-ex-results]')) renderResults(); else render(true);
    if (had) q.focus();
  });

  render();
})();
