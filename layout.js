/* =========================================================
   Layout compartido (todas las páginas)
   - Header: ajustes (engranaje) a la izquierda · logo a la derecha.
   - Barra flotante "liquid glass": Inicio · Explorar · Favoritos ·
     Carrito · Pagos · Perfil  (vistas en index.html#<vista>).
   - Panel de ajustes, modal de cuenta, toasts, chat.
   ========================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  SF.$ = $; SF.$$ = $$;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  SF.esc = esc;

  /* ---------- Íconos (trazo 1.8, esquinas redondeadas, estilo de la marca) ---------- */
  const I = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
  const icon = {
    home: I('<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5"/>'),
    search: I('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.6-4.6"/>'),
    heart: I('<path d="M12 20s-7.5-4.6-7.5-10.4A4.1 4.1 0 0 1 12 7.3a4.1 4.1 0 0 1 7.5 2.3C19.5 15.4 12 20 12 20z"/>'),
    cart: I('<path d="M2.5 4h2.6l2.3 11h10.3l2.1-7.6H6.3"/><circle cx="9.5" cy="19.3" r="1.4"/><circle cx="16.8" cy="19.3" r="1.4"/>'),
    card: I('<rect x="2.8" y="5.2" width="18.4" height="13.6" rx="2.6"/><path d="M2.8 9.6h18.4"/><path d="M6.5 14.8h4"/>'),
    user: I('<circle cx="12" cy="7.6" r="3.6"/><path d="M4.8 20.2c.9-4 3.7-6.4 7.2-6.4s6.3 2.4 7.2 6.4"/>'),
    gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
    bag: I('<path d="M5 8h14l-1 13H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
    close: I('<path d="M6 6l12 12M18 6 6 18"/>'),
    chat: I('<path d="M4 5h16v11H9l-5 4V5z"/>'),
    arrow: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    back: I('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    share: I('<path d="M21 4 10 14M21 4l-6.5 16-3.5-6.5L4.5 10z"/>'),
    bookmark: I('<path d="M6 4h12v16l-6-4.5L6 20z"/>'),
    soundOn: I('<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
    soundOff: I('<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="m17 9.5 5 5M22 9.5l-5 5"/>'),
    truck: I('<path d="M2.5 6h11v10h-11z"/><path d="M13.5 9.5h4l3 3.2V16h-7"/><circle cx="6.5" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>'),
    shield: I('<path d="M12 3.5 19 6v5.5c0 4.4-3 7.8-7 9-4-1.2-7-4.6-7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>'),
    bank: I('<path d="M3.5 9 12 4l8.5 5"/><path d="M5 9.5V17M9.7 9.5V17M14.3 9.5V17M19 9.5V17"/><path d="M3.5 19.5h17"/>'),
    phone: I('<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.4"/><path d="M10.5 17.8h3"/>'),
    cash: I('<rect x="2.8" y="6.5" width="18.4" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>'),
    box: I('<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>'),
    pin: I('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
    logout: I('<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 16l-4-4 4-4M6 12h10"/>'),
    filter: I('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  };
  SF.icon = icon;

  /* ---------- Logo oficial (manual de marca 2026): la bolsa en línea fina + «SF URBAN» ----------
     Isotipo: bolsa de compras de un solo trazo con las asas en rizo (toma el color del texto). */
  SF.isoSVG = `<svg class="brand__iso" viewBox="0 0 46 60" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 21h28v35H5z"/><path d="M33 21l7 2.6v31.2L33 56"/><path d="M14 21.5v-6.5a5 5 0 0 1 10 0v6.5"/><circle cx="14" cy="22.6" r="1.6"/><circle cx="24" cy="22.6" r="1.6"/></svg>`;
  SF.brandMark = (cls = '') => `<span class="brand ${cls}">${SF.isoSVG}<span class="brand__rule" aria-hidden="true"></span><span class="brand__text"><span class="brand__name">SF URBAN</span><span class="brand__desc">Women &amp; Men · Activewear</span></span></span>`;
  SF.logo = `<a href="index.html#inicio" class="logo" aria-label="SF Urban, inicio" data-header-logo>${SF.brandMark()}</a>`;

  /* ---------- Navegación entre vistas ---------- */
  SF.views = [
    { id: 'inicio', label: 'Inicio', icon: 'home' },
    { id: 'explorar', label: 'Explorar', icon: 'search' },
    { id: 'favoritos', label: 'Favoritos', icon: 'heart' },
    { id: 'carrito', label: 'Carrito', icon: 'cart' },
    { id: 'pagos', label: 'Pagos', icon: 'card' },
    { id: 'perfil', label: 'Perfil', icon: 'user' },
  ];
  const isHome = () => document.body.dataset.page === 'home';
  SF.goView = (id) => { if (isHome()) { if (location.hash !== '#' + id) location.hash = id; else dispatchEvent(new HashChangeEvent('hashchange')); } else location.href = 'index.html#' + id; };

  function header() {
    return `
    <header class="site-header" id="siteHeader">
      <div class="site-header__inner">
        <div class="header-left">
          ${SF.config.bienvenida?.enabled || SF.disenoPortada ? `<button class="back-btn" data-welcome-back aria-label="Volver al apartado anterior" title="Volver"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg></button>` : ''}
          <button class="gear-btn" data-settings aria-label="Ajustes" aria-expanded="false" aria-controls="settingsPanel">${icon.gear}</button>
          <button class="chat-btn" data-chat aria-label="Asistente de SF Urban">${icon.chat}<span>Asistente</span></button>
        </div>
        ${SF.logo}
      </div>
    </header>`;
  }

  function dock() {
    return `
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <filter id="sf-glass" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.04" numOctaves="2" seed="4" result="noise"/>
        <feGaussianBlur in="noise" stdDeviation="2.5" result="soft"/>
        <feDisplacementMap in="SourceGraphic" in2="soft" scale="42" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </svg>
    <nav class="dock" aria-label="Navegación principal" data-dock>
      <span class="dock__pill" data-dock-pill aria-hidden="true"></span>
      ${SF.views.map((v, i) => `
        <a class="dock__item" style="--i:${i}" href="index.html#${v.id}" data-dock-item="${v.id}" aria-label="${v.label}">
          <span class="dock__ico">${icon[v.icon]}${v.id === 'carrito' ? '<span class="badge" data-cart-count hidden>0</span>' : ''}${v.id === 'favoritos' ? '<span class="badge badge--soft" data-wish-count hidden>0</span>' : ''}${v.id === 'perfil' ? '<span class="dot" data-user-dot hidden></span>' : ''}</span>
          <span class="dock__lbl">${v.label}</span>
        </a>`).join('')}
    </nav>
    <button class="dock-handle" type="button" data-dock-handle aria-label="Mostrar el menú" aria-expanded="true" tabindex="-1">
      <span class="dock-handle__lines" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="badge" data-cart-count hidden>0</span>
    </button>`;
  }

  /* ---------- Barra que se esconde al bajar ----------
     Al deslizar hacia abajo la barra se va hacia la derecha y queda una pestaña con tres
     líneas. Tocándola (o volviendo arriba del todo) la barra regresa. */
  function autoHideDock() {
    // OJO: "nav.dock" y no "[data-dock]": el <body> también tiene data-dock (apartado activo) y,
    // si se tomara el body, al bajar quedaba TODA la página bloqueada (inert) y nada se podía tocar.
    const root = document.documentElement, dockEl = $('nav.dock'), handle = $('[data-dock-handle]');
    if (!dockEl || !handle) return;
    let lastY = scrollY, travel = 0, hidden = false, ticking = false;
    const set = (h, why) => {
      if (h === hidden) return; hidden = h; travel = 0;
      root.classList.toggle('dock-hidden', h);
      handle.setAttribute('aria-expanded', String(!h));
      handle.tabIndex = h ? 0 : -1;
      dockEl.toggleAttribute('inert', h);
      clearTimeout(set.t); dockEl.classList.toggle('is-returning', !h);
      if (!h) set.t = setTimeout(() => dockEl.classList.remove('is-returning'), 900); // las opciones entran en cascada
      // Mientras vuelve, no recibe toques (un doble toque en las líneas no cambia de apartado sin querer)
      clearTimeout(set.p); dockEl.style.pointerEvents = 'none';
      if (!h) set.p = setTimeout(() => { dockEl.style.pointerEvents = ''; }, 550);
      if (!h && why === 'handle') { handle.classList.remove('is-pressed'); void handle.offsetWidth; handle.classList.add('is-pressed'); }
    };
    SF.dockShow = () => set(false, 'code');
    const onScroll = () => {
      ticking = false;
      const y = scrollY, dy = y - lastY; lastY = y;
      if (y < 90) return set(false, 'top');                       // arriba del todo: siempre visible
      if (SF.disenoMaison) return set(false, 'top'); // maison: el menú vive arriba, en el encabezado (computador y celular)
      if (document.querySelector('.is-open[data-scrim], .drawer.is-open, .chat-panel.is-open')) return;
      travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy; // distancia seguida en la misma dirección
      if (!hidden && travel > 36) set(true, 'scroll');              // bajó un poco: se esconde
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    handle.addEventListener('click', () => { set(false, 'handle'); setTimeout(() => dockEl.querySelector('.is-on, .dock__item')?.focus({ preventScroll: true }), 50); });
    // Al cambiar de apartado, la barra vuelve
    addEventListener('hashchange', () => set(false, 'nav'));
  }

  function footer() {
    const b = SF.config.brand, L = SF.config.legal;
    return `
    <footer class="site-footer">
      ${SF.isoSVG}
      <p class="serif">${esc(b.motto)}</p>
      <nav class="footer-legal" aria-label="Información legal">
        <a href="${L.docs.terminos}">Términos y condiciones</a>
        <a href="${L.docs.privacidad}">Política de privacidad</a>
        <a href="${L.docs.cookies}">Política de cookies</a>
        <a href="${L.docs.reembolsos}">Condiciones de compra</a>
        <button type="button" data-cookie-settings>Preferencias de cookies</button>
        ${SF.whatsappUrl() ? `<a href="${SF.whatsappUrl()}" target="_blank" rel="noopener" data-wa>WhatsApp</a>` : ''}
        ${/^https:\/\/(www\.)?instagram\.com\//.test(b.instagram || '') ? `<a href="${esc(b.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}
      </nav>
      <details class="footer-id">
        <summary>Datos del vendedor</summary>
        <p>Responsables: ${esc(L.responsable)} · ${esc(L.documento)}<br>
          ${esc(L.direccion)}, ${esc(L.ciudad)} · Tel. ${esc(L.telefono)} · ${esc(b.email)}</p>
      </details>
      <p class="footer-sic">Si tienes una queja y no la resolvemos, puedes acudir a la <a href="https://www.sic.gov.co" target="_blank" rel="noopener">Superintendencia de Industria y Comercio (SIC)</a>.</p>
      <p>© ${new Date().getFullYear()} ${esc(b.name)}</p>
    </footer>`;
  }

  /* ---------- Banner de cookies (consentimiento previo, rechazar tan fácil como aceptar) ---------- */
  function cookieBanner() {
    return `
    <div class="cookie-banner" data-cookie-banner hidden role="dialog" aria-live="polite" aria-label="Cookies y almacenamiento">
      <div class="cookie-banner__txt">
        <strong>Tu privacidad</strong>
        <p>Usamos almacenamiento <b>necesario</b> para que la tienda funcione (carrito, sesión, preferencias). Con tu permiso, también <b>analítica propia</b> para saber qué prendas interesan más. No usamos publicidad ni rastreo de terceros. <a href="${SF.config.legal.docs.cookies}">Política de cookies</a></p>
      </div>
      <div class="cookie-banner__actions">
        <button class="btn btn--ghost btn--sm" data-cookie-choice="reject">Solo necesarias</button>
        <button class="btn btn--ghost btn--sm" data-cookie-settings>Configurar</button>
        <button class="btn btn--accent btn--sm" data-cookie-choice="accept">Aceptar todas</button>
      </div>
    </div>
    <div class="modal" id="cookieModal" role="dialog" aria-modal="true" aria-labelledby="cookieTitle" aria-hidden="true">
      <div class="modal__card modal__card--narrow">
        <button class="icon-btn modal__x" data-cookie-close aria-label="Cerrar">${icon.close}</button>
        <div class="auth-main">
          <h3 id="cookieTitle" class="cookie-title">Preferencias de cookies</h3>
          <label class="set-row"><span><b>Necesarias</b><small>Carrito, sesión, favoritos, preferencias de la web y este mismo aviso. Siempre activas.</small></span><input type="checkbox" class="switch" checked disabled></label>
          <label class="set-row"><span><b>Analítica propia</b><small>Páginas y prendas vistas, búsquedas y uso del chat, para mejorar la tienda. No se comparte con terceros.</small></span><input type="checkbox" class="switch" data-cookie-analytics></label>
          <div class="cookie-modal__actions">
            <button class="btn btn--ghost btn--sm" data-cookie-choice="reject">Rechazar opcionales</button>
            <button class="btn btn--accent btn--sm" data-cookie-save>Guardar mi elección</button>
          </div>
          <p class="legal-note">Puedes cambiar esto cuando quieras desde el pie de página o en Ajustes. <a href="${SF.config.legal.docs.cookies}">Más información</a></p>
        </div>
      </div>
    </div>`;
  }
  function showCookieBanner(show) { const b = $('[data-cookie-banner]'); if (b) b.hidden = !show; }
  function openCookieModal() {
    const m = $('#cookieModal'); $('[data-cookie-analytics]', m).checked = SF.consent.cookies.analytics();
    closeSettings(); m.classList.add('is-open'); m.setAttribute('aria-hidden', 'false'); showScrim();
  }
  function closeCookieModal() { const m = $('#cookieModal'); if (!m.classList.contains('is-open')) return; m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); hideScrim(); }
  async function chooseCookies(analytics, method) {
    await SF.consent.cookies.set(analytics, method);
    showCookieBanner(false); closeCookieModal();
    SF.toast(analytics ? 'Preferencias guardadas: analítica activada' : 'Preferencias guardadas: solo lo necesario', 'info');
  }

  /* ---------- Panel de ajustes ---------- */
  const pref = {
    get: (k, d) => SF.db.kv.get('pref:' + k, d),
    set: (k, v) => SF.db.kv.set('pref:' + k, v),
  };
  SF.pref = pref;
  const toggle = (key, def, label, hint) => `
    <label class="set-row"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span>
      <input type="checkbox" class="switch" data-pref="${key}" ${pref.get(key, def) ? 'checked' : ''}></label>`;
  // "Escribir un correo": abre el correo ya dirigido a SF Urban (Gmail, Outlook o la app del teléfono)
  function mailLinks() {
    const to = SF.config.brand.email, su = 'Consulta para SF Urban';
    const u = SF.auth?.user?.(), body = `Hola, equipo SF Urban:\n\n\n\n${u?.name ? `— ${u.name}` : ''}`;
    const q = (o) => Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    return [
      { label: 'Gmail', web: true, href: `https://mail.google.com/mail/?view=cm&fs=1&${q({ to, su, body })}` },
      { label: 'Outlook', web: true, href: `https://outlook.live.com/mail/0/deeplink/compose?${q({ to, subject: su, body })}` },
      { label: 'App de correo', web: false, href: `mailto:${to}?${q({ subject: su, body })}` },
    ];
  }
  function settingsHTML() {
    const u = SF.auth.user();
    return `
      <div class="settings__head"><h2>Ajustes</h2><button class="icon-btn" data-settings-close aria-label="Cerrar">${icon.close}</button></div>
      <div class="settings__body">
        <section><h3>Intro de bienvenida</h3>
          ${toggle('introOn', true, 'Mostrar al entrar', 'Una vez por visita')}
          ${toggle('introSound', true, 'Con sonido', 'El navegador pedirá un toque para activarlo')}
          <a class="set-row set-row--link" href="index.html?intro=1"><b>Ver la intro ahora</b>${icon.arrow}</a>
        </section>
        <section><h3>Experiencia</h3>
          ${toggle('reduceMotion', false, 'Reducir animaciones', 'Menos movimiento en la página')}
          ${toggle('uiSound', true, 'Sonidos de la interfaz', 'Por ejemplo, al abrir tu tarjeta SF Club')}
        </section>
        <section><h3>Cuenta</h3>
          <a class="set-row set-row--link" href="index.html#perfil" data-settings-close><b>${u ? 'Mi perfil' : 'Iniciar sesión o registrarme'}</b>${icon.arrow}</a>
          <a class="set-row set-row--link" href="index.html#pagos" data-settings-close><b>Medios de pago</b>${icon.arrow}</a>
          ${u ? `<button class="set-row set-row--link" data-logout><b>Cerrar sesión</b>${icon.logout}</button>` : ''}
        </section>
        <section><h3>Ayuda</h3>
          <button class="set-row set-row--link" data-chat><b>Chatear con nosotros</b>${icon.chat}</button>
          <button class="set-row set-row--link" data-mail-toggle aria-expanded="false"><b>Escribir un correo</b>${icon.arrow}</button>
          <div class="mailpick" data-mailpick hidden>
            <p class="mailpick__to">Para: <b>${esc(SF.config.brand.email)}</b></p>
            <div class="mailpick__opts">${mailLinks().map(m => `<a class="mailpick__opt" href="${esc(m.href)}" ${m.web ? 'target="_blank" rel="noopener"' : ''}>${m.label}</a>`).join('')}
              <button class="mailpick__opt" data-mail-copy>Copiar correo</button></div>
          </div>
          <button class="set-row set-row--link" data-soon="Guía de tallas"><b>Guía de tallas</b>${icon.arrow}</button>
        </section>
        <section><h3>Privacidad</h3>
          <button class="set-row set-row--link set-row--danger" data-wipe><b>Borrar mis datos de este dispositivo</b>${icon.close}</button>
          <button class="set-row set-row--link" data-cookie-settings><b>Preferencias de cookies</b>${icon.arrow}</button>
          <a class="set-row set-row--link" href="${SF.config.legal.docs.privacidad}"><b>Política de privacidad</b>${icon.arrow}</a>
          <a class="set-row set-row--link" href="${SF.config.legal.docs.terminos}"><b>Términos y condiciones</b>${icon.arrow}</a>
          <a class="set-row set-row--link" href="${SF.config.legal.docs.reembolsos}"><b>Condiciones de compra</b>${icon.arrow}</a>
        </section>
        <p class="settings__foot">${SF.isoSVG}<span>SF Urban · v0.3</span></p>
      </div>`;
  }
  function openSettings() {
    const p = $('#settingsPanel'); p.innerHTML = settingsHTML();
    // Diseño "portada": fondo de seda ónix y vino que contrasta con la tienda clara
    if (SF.disenoPortada && SF.seda) {
      if (!p._seda) {
        p._fondo = document.createElement('div'); p._fondo.className = 'settings__seda'; p._fondo.setAttribute('aria-hidden', 'true');
        p._fondo.innerHTML = '<canvas></canvas><span class="seda-grano"></span>';
        p.prepend(p._fondo); p._seda = SF.seda(p._fondo.querySelector('canvas'), 'ajustes');
      } else p.prepend(p._fondo);
      p._seda.start(); setTimeout(() => p._seda.draw(), 30);
    }
    p.classList.add('is-open'); p.setAttribute('aria-hidden', 'false');
    $('[data-settings]').setAttribute('aria-expanded', 'true'); $('[data-settings]').classList.add('is-on');
    showScrim(); setTimeout(() => $('[data-settings-close]', p)?.focus(), 50);
  }
  function closeSettings() {
    const p = $('#settingsPanel'); if (!p.classList.contains('is-open')) return;
    p.classList.remove('is-open'); p.setAttribute('aria-hidden', 'true');
    if (p._seda) setTimeout(() => { if (!p.classList.contains('is-open')) p._seda.stop(); }, 600);
    $('[data-settings]').setAttribute('aria-expanded', 'false'); $('[data-settings]').classList.remove('is-on');
    hideScrim();
  }
  SF.applyPrefs = () => document.documentElement.classList.toggle('reduce-motion', !!pref.get('reduceMotion', false));

  /** Casillas legales obligatorias, separadas y SIN marcar, cada una con su enlace. */
  const GOOGLE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3a7.2 7.2 0 0 1-10.8-3.8h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8z"/></svg>';
  const FB_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#fff" d="M15.1 15.5l.5-3.5h-3.3V9.8c0-.9.5-1.8 1.9-1.8h1.5V5.1s-1.4-.2-2.7-.2c-2.7 0-4.5 1.7-4.5 4.7V12H5.6v3.5h2.9V24h3.8v-8.5h2.8z"/></svg>';

  function legalChecks() {
    return `
      ${SF.consent.checkbox('terminos', { linkText: 'Términos y condiciones' })}
      ${SF.consent.checkbox('privacidad', { linkText: 'Política de privacidad' })}
      ${SF.consent.checkbox('mayoria_edad')}`;
  }
  SF.legalChecks = legalChecks;

  function overlays() {
    return `
    <div class="scrim" data-scrim hidden></div>
    <aside class="settings" id="settingsPanel" aria-label="Ajustes" aria-hidden="true"></aside>

    <div class="modal" id="authModal" role="dialog" aria-modal="true" aria-labelledby="authTitle" aria-hidden="true">
      <div class="modal__card">
        <button class="icon-btn modal__x" data-close aria-label="Cerrar">${icon.close}</button>
        <div class="auth-side" aria-hidden="true">${SF.isoSVG}<div class="auth-side__txt">Únete al <em>club</em></div><p>Acceso anticipado a cada drop, favoritos y seguimiento de pedidos.</p></div>
        <div class="auth-main">
          <div class="tabs" role="tablist">
            <button role="tab" class="tab is-active" data-auth-tab="login">Iniciar sesión</button>
            <button role="tab" class="tab" data-auth-tab="register">Crear cuenta</button>
          </div>
          <h3 id="authTitle" class="sr-only">Cuenta</h3>
          <div class="social-auth" data-social-auth>
            <div class="gsi-slot" data-gsi hidden></div>
            <button type="button" class="social-btn social-btn--google" data-oauth="google">${GOOGLE_SVG}<span>Continuar con Google</span></button>
            <button type="button" class="social-btn social-btn--facebook" data-oauth="facebook">${FB_SVG}<span>Continuar con Facebook</span></button>
            <div class="social-auth__or"><span>o con tu correo</span></div>
          </div>
          <form class="form" data-auth-form="login" novalidate>
            <label>Correo<input name="email" type="email" autocomplete="email" required></label>
            <label>Contraseña<input name="password" type="password" autocomplete="current-password" required></label>
            <button type="button" class="link-btn" data-auth-tab="reset">¿Olvidaste tu contraseña?</button>
            <p class="form-error" data-error></p>
            <button class="btn btn--accent btn--block" type="submit">Entrar</button>
          </form>
          <form class="form" data-auth-form="register" novalidate hidden>
            <div class="form-row"><label>Nombres<input name="nombres" autocomplete="given-name" required></label><label>Apellidos<input name="apellidos" autocomplete="family-name" required></label></div>
            <label>Celular<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="Ej. 300 123 4567" required></label>
            <label>Correo<input name="email" type="email" autocomplete="email" required></label>
            <label>Contraseña<input name="password" type="password" autocomplete="new-password" minlength="8" required><small class="muted">Mínimo 8 caracteres.</small></label>
            ${legalChecks()}
            ${SF.consent.checkbox('marketing', { required: false })}
            <p class="legal-note">Tu celular sirve para avisos sobre tus pedidos y tu cuenta. La dirección se pide al comprar. <a href="${SF.config.legal.docs.privacidad}" target="_blank" rel="noopener">¿Cómo usamos tus datos?</a></p>
            <p class="form-error" data-error></p>
            <button class="btn btn--accent btn--block" type="submit">Crear cuenta</button>
          </form>
          <form class="form" data-auth-form="reset" novalidate hidden>
            <p class="muted">Te enviaremos un enlace para restablecerla.</p>
            <label>Correo<input name="email" type="email" required></label>
            <p class="form-error" data-error></p>
            <button class="btn btn--accent btn--block" type="submit">Enviar enlace</button>
            <button type="button" class="link-btn" data-auth-tab="login">← Volver</button>
          </form>
          <form class="form" data-auth-form="newpass" novalidate hidden>
            <p class="muted">Escribe tu nueva contraseña.</p>
            <label>Nueva contraseña<input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
            <p class="form-error" data-error></p>
            <button class="btn btn--accent btn--block" type="submit">Guardar contraseña</button>
          </form>
        </div>
      </div>
    </div>

    <div class="toasts" aria-live="polite" data-toasts></div>
    ${cookieBanner()}

    ${SF.chat ? SF.chat.markup() : ''}`;
  }

  /* ---------- Botón flotante de WhatsApp ---------- */
  const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24Zm4.52-6.17c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.22-.17-.47-.29Z"/></svg>';
  SF.whatsappUrl = (text = 'Hola SF Urban 👋 Quiero información sobre una prenda.') => {
    const n = (SF.config.brand.whatsapp || '').replace(/\D/g, '');
    return n ? `https://api.whatsapp.com/send?phone=${n}&text=${encodeURIComponent(text)}` : '';
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-wa]')) SF.track?.('whatsapp_click'); });

  /* ---------- Toasts (con acción opcional) ---------- */
  SF.toast = (msg, type = 'ok', action) => {
    const box = $('[data-toasts]'); if (!box) return;
    const t = document.createElement('div'); t.className = 'toast toast--' + type;
    t.innerHTML = `<span>${esc(msg)}</span>${action ? `<a href="${action.href}">${esc(action.label)}</a>` : ''}`;
    box.appendChild(t); requestAnimationFrame(() => t.classList.add('is-in'));
    setTimeout(() => { t.classList.remove('is-in'); setTimeout(() => t.remove(), 400); }, action ? 4200 : 2800);
  };

  /* ---------- Velo + modal de cuenta ---------- */
  let lastFocus = null;
  function showScrim() { const sc = $('[data-scrim]'); sc.hidden = false; requestAnimationFrame(() => sc.classList.add('is-on')); document.documentElement.classList.add('no-scroll'); }
  function hideScrim() { const sc = $('[data-scrim]'); sc.classList.remove('is-on'); setTimeout(() => { if (!sc.classList.contains('is-on')) sc.hidden = true; }, 300); document.documentElement.classList.remove('no-scroll'); }
  SF.open = (name) => {
    if (name === 'cart') return SF.goView('carrito');
    if (name === 'search') return SF.goView('explorar');
    if (name !== 'auth') return;
    SF.closeAll(true); lastFocus = document.activeElement;
    const el = $('#authModal'); el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false');
    showScrim(); setTimeout(() => { const f = el.querySelector('form:not([hidden]) input'); f && f.focus(); }, 60);
  };
  SF.closeAll = (silent) => {
    const m = $('#authModal'); const wasOpen = m.classList.contains('is-open') || $('#settingsPanel').classList.contains('is-open');
    m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true');
    closeSettings();
    if (wasOpen) hideScrim();
    closeCookieModal();
    if (!silent && lastFocus) lastFocus.focus();
  };

  function updateBadges() {
    const c = SF.cart.count(), w = SF.wish.list().length;
    $$('[data-cart-count]').forEach(b => { b.textContent = c; b.hidden = !c; });
    $$('[data-wish-count]').forEach(b => { b.textContent = w; b.hidden = !w; });
    const u = SF.auth.user(); $$('[data-user-dot]').forEach(d => d.hidden = !u);
  }
  SF.bump = () => { $$('[data-cart-count]').forEach(b => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }); };

  /* ---------- Barra flotante: marca la vista activa con la "burbuja" ---------- */
  SF.setDock = (id) => {
    const dockEl = $('nav.dock'); if (!dockEl) return;
    const pill = $('[data-dock-pill]', dockEl);
    const item = $(`[data-dock-item="${id}"]`, dockEl);
    $$('[data-dock-item]', dockEl).forEach(a => { const on = a === item; a.classList.toggle('is-on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    if (!item) { pill.style.opacity = '0'; return; }
    pill.style.opacity = '1';
    pill.style.width = item.offsetWidth + 'px';
    pill.style.transform = `translateX(${item.offsetLeft}px)`;
  };

  /* ---------- Cuenta ---------- */
  function authTab(name) {
    $$('[data-auth-form]').forEach(f => f.hidden = f.dataset.authForm !== name);
    const so = $('[data-social-auth]'); if (so) so.hidden = !['login', 'register'].includes(name);
    $$('.tab[data-auth-tab]').forEach(t => t.classList.toggle('is-active', t.dataset.authTab === name));
    $$('[data-auth-form] [data-error]').forEach(e => e.textContent = '');
  }
  SF.openAuth = (tab = 'login') => { authTab(tab); SF.open('auth'); setTimeout(mountGoogle, 60); };

  /* ---------- Botón oficial de Google ----------
     Con él, la ventana de Google dice "Ir a sfurban.vercel.app" (no la dirección de Supabase).
     Si Google no carga (sin internet, bloqueador…), queda el botón de siempre. */
  let gsiLoad = null;
  function loadGsi() {
    if (window.google?.accounts?.id) return Promise.resolve();
    return gsiLoad || (gsiLoad = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => res(); s.onerror = () => { gsiLoad = null; rej(new Error('Google no cargó')); };
      document.head.appendChild(s);
      setTimeout(() => rej(new Error('Google tardó demasiado')), 9000);
    }));
  }
  async function mountGoogle() {
    const id = SF.config.googleClientId, own = $('#authModal [data-oauth="google"]'), slot = $('#authModal [data-gsi]');
    if (!id || !own || !slot || !$('#authModal').classList.contains('is-open')) return;
    if ($('meta[name="referrer"][content="no-referrer"]')) return; // (pago.html) Google necesita saber el origen: ahí queda el botón de siempre
    try {
      if (!(await SF.auth.providers()).google) return;
      await loadGsi();
      const nonce = await SF.auth.googleNonce(); // uno nuevo cada vez
      google.accounts.id.initialize({ client_id: id, nonce, callback: onGoogle, ux_mode: 'popup', auto_select: false, itp_support: true, use_fedcm_for_button: true });
      const w = Math.max(200, Math.min(400, Math.round((own.hidden ? slot : own).getBoundingClientRect().width) || 320));
      slot.innerHTML = '';
      google.accounts.id.renderButton(slot, { type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', width: w, locale: 'es' });
      slot.hidden = false; own.hidden = true;
    } catch (e) { console.warn('[google]', e.message); slot.hidden = true; own.hidden = false; }
  }
  async function onGoogle(resp) {
    const err = $('#authModal form:not([hidden]) [data-error]'); if (err) err.textContent = '';
    const slot = $('#authModal [data-gsi]'); slot?.classList.add('is-loading');
    try {
      await SF.auth.googleIdToken(resp.credential);
      SF.closeAll();
      const notice = SF.db.kv.get('authNotice'); // "Hola de nuevo…" (si ya tenía su cuenta completa)
      if (notice) { SF.db.kv.del('authNotice'); SF.toast(notice, 'info'); }
    } catch (ex) {
      if (err) err.textContent = ex.message; else SF.toast(ex.message, 'info');
      mountGoogle(); // listo para intentar otra vez (con un comprobante nuevo)
    } finally { slot?.classList.remove('is-loading'); }
  }

  /* Ventanilla después de crear la cuenta: el apodo con el que la tienda le hablará.
     Es opcional: si la deja vacía, se usa su primer nombre. */
  function askNickname(name) {
    return new Promise((resolve) => {
      const first = String(name || '').trim().split(/\s+/)[0] || '';
      const m = document.createElement('div');
      m.className = 'wa-ask';
      m.innerHTML = `<form class="wa-ask__box nick-ask" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="nickT" novalidate>
        <div class="wa-ask__ic nick-ask__ic">${SF.isoSVG}</div>
        <h3 id="nickT">¿Cómo quieres que SF Urban te llame?</h3>
        <p class="muted">Pon tu apodo aquí y te hablaremos así en la tienda.</p>
        <input class="nick-ask__input" name="nick" maxlength="30" autocomplete="nickname" placeholder="${esc(first ? 'Ej. ' + first : 'Tu apodo')}" aria-label="Tu apodo">
        <div class="wa-ask__btns"><button type="button" class="btn btn--ghost" data-nick-skip>Ahora no</button><button type="submit" class="btn btn--accent">Listo</button></div>
      </form>`;
      document.body.appendChild(m);
      requestAnimationFrame(() => m.classList.add('is-in'));
      const input = m.querySelector('input');
      const done = (v) => { m.remove(); resolve(v); };
      m.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); done(input.value.trim()); });
      m.querySelector('[data-nick-skip]').addEventListener('click', () => done(''));
      setTimeout(() => input.focus(), 80);
    });
  }

  /* Ventanilla al crear la cuenta: ¿avisos por WhatsApp? Sí o No (ninguna opción viene marcada).
     Devuelve true / false. Cerrarla sin elegir cuenta como "No". */
  function askWhatsapp(name) {
    return new Promise((resolve) => {
      const first = esc(String(name || '').trim().split(/\s+/)[0] || '');
      const m = document.createElement('div');
      m.className = 'wa-ask';
      m.innerHTML = `<div class="wa-ask__box" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="waAskT">
        <div class="wa-ask__ic">${WA_SVG}</div>
        <h3 id="waAskT">${first ? `${first}, ¿te` : '¿Te'} avisamos por WhatsApp?</h3>
        <p>${esc(SF.consent.TEXTS.whatsapp.replace(' (opcional).', '.'))}</p>
        <p class="muted small">Es opcional y no cambia nada de tu cuenta. Respetamos los horarios permitidos por la ley y puedes cambiar tu decisión cuando quieras en <b>Perfil → Privacidad</b>. <a href="${SF.config.legal.docs.privacidad}" target="_blank" rel="noopener">Privacidad</a></p>
        <div class="wa-ask__btns"><button class="btn btn--ghost" data-wa-no>No, gracias</button><button class="btn btn--wa" data-wa-yes>Sí, quiero avisos</button></div>
      </div>`;
      document.body.appendChild(m);
      requestAnimationFrame(() => m.classList.add('is-in'));
      const done = (v) => { m.remove(); removeEventListener('keydown', onKey); resolve(v); };
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      addEventListener('keydown', onKey);
      m.addEventListener('click', (e) => {
        if (e.target.closest('[data-wa-yes]')) done(true);
        else if (e.target.closest('[data-wa-no]') || e.target === m) done(false);
      });
      setTimeout(() => m.querySelector('.wa-ask__box').focus(), 50); // sin preseleccionar ninguna respuesta
    });
  }
  /* ---------- Celular: ayuda en vivo mientras se escribe (registro y "Completa tu cuenta") ---------- */
  document.addEventListener('input', (e) => {
    const i = e.target; if (!i.matches?.('input[name="phone"]') || !i.closest('#authModal, .complete-ask')) return;
    let h = i.parentElement.querySelector('.phone-hint');
    if (!h) { h = document.createElement('small'); h.className = 'phone-hint'; h.setAttribute('aria-live', 'polite'); i.insertAdjacentElement('afterend', h); }
    const r = SF.auth.phoneHint(i.value);
    h.textContent = r.text; h.classList.toggle('is-ok', r.ok); i.classList.toggle('is-ok', r.ok);
  });

  /* ---------- Entrar con Google / Facebook ---------- */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-oauth]'); if (!b) return;
    const err = $('#authModal form:not([hidden]) [data-error]'); if (err) err.textContent = '';
    b.classList.add('is-loading'); b.disabled = true;
    try { await SF.auth.oauth(b.dataset.oauth); } // se va a Google/Facebook
    catch (ex) { b.classList.remove('is-loading'); b.disabled = false; if (err) err.textContent = ex.message; else SF.toast(ex.message, 'info'); }
  });

  /* Primera vez con Google/Facebook: "Completa tu cuenta" (celular + autorizaciones).
     Es obligatoria: sin aceptar, la cuenta no se usa y se cierra la sesión. */
  let completing = false;
  async function checkSocialPending() {
    const pend = SF.auth.socialPending(); const u = SF.auth.user();
    if (!pend || !pend.ready || !u || completing) return;
    if (u.phone) return; // ya la había completado (auth.js lo resuelve)
    completing = true;
    const m = document.createElement('div'); m.className = 'wa-ask complete-ask';
    m.innerHTML = `<form class="wa-ask__box complete-ask__box" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="cmpT" novalidate>
      <div class="complete-ask__via">${pend.provider === 'facebook' ? FB_SVG : GOOGLE_SVG}<span>Entraste con ${esc(SF.auth.providerName(pend.provider))}</span></div>
      <h3 id="cmpT">Completa tu cuenta</h3>
      <p class="muted">Solo falta esto para activar tu cuenta SF Club.</p>
      ${(() => { // nombre que dio Google/Facebook, separado en nombres y apellidos
        const w = String(u.name || pend.name || '').trim().split(/\s+/).filter(Boolean);
        const k = w.length >= 4 ? 2 : 1; const n = u.nombres || w.slice(0, k).join(' '), a = u.apellidos || w.slice(k).join(' ');
        return `<div class="form-row"><label>Nombres<input name="nombres" autocomplete="given-name" value="${esc(n)}" required></label><label>Apellidos<input name="apellidos" autocomplete="family-name" value="${esc(a)}" required></label></div>`;
      })()}
      <label>Celular<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="Ej. 300 123 4567" required></label>
      <p class="legal-note">Correo de la cuenta: <b>${esc(u.email || '')}</b></p>
      ${legalChecks()}
      ${SF.consent.checkbox('marketing', { required: false })}
      <p class="form-error" data-error></p>
      <div class="wa-ask__btns"><button type="button" class="btn btn--ghost" data-cmp-cancel>Cancelar</button><button type="submit" class="btn btn--accent">Activar mi cuenta</button></div>
    </form>`;
    document.body.appendChild(m); requestAnimationFrame(() => m.classList.add('is-in'));
    const f = m.querySelector('form'), err = f.querySelector('[data-error]');
    setTimeout(() => f.querySelector('[name="phone"]').focus(), 120);
    f.querySelector('[data-cmp-cancel]').addEventListener('click', async () => {
      m.remove(); completing = false; await SF.auth.logout();
      SF.toast('No se activó la cuenta. Puedes intentarlo cuando quieras.', 'info');
    });
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); err.textContent = '';
      const d = Object.fromEntries(new FormData(f));
      const data = { nombres: d.nombres, apellidos: d.apellidos, phone: d.phone, terms: f.c_terminos.checked, privacy: f.c_privacidad.checked, adult: f.c_mayoria_edad.checked, marketing: f.c_marketing.checked };
      // Se revisa antes de preguntar por WhatsApp
      if ((data.nombres || '').trim().length < 2) { err.textContent = 'Escribe tus nombres.'; return; }
      if ((data.apellidos || '').trim().length < 2) { err.textContent = 'Escribe tus apellidos.'; return; }
      if (!SF.auth.cleanPhone(data.phone)) { err.textContent = `El celular no está completo: ${SF.auth.phoneHint(data.phone).text}`; f.phone.focus(); return; }
      if (!data.terms) { err.textContent = 'Debes aceptar los Términos y condiciones.'; return; }
      if (!data.privacy) { err.textContent = 'Debes autorizar el tratamiento de datos (Política de privacidad).'; return; }
      if (!data.adult) { err.textContent = 'Debes ser mayor de 18 años.'; return; }
      const btn = f.querySelector('[type=submit]'); btn.disabled = true;
      m.style.visibility = 'hidden';
      data.whatsapp = await askWhatsapp(data.nombres);
      m.style.visibility = '';
      try {
        const { back } = await SF.auth.completeSocial(data);
        m.remove(); completing = false;
        const nick = await askNickname(data.nombres);
        if (nick) await SF.auth.setNickname(nick).catch(() => {});
        SF.toast(`¡Bienvenid@ al club, ${SF.auth.nick()}!`);
        if (back) location.replace(back); else SF.goView ? SF.goView('perfil') : (location.href = 'index.html#perfil');
      } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
    });
  }
  SF.checkSocialPending = checkSocialPending;

  async function onAuthSubmit(e) {
    e.preventDefault(); const f = e.target; const type = f.dataset.authForm; const err = f.querySelector('[data-error]');
    const data = Object.fromEntries(new FormData(f)); err.textContent = '';
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    try {
      if (type === 'register') {
        const reg = {
          nombres: data.nombres, apellidos: data.apellidos, email: data.email, password: data.password, phone: data.phone,
          terms: f.c_terminos.checked, privacy: f.c_privacidad.checked, adult: f.c_mayoria_edad.checked, marketing: f.c_marketing.checked,
        };
        SF.auth.checkRegister(reg);                   // primero se revisa todo el formulario…
        reg.whatsapp = await askWhatsapp(data.nombres);  // …y luego la pregunta: Sí o No, decide el cliente
        const u = await SF.auth.register(reg);
        SF.closeAll();
        if (u.pending) SF.toast(`¡Listo, ${u.name.split(' ')[0]}! Te enviamos un correo a ${u.email}: ábrelo para activar tu cuenta.`, 'info');
        else {
          const nick = await askNickname(u.name);           // "¿Cómo quieres que SF Urban te llame?"
          if (nick) await SF.auth.setNickname(nick).catch(() => {});
          SF.toast(`¡Bienvenid@ al club, ${SF.auth.nick()}!`); SF.goView('perfil');
        }
      } else if (type === 'login') {
        await SF.auth.login(data); SF.closeAll(); SF.toast(`Hola de nuevo, ${SF.auth.nick()}`);
      } else if (type === 'newpass') {
        await SF.auth.setNewPassword(data.password); SF.closeAll(); SF.toast('Contraseña actualizada');
      } else { await SF.auth.requestReset(data.email); SF.toast('Si el correo existe, te llegará un enlace.'); authTab('login'); }
      f.reset();
    } catch (ex) { err.textContent = ex.message; }
    btn.disabled = false;
  }

  /* ---------- Revelado al hacer scroll ---------- */
  SF.reveal = (root = document) => {
    const io = new IntersectionObserver((ents) => ents.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
    $$('[data-reveal]:not(.is-in)', root).forEach(el => io.observe(el));
  };

  /* ---------- Historial de apartados (para la flecha ←) ----------
     Se guarda en esta visita: cada apartado y página que se abre, sin repetir seguidos. */
  const NAV = 'sf-nav';
  const navStack = () => { try { return JSON.parse(sessionStorage.getItem(NAV) || '[]'); } catch { return []; } };
  const saveNav = (s) => { try { sessionStorage.setItem(NAV, JSON.stringify(s.slice(-40))); } catch {} };
  function recordNav() {
    const page = location.pathname.split('/').pop() || 'index.html';
    const here = page === 'index.html' ? 'index.html' + (location.hash && location.hash !== '#catalogo' ? location.hash : '#inicio') : page + location.search;
    const s = navStack(); if (s[s.length - 1] !== here) { s.push(here); saveNav(s); }
  }

  /* ---------- Init ---------- */
  SF.mountLayout = () => {
    SF.applyPrefs();
    document.body.insertAdjacentHTML('afterbegin', header());
    document.body.insertAdjacentHTML('beforeend', footer() + dock() + overlays());
    // Refracción "liquid glass" real solo en navegadores Chromium (en el resto: vidrio esmerilado)
    if (navigator.userAgentData?.brands?.some(b => /Chromium/i.test(b.brand))) document.documentElement.classList.add('glass-refract');
    autoHideDock();

    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-close],[data-scrim],[data-auth-tab],[data-q],[data-rm],[data-soon],[data-chat],[data-chat-close],[data-wish],[data-settings],[data-settings-close],[data-logout],[data-wipe]');
      if (!t) return;
      if (t.matches('[data-settings]')) { $('#settingsPanel').classList.contains('is-open') ? closeSettings() : openSettings(); }
      else if (t.matches('[data-settings-close]')) { closeSettings(); }
      else if (t.matches('[data-close],[data-scrim]')) { SF.closeAll(); }
      else if (t.matches('[data-auth-tab]')) { authTab(t.dataset.authTab); }
      else if (t.matches('.qty [data-q]')) { const [id, size, color = ''] = SF.cart.parseKey(t.closest('[data-line]').dataset.line); const l = SF.cart.items().find(i => i.productId === id && i.size === size && (i.color || '') === color); if (l) SF.cart.setQty(id, size, l.qty + +t.dataset.q, color); }
      else if (t.matches('[data-rm]')) { const [id, size, color = ''] = SF.cart.parseKey(t.dataset.rm); SF.cart.remove(id, size, color); }
      else if (t.matches('[data-soon]')) { e.preventDefault(); SF.toast(`${t.dataset.soon}: disponible muy pronto`, 'info'); }
      else if (t.matches('[data-chat]')) { closeSettings(); SF.chat && SF.chat.toggle(); }
      else if (t.matches('[data-chat-close]')) { SF.chat && SF.chat.close(); }
      else if (t.matches('[data-logout]')) { SF.auth.logout(); closeSettings(); SF.toast('Sesión cerrada'); }
      else if (t.matches('[data-wipe]')) {
        if (confirm('¿Borrar carrito, favoritos, sesión y preferencias guardados en este dispositivo? No se puede deshacer.')) {
          Object.keys(localStorage).filter(k => k.startsWith('sfurban:')).forEach(k => localStorage.removeItem(k));
          try { sessionStorage.clear(); } catch {} location.href = 'index.html#inicio'; location.reload();
        }
      }
      else if (t.matches('[data-wish]')) { e.preventDefault(); const on = SF.wish.toggle(t.dataset.wish); t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', on); SF.toast(on ? 'Guardado en favoritos' : 'Quitado de favoritos', 'info', on ? { label: 'Ver', href: 'index.html#favoritos' } : null); }
    });
    // Ajustes → Escribir un correo
    document.addEventListener('click', async (e) => {
      const tg = e.target.closest('[data-mail-toggle]');
      if (tg) { const box = $('[data-mailpick]'); box.hidden = !box.hidden; tg.setAttribute('aria-expanded', String(!box.hidden)); tg.classList.toggle('is-open', !box.hidden); return; }
      if (e.target.closest('[data-mail-copy]')) {
        const to = SF.config.brand.email;
        try { await navigator.clipboard.writeText(to); SF.toast('Correo copiado: ' + to); } catch { SF.toast('Nuestro correo: ' + to, 'info'); }
      }
    });
    // Flecha ←: vuelve al apartado anterior (carrito → donde estaba antes…).
    // Sin más apartados atrás: lleva al Inicio (portada). Ya en la portada: abre el menú de bienvenida.
    recordNav(); addEventListener('hashchange', recordNav);
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-welcome-back]'); if (!b) return;
      if (SF.closeAll) SF.closeAll(); SF.chat?.close?.();
      b.classList.remove('is-go'); void b.offsetWidth; b.classList.add('is-go');
      const s = navStack(); s.pop();               // el apartado actual
      const prev = s.pop();                        // el anterior (se vuelve a anotar al llegar)
      saveNav(s);
      const home = document.body.dataset.page === 'home';
      if (prev && home && prev.startsWith('index.html#')) { SF.goView(prev.slice(11)); return; }  // mismo inicio: sin recargar
      if (prev) { location.href = prev; return; }
      if (home && (location.hash || '#inicio') !== '#inicio') { SF.goView('inicio'); return; }
      if (home && SF.portada && SF.portada.arriba) { SF.portada.mostrar(); return; }
      if (!home) { location.href = 'index.html#inicio'; return; }
      if (SF.runWelcome) SF.runWelcome(() => {}, { reopen: true });
    });
    document.addEventListener('change', (e) => {
      // Carrito: elegir el color de una línea que no lo tenía
      const lc = e.target.closest('[data-line-color]');
      if (lc) {
        const [id, size, color = ''] = SF.cart.parseKey(lc.dataset.lineColor);
        const k = SF.cart.setColor(id, size, color, lc.value);
        if (k) { lc.dataset.lineColor = k; lc.closest('.cart-line__color')?.classList.remove('is-falta'); }
        return;
      }
      const s = e.target.closest('[data-pref]'); if (!s) return;
      pref.set(s.dataset.pref, s.checked); SF.applyPrefs();
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { SF.closeAll(); closeCookieModal(); SF.chat && SF.chat.close(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); SF.goView('explorar'); }
    });
    $$('[data-auth-form]').forEach(f => f.addEventListener('submit', onAuthSubmit));
    if (SF.chat) SF.chat.bind();

    // Cookies: el aviso aparece hasta que la persona decide; nada opcional se activa antes.
    document.addEventListener('click', (e) => {
      const c = e.target.closest('[data-cookie-choice],[data-cookie-settings],[data-cookie-save],[data-cookie-close]');
      if (!c) return;
      if (c.matches('[data-cookie-settings]')) openCookieModal();
      else if (c.matches('[data-cookie-close]')) closeCookieModal();
      else if (c.matches('[data-cookie-save]')) chooseCookies($('[data-cookie-analytics]').checked, 'botón guardar en preferencias de cookies');
      else chooseCookies(c.dataset.cookieChoice === 'accept', c.dataset.cookieChoice === 'accept' ? 'botón "Aceptar todas" del aviso de cookies' : 'botón "Solo necesarias / Rechazar" del aviso de cookies');
    });
    showCookieBanner(SF.consent.cookies.get() === null);
    SF.consent.flush();
    // Llegó desde un enlace del correo (confirmar cuenta o cambiar contraseña)
    const notice = SF.db.kv.get('authNotice');
    if (notice) {
      SF.db.kv.del('authNotice');
      setTimeout(() => { if (notice === 'recovery') SF.openAuth('newpass'); else SF.toast(notice, 'info'); }, 600);
    }

    SF.cart.onChange(updateBadges); SF.auth.onChange(updateBadges);
    SF.auth.onChange(() => setTimeout(checkSocialPending, 0)); setTimeout(checkSocialPending, 400);
    updateBadges(); SF.reveal();
    // Página que no es el inicio: marca en la barra la sección relacionada
    if (!isHome()) setTimeout(() => SF.setDock(document.body.dataset.dock || ''), 0);
    document.fonts && document.fonts.ready.then(() => SF.setDock($('[data-dock-item].is-on')?.dataset.dockItem || document.body.dataset.dock || ''));
    addEventListener('resize', () => SF.setDock($('[data-dock-item].is-on')?.dataset.dockItem || ''));
    SF.track('page_view', { page: document.body.dataset.page });
  };
})();
