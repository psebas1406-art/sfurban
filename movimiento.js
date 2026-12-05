/* =========================================================
   SF URBAN — Movimiento editorial
   · Lenis: scroll suave y con peso en computador (en el celular, el scroll nativo)
   · GSAP SplitText: los titulares suben línea por línea desde detrás de una máscara
   · Paralaje leve de las fotos de las prendas (solo con mouse)
   Si GSAP no carga o la persona pidió "menos movimiento", la página queda quieta y
   completamente visible: nada depende de este archivo para funcionar.
   ========================================================= */
window.SF = window.SF || {};
(() => {
  const root = document.documentElement;
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('reduce-motion');
  if (!window.gsap || quieto()) return;
  const conSplit = !!window.SplitText;
  if (conSplit) gsap.registerPlugin(SplitText);
  root.classList.add('mov');
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // Curvas: salida editorial (rápida al inicio, se asienta despacio)
  const EASE = 'expo.out';

  /* ---------- Scroll suave (Lenis) ---------- */
  let lenis = null;
  if (window.Lenis && fino) {
    const LIBRES = '.modal, .chat-panel, .settings, .sheet, .drawer, .cookie-banner, .wa-ask, .complete-ask, [data-scrim], [data-lenis-prevent]';
    lenis = new Lenis({ lerp: .07, wheelMultiplier: .9, allowNestedScroll: true, prevent: (n) => !!n.matches?.(LIBRES) });
    SF.lenis = lenis;
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    // Se detiene mientras algo tapa la página (portada, ventanas, intro, bienvenida)
    const BLOQUEA = ['portada-lock', 'no-scroll', 'intro-on', 'welcome-on'];
    let parado = false, eraPortada = false, espera = 0;
    const sync = () => {
      const debe = BLOQUEA.some(c => root.classList.contains(c));
      const portada = root.classList.contains('portada-lock');
      if (debe) { clearTimeout(espera); espera = 0; if (!parado) { parado = true; lenis.stop(); } }
      else if (parado && !espera) {
        // Al subir la portada, el impulso de la rueda no debe arrastrar el catálogo hacia abajo
        espera = setTimeout(() => { espera = 0; if (!BLOQUEA.some(c => root.classList.contains(c))) { parado = false; lenis.start(); } }, eraPortada ? 750 : 0);
      }
      eraPortada = portada;
    };
    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
    sync();
  }
  // Ir a un punto de la página (lo usan home.js, product.js y checkout.js)
  SF.irA = (dest, { suave = true, offset = 0 } = {}) => {
    if (lenis && !root.classList.contains('lenis-stopped')) { lenis.scrollTo(dest, { offset, immediate: !suave, force: true, duration: suave ? 1.6 : 0 }); return; }
    const top = typeof dest === 'number' ? dest : dest.getBoundingClientRect().top + scrollY + offset;
    scrollTo({ top, behavior: suave ? 'smooth' : 'instant' });
  };

  /* ---------- Titulares: líneas que suben dentro de una máscara ---------- */
  const fuentes = document.fonts?.ready || Promise.resolve();
  const dividir = (el, { delay = 0, palabras = false } = {}) => {
    if (!conSplit || el.dataset.lineas === 'hecho') return Promise.resolve();
    el.dataset.lineas = 'hecho'; el.style.opacity = '0';
    return fuentes.then(() => {
      if (!el.isConnected) return;
      const s = SplitText.create(el, { type: palabras ? 'lines,words' : 'lines', mask: 'lines', linesClass: 'ln', aria: 'auto' });
      s.masks?.forEach(m => m.classList.add('ln-mask'));
      gsap.set(el, { opacity: 1 });
      return gsap.from(palabras ? s.words : s.lines, {
        yPercent: 112, duration: palabras ? 1.7 : 1.6, ease: EASE, delay, stagger: palabras ? .1 : .14,
        onComplete: () => s.revert(),   // deja el HTML como estaba (accesible y adaptable)
      });
    }).catch(() => { el.style.opacity = ''; });
  };

  // Titular de la portada: entra cuando la portada recibe .is-in (después del video)
  const vigilarPortada = () => {
    const p = document.querySelector('.portada'); if (!p) return false;
    const t = p.querySelector('.portada__title');
    const go = () => { if (p.classList.contains('is-in') && t) dividir(t, { delay: .5, palabras: true }); };
    if (p.classList.contains('is-in')) go();
    else new MutationObserver((_, o) => { if (p.classList.contains('is-in')) { o.disconnect(); go(); } }).observe(p, { attributes: true, attributeFilter: ['class'] });
    return true;
  };

  // Titulares de las vistas: se marcan al pintarse y se animan al entrar en pantalla
  const TITULOS = '.view-head h1, .cat-grupo__t, .sec__title, .pdp h1, .page-head .display, .legal h1';
  const io = new IntersectionObserver((ents) => ents.forEach(e => {
    if (!e.isIntersecting || root.classList.contains('portada-lock')) return;
    io.unobserve(e.target); dividir(e.target, { delay: .05 });
  }), { threshold: .2, rootMargin: '0px 0px -4% 0px' });
  const marcar = (n) => {
    if (n.nodeType !== 1) return;
    const els = [...(n.matches(TITULOS) ? [n] : []), ...n.querySelectorAll(TITULOS)];
    els.forEach(el => { if (el.dataset.lineas) return; el.dataset.lineas = 'espera'; io.observe(el); });
  };
  // Al subir la portada, revisar de nuevo lo que ya estaba en pantalla
  new MutationObserver(() => { if (!root.classList.contains('portada-lock')) document.querySelectorAll('[data-lineas="espera"]').forEach(el => { io.unobserve(el); io.observe(el); }); })
    .observe(root, { attributes: true, attributeFilter: ['class'] });

  /* ---------- Paralaje leve en las fotos de las prendas (solo mouse) ---------- */
  const vistas = new Set();
  const pio = fino ? new IntersectionObserver((ents) => ents.forEach(e => e.isIntersecting ? vistas.add(e.target) : vistas.delete(e.target)), { rootMargin: '8% 0px' }) : null;
  const paralaje = () => {
    if (!vistas.size) return;
    const h = innerHeight;
    vistas.forEach(m => {
      if (!m.isConnected) { vistas.delete(m); return; }
      const r = m.getBoundingClientRect();
      m.style.setProperty('--py', (((r.top + r.height / 2) / h - .5) * -5).toFixed(2) + '%');
    });
  };
  if (pio) { (lenis ? lenis.on('scroll', paralaje) : addEventListener('scroll', paralaje, { passive: true })); addEventListener('resize', paralaje, { passive: true }); }
  /* ---------- Tarjetas: la foto se inclina apenas hacia el mouse y una luz la recorre ---------- */
  if (fino) {
    let act = null, raf2 = 0, tx = .5, ty = .5, cx = .5, cy = .5;
    const pinta = () => {
      raf2 = 0; if (!act) return;
      cx += (tx - cx) * .14; cy += (ty - cy) * .14;   // con inercia, no pegado al puntero
      act.style.setProperty('--mx', (cx * 100).toFixed(1) + '%'); act.style.setProperty('--my', (cy * 100).toFixed(1) + '%');
      act.style.setProperty('--ry', ((cx - .5) * 5).toFixed(2) + 'deg'); act.style.setProperty('--rx', ((.5 - cy) * 4).toFixed(2) + 'deg');
      if (Math.abs(tx - cx) + Math.abs(ty - cy) > .002) raf2 = requestAnimationFrame(pinta);
    };
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || root.classList.contains('reduce-motion')) return;
      const m = e.target.closest?.('.pcard:not(.pcard--soon) .pcard__media');
      if (m !== act) { if (act) { act.classList.remove('is-luz'); ['--rx', '--ry'].forEach(v => act.style.removeProperty(v)); } act = m; if (m) { cx = tx; cy = ty; m.classList.add('is-luz'); } }
      if (!m) return;
      const r = m.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height;
      if (!raf2) raf2 = requestAnimationFrame(pinta);
    }, { passive: true });
  }

  const marcarFotos = (n) => { if (!pio || n.nodeType !== 1) return; n.querySelectorAll?.('.pcard__media').forEach(m => { if (!m._px) { m._px = 1; pio.observe(m); } }); };

  const iniciar = () => {
    if (!vigilarPortada()) setTimeout(vigilarPortada, 0);
    document.querySelectorAll('main, .site-footer').forEach(m => {
      marcar(m); marcarFotos(m);
      new MutationObserver((ms) => ms.forEach(r => r.addedNodes.forEach(n => { marcar(n); marcarFotos(n); }))).observe(m, { childList: true, subtree: true });
    });
    requestAnimationFrame(paralaje);
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', iniciar) : iniciar();
})();
