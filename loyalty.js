/* =========================================================
   Tarjeta de fidelidad SF Club (vista "Medios de pago").
   Cerrada: tarjeta con el nombre del cliente y su avance.
   Al tocarla: vuela al centro, gira mostrando los 10 sellos con el logo,
   se rellenan uno a uno y suena un pequeño destello (Web Audio, sin archivos).
   ========================================================= */
(function () {
  const { esc } = SF;
  const iso = () => SF.isoSVG;

  function state() {
    const u = SF.auth.user();
    const p = u ? SF.loyalty.progress() : { total: 0, inCard: 0, left: SF.loyalty.GOAL - 1, rewardNext: false };
    return { u, p, name: u ? u.name : '' };
  }

  // Cara frontal (la misma en la vista y dentro de la animación)
  function front({ u, p, name }) {
    const dots = Array.from({ length: SF.loyalty.GOAL }, (_, i) => `<i class="${i < p.inCard ? 'on' : ''} ${i === SF.loyalty.GOAL - 1 ? 'last' : ''}"></i>`).join('');
    return `
      <span class="lcard__shine"></span>
      <span class="lcard__stripe"></span>
      <span class="lcard__top">${iso()}<span class="lcard__tag">SF CLUB</span></span>
      <span class="lcard__chip" aria-hidden="true"><svg viewBox="0 0 46 34"><path d="M0 12h14M0 22h14M32 12h14M32 22h14M14 0v34M32 0v34M14 17h18M23 0v8M23 26v8"/><rect x="14" y="8" width="18" height="18" rx="3"/></svg></span>
      <span class="lcard__mid"><small>Miembro · Tarjeta de fidelidad</small><b class="${u ? '' : 'is-ghost'}">${u ? esc(name) : 'Tu nombre aquí'}</b></span>
      <span class="lcard__bottom"><span class="lcard__dots">${dots}</span><span class="lcard__count">${p.inCard}<small>/${SF.loyalty.GOAL}</small></span></span>`;
  }

  // Cara trasera: solo lo necesario → nombre y sellos
  function back({ u, p, name }) {
    const G = SF.loyalty.GOAL;
    const stamps = Array.from({ length: G }, (_, i) => {
      const on = i < p.inCard, last = i === G - 1;
      return `<span class="stamp ${on ? 'is-on' : ''} ${last ? 'is-reward' : ''}" style="--i:${i}">${last ? '<em>60%</em>' : iso()}</span>`;
    }).join('');
    return `
      <span class="lcard__stripe"></span>
      <span class="lback__head">${iso()}<span class="lcard__tag">SF CLUB</span></span>
      <b class="lback__name ${u ? '' : 'is-ghost'}">${u ? esc(name) : 'Tu nombre aquí'}</b>
      <span class="lback__stamps">${stamps}</span>`;
  }

  function caption({ u, p }) {
    if (!u) return `
      <p><b>Activa tu tarjeta</b>Crea tu cuenta gratis para que la tarjeta quede a tu nombre y empiece a sumar sellos.</p>
      <div class="lmodal__cta"><button class="btn btn--accent" data-loyal-auth="register">Crear mi cuenta</button><button class="btn btn--ghost" data-loyal-auth="login">Ya tengo cuenta</button></div>`;
    const n = esc(SF.auth.nick());
    const msg = p.rewardNext
      ? `<b>¡${n ? n + ', tu' : 'Tu'} próxima prenda tiene 60 % de descuento!</b>Se aplica sola en tu carrito.`
      : `<b>${n ? n + ', te' : 'Te'} ${p.left === 1 ? 'falta 1 prenda' : `faltan ${p.left} prendas`} para tu 60 %</b>Llevas ${p.inCard} de ${SF.loyalty.GOAL - 1} sellos.`;
    return `<p>${msg}</p>`;
  }

  /* ---------- Sonido: destello corto (whoosh + campanitas) ---------- */
  function sparkle() {
    if (!SF.pref?.get('uiSound', true)) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ctx = new AC(), t0 = ctx.currentTime + 0.02;
      const master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination);
      // Whoosh deportivo: ruido filtrado que sube de tono
      const len = Math.floor(ctx.sampleRate * 0.45), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const noise = ctx.createBufferSource(); noise.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(700, t0); bp.frequency.exponentialRampToValueAtTime(5200, t0 + 0.38);
      const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t0); ng.gain.exponentialRampToValueAtTime(0.7, t0 + 0.08); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      noise.connect(bp).connect(ng).connect(master); noise.start(t0); noise.stop(t0 + 0.45);
      // Destello: arpegio brillante (Sol6, Do7, Mi7, Sol7)
      [1568, 2093, 2637, 3136].forEach((f, i) => {
        const s = t0 + 0.22 + i * 0.065;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.5, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.7);
        o.connect(g).connect(master); o.start(s); o.stop(s + 0.75);
      });
      setTimeout(() => ctx.close(), 1600);
    } catch {}
  }

  /* ---------- Abrir con animación ---------- */
  function open(fromEl) {
    const st = state();
    const m = document.createElement('div');
    m.className = 'lmodal';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Tarjeta de fidelidad SF Club');
    m.innerHTML = `
      <div class="lmodal__scrim" data-loyal-close></div>
      <div class="lmodal__body">
        <div class="lmodal__stage">
          <span class="lspeed" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
          <div class="lflip">
            <div class="lflip__face lflip__front lcard">${front(st)}</div>
            <div class="lflip__face lflip__back lcard">${back(st)}</div>
          </div>
        </div>
        <div class="lmodal__caption">${caption(st)}<small class="lmodal__rule">Por cada 9 prendas que compres, la 10.ª tiene 60 % de descuento. Se aplica sola en el carrito con tu cuenta iniciada. <a href="terminos.html#fidelidad">Condiciones</a></small></div>
        <button class="lmodal__close icon-btn" data-loyal-close aria-label="Cerrar">${SF.icon.close}</button>
      </div>`;
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';

    // FLIP: la tarjeta sale desde donde estaba en la página
    const stage = m.querySelector('.lmodal__stage');
    if (fromEl) {
      const a = fromEl.getBoundingClientRect(), b = stage.getBoundingClientRect();
      const sx = a.width / b.width, dx = (a.left + a.width / 2) - (b.left + b.width / 2), dy = (a.top + a.height / 2) - (b.top + b.height / 2);
      stage.style.transform = `translate(${dx}px, ${dy}px) scale(${sx})`;
      fromEl.style.visibility = 'hidden';
    }
    m.getBoundingClientRect(); // aplica el estado inicial antes de animar
    requestAnimationFrame(() => {
      m.classList.add('is-in');
      stage.style.transform = '';
      setTimeout(() => { m.classList.add('is-flipped'); sparkle(); }, 520);
    });

    const close = () => {
      m.classList.remove('is-in'); m.classList.add('is-out');
      setTimeout(() => { m.remove(); document.body.style.overflow = ''; if (fromEl) fromEl.style.visibility = ''; fromEl?.focus(); }, 380);
      removeEventListener('keydown', onKey);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    m.addEventListener('click', (e) => {
      if (e.target.closest('[data-loyal-close]')) close();
      const a = e.target.closest('[data-loyal-auth]');
      if (a) { close(); setTimeout(() => SF.openAuth(a.dataset.loyalAuth), 400); }
      if (e.target.closest('.lflip')) m.classList.toggle('is-flipped');
    });
    setTimeout(() => m.querySelector('.lmodal__close')?.focus(), 60);
  }

  /* ---------- Después de pagar: las prendas se tachan y pasan a la tarjeta ----------
     order = pedido pagado del cliente (de la base de datos). Cada prenda comprada tacha su
     línea en la lista y marca un sello en la tarjeta, una tras otra. */
  const TACHA = '<svg class="stamp__tacha" viewBox="0 0 40 40" aria-hidden="true"><path pathLength="1" d="M10.5 29.5C15.5 23.5 21.5 16.5 29.5 10.5"/></svg>';
  function celebrar(order) {
    const G = SF.loyalty.GOAL, u = SF.auth.user();
    const units = order.items.reduce((a, i) => a + i.qty, 0);
    const total = SF.loyalty.stamps();
    const before = Math.max(0, total - units);
    const start = before % G, nuevos = Math.min(units, G - start), sobra = units - nuevos;
    const stamps = Array.from({ length: G }, (_, i) => {
      const on = i < start, nuevo = i >= start && i < start + nuevos, last = i === G - 1;
      return `<span class="stamp ${on ? 'is-on' : ''} ${nuevo ? 'is-nuevo' : ''} ${last ? 'is-reward' : ''}" data-sello="${i}">${last ? '<em>60%</em>' : iso()}${on || nuevo ? TACHA : ''}</span>`;
    }).join('');
    // Una línea por prenda (si compró 2 iguales, se tachan por separado)
    const prendas = order.items.flatMap(i => Array.from({ length: i.qty }, () => i));
    const lista = prendas.map((i, k) => `<li data-prenda="${k}"><span>${esc(i.name)}</span><small>Talla ${esc(SF.detallePrenda(i))}</small></li>`).join('');
    const finalCount = start + nuevos;
    const msg = finalCount >= G
      ? `<b>¡Completaste tu tarjeta!</b>${sobra ? `Y ya empezaste una nueva con ${sobra} ${sobra === 1 ? 'sello' : 'sellos'}.` : 'Gracias por ser parte de SF Club.'}`
      : finalCount === G - 1
        ? '<b>¡Tu próxima prenda tiene 60 % de descuento!</b>Se aplica sola en tu carrito.'
        : `<b>Te ${G - 1 - finalCount === 1 ? 'falta 1 prenda' : `faltan ${G - 1 - finalCount} prendas`} para tu 60 %</b>Cada prenda que compras marca un sello.`;
    const html = `
      <div class="lcel" data-lcel>
        <div class="lcard lcel__card" aria-label="Tarjeta SF Club con ${finalCount} de ${G} sellos">
          <span class="lcard__stripe"></span>
          <span class="lcel__shine" aria-hidden="true"></span>
          <span class="lback__head">${iso()}<span class="lcard__tag">SF CLUB</span></span>
          <b class="lback__name">${esc(u?.name || '')}</b>
          <span class="lback__stamps">${stamps}</span>
        </div>
        <div class="lcel__side">
          <span class="lcel__kicker">${units === 1 ? 'Tu prenda suma a tu tarjeta' : `Tus ${units} prendas suman a tu tarjeta`}</span>
          <ol class="lcel__list">${lista}</ol>
          <p class="lcel__count"><b data-lcel-n>${start}</b><span>/${G} sellos</span></p>
          <p class="lcel__msg">${msg}</p>
        </div>
      </div>`;
    // Arranca la secuencia (se llama cuando el HTML ya está en la página)
    function start_(root) {
      const el = root.querySelector('[data-lcel]'); if (!el) return;
      const n = el.querySelector('[data-lcel-n]');
      const sellos = [...el.querySelectorAll('.stamp.is-nuevo')], lineas = [...el.querySelectorAll('[data-prenda]')];
      const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
      const fin = () => { el.classList.add('is-fin'); n.textContent = finalCount; };
      if (quieto) { sellos.forEach(s => s.classList.add('is-on', 'is-tachado')); lineas.forEach(l => l.classList.add('is-tachada')); return fin(); }
      requestAnimationFrame(() => el.classList.add('is-in'));
      const T0 = 900, PASO = 720;
      lineas.forEach((l, k) => {
        setTimeout(() => {
          l.classList.add('is-tachada');
          const s = sellos[k];
          if (s) {
            s.classList.add('is-tachado');                                   // el trazo cruza el sello…
            setTimeout(() => { s.classList.add('is-on'); n.textContent = start + k + 1; }, 300); // …y queda marcado
          }
        }, T0 + k * PASO);
      });
      setTimeout(fin, T0 + lineas.length * PASO + 350);
    }
    return { html, start: start_ };
  }

  SF.loyaltyCard = {
    celebrar,
    html() { return `<button class="lcard lcard--page" data-loyal-open aria-label="Abrir mi tarjeta de fidelidad">${front(state())}<span class="lcard__hint">Toca para abrir</span></button>`; },
    open,
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-loyal-open]'); if (b) open(b); });

  /* ---------- Metal que responde a la luz: la tarjeta se inclina con el mouse y el brillo la sigue ---------- */
  let card = null, raf = 0, cx = .3, cy = .2, tx = .3, ty = .2;
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
  const pinta = () => {
    cx += (tx - cx) * .14; cy += (ty - cy) * .14;
    if (card) {
      card.style.setProperty('--mx', (cx * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (cy * 100).toFixed(1) + '%');
      card.style.setProperty('--ry', ((cx - .5) * 16).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((.5 - cy) * 12).toFixed(2) + 'deg');
    }
    raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > .002) ? requestAnimationFrame(pinta) : 0;
  };
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || quieto()) return;
    const c = e.target.closest?.('.lcard--page');
    if (c !== card) {
      if (card) { card.classList.remove('is-luz'); ['--mx', '--my', '--rx', '--ry'].forEach(v => card.style.removeProperty(v)); }
      card = c; if (card) { card.classList.add('is-luz'); cx = tx = .5; cy = ty = .5; }
    }
    if (!card) return;
    const r = card.getBoundingClientRect();
    tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    ty = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    if (!raf) raf = requestAnimationFrame(pinta);
  }, { passive: true });
})();
