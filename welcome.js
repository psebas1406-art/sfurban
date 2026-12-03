/* =========================================================
   Menú de bienvenida (primera impresión)
     · Nuestro catálogo  → abre la tienda con la intro en video
     · Contactar por WhatsApp → abre el chat con uno de los admins (al azar)
     · Síguenos en       → despliega TikTok, Instagram y canal de WhatsApp
   Una vez por visita (sessionStorage). index.html?bienvenida=1 lo repite.
   Se quita poniendo bienvenida.enabled = false en config.js.
   ========================================================= */
(function () {
  const { $, esc } = SF;
  const ICONS = {
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.8 2c0 1.2.9 2.3 1 2.5.1.2 1.7 2.6 4.2 3.7 1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.4z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3c.4 2.1 1.7 3.5 3.9 3.7v3.1a7.2 7.2 0 0 1-3.8-1.1v6.1a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.2a2.5 2.5 0 1 0 1.6 2.3V3h3z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>',
    channel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  };

  // opts.reopen = se abrió con la flecha ← (no se repite el video al volver a la tienda)
  SF.runWelcome = (next, opts = {}) => {
    const cfg = SF.config.bienvenida || {};
    if (document.querySelector('.welcome-gate:not(.is-out)')) return;
    const force = opts.reopen || new URLSearchParams(location.search).has('bienvenida');
    let seen = false; try { seen = sessionStorage.getItem('sf-welcome') === '1'; } catch {}
    // Si entran directo a un apartado (#explorar, #carrito…) no se interrumpe
    const deep = location.hash && !/^#(inicio)?$/.test(location.hash);
    if (!cfg.enabled || (!force && (seen || deep))) { next(); return; }

    const root = document.documentElement;
    root.classList.add('welcome-on', 'intro-on'); if (!opts.reopen) scrollTo(0, 0);
    const b = SF.config.brand;
    const socials = [
      { id: 'tiktok', label: 'TikTok', url: b.tiktok },
      { id: 'ig', label: 'Instagram', url: b.instagram },
      { id: 'channel', label: 'Canal de WhatsApp', url: b.whatsappChannel },
    ];
    const el = document.createElement('div');
    el.className = 'welcome-gate'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Bienvenido a SF Urban');
    el.innerHTML = `
      <div class="welcome__bg" aria-hidden="true"><i class="wb wb--1"></i><i class="wb wb--2"></i><i class="wb wb--3"></i><span class="welcome__grain"></span><span class="welcome__lines"></span></div>
      <div class="welcome__inner">
        <div class="welcome__head">
        <div class="welcome__logo">
          <span class="welcome__halo" aria-hidden="true"></span>
          ${SF.brandMark('brand--stack')}
        </div>
        <p class="welcome__tag">Women &amp; Men — Activewear</p>
        <p class="welcome__motto">${esc(b.motto || '')}</p>
        </div>
        <nav class="welcome__card" aria-label="Opciones">
          <button class="wbtn wbtn--main" data-w="catalog" style="--d:0">
            <span class="wbtn__ico">${ICONS.bag}</span><span class="wbtn__txt"><b>Nuestro catálogo</b><small>Entra a la tienda</small></span><span class="wbtn__go">${ICONS.arrow}</span>
          </button>
          <button class="wbtn" data-w="wa" style="--d:1">
            <span class="wbtn__ico wbtn__ico--wa">${ICONS.wa}</span><span class="wbtn__txt"><b>Contactar por WhatsApp</b><small>Un asesor del equipo está a la espera de tu mensaje</small></span><span class="wbtn__go">${ICONS.arrow}</span>
          </button>
          <div class="wfollow" style="--d:2">
            <button class="wbtn" data-w="follow" aria-expanded="false" aria-controls="wsocial">
              <span class="wbtn__ico">${ICONS.heart}</span><span class="wbtn__txt"><b>Síguenos en</b><small>Nuestras redes</small></span><span class="wbtn__go wbtn__go--chev">${ICONS.chev}</span>
            </button>
            <div class="wsocial" id="wsocial" hidden>
              ${socials.map((s, i) => s.url
                ? `<a class="wsoc" style="--k:${i}" href="${esc(s.url)}" target="_blank" rel="noopener">${ICONS[s.id]}<span>${s.label}</span></a>`
                : `<span class="wsoc is-soon" style="--k:${i}" aria-disabled="true">${ICONS[s.id]}<span>${s.label}</span><em>Próximamente</em></span>`).join('')}
            </div>
          </div>
        </nav>
        <p class="welcome__foot">SF Urban · Colombia</p>
      </div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    setTimeout(() => $('[data-w="catalog"]', el)?.focus({ preventScroll: true }), 900);

    // Brillo que sigue al dedo / mouse sobre cada botón
    el.addEventListener('pointermove', (e) => {
      const t = e.target.closest('.wbtn'); if (!t) return;
      const r = t.getBoundingClientRect();
      t.style.setProperty('--mx', `${e.clientX - r.left}px`); t.style.setProperty('--my', `${e.clientY - r.top}px`);
    });

    const onKey = (e) => { if (e.key === 'Escape' && opts.reopen) enterStore(); };
    addEventListener('keydown', onKey);
    let done = false;
    const enterStore = () => {
      if (done) return; done = true;
      try { sessionStorage.setItem('sf-welcome', '1'); } catch {}
      SF.track?.('welcome_choice', { choice: 'catalogo' });
      root.classList.remove('welcome-on', 'intro-on');
      // Arranca la intro YA (el toque permite el video con sonido) y el menú se desvanece encima
      next({ fromWelcome: true });
      removeEventListener('keydown', onKey);
      el.classList.add('is-out');
      setTimeout(() => { el.remove(); if (force) history.replaceState(null, '', location.pathname + location.hash); }, 900);
    };

    el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-w]'); if (!t) return;
      const w = t.dataset.w;
      if (w === 'catalog') enterStore();
      else if (w === 'wa') {
        // Un enlace de WhatsApp solo admite un destinatario: se reparte al azar entre los admins
        const nums = (SF.config.adminWhatsapp || [b.whatsapp]).filter(Boolean);
        const n = nums[Math.floor(Math.random() * nums.length)];
        const text = 'Hola SF Urban 👋 Vengo de su página y quiero más información.';
        SF.track?.('welcome_choice', { choice: 'whatsapp' });
        t.classList.add('is-sent'); setTimeout(() => t.classList.remove('is-sent'), 1200);
        window.open(`https://api.whatsapp.com/send?phone=${n}&text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      } else if (w === 'follow') {
        const box = $('#wsocial', el), open = t.getAttribute('aria-expanded') !== 'true';
        t.setAttribute('aria-expanded', String(open));
        if (open) { box.hidden = false; void box.offsetWidth; box.classList.add('is-open'); }
        else { box.classList.remove('is-open'); setTimeout(() => { if (t.getAttribute('aria-expanded') === 'false') box.hidden = true; }, 380); }
      }
    });
    el.addEventListener('click', (e) => {
      const s = e.target.closest('.wsoc.is-soon'); if (!s) return;
      s.classList.remove('is-shake'); void s.offsetWidth; s.classList.add('is-shake');
    });
  };
})();
