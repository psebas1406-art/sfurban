/* =========================================================
   SF URBAN — Maison (diseño de casa de moda, dic-2026)
   Solo detalles de movimiento; nada de la tienda depende de este archivo.
   · Encabezado: transparente sobre la portada, perla sólido al bajar
   · Hilo vino arriba que marca cuánto has recorrido de la página
   · Botones: el texto "rueda" al pasar el mouse y el botón sigue un poco al cursor
   Se apaga con config.diseno distinto de 'maison' o con "Reducir animaciones".
   ========================================================= */
(function () {
  if (!window.SF || !SF.disenoMaison) return;
  const root = document.documentElement;
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('reduce-motion');
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Encabezado sólido + hilo de progreso ---------- */
  const hilo = document.createElement('span');
  hilo.className = 'maison-hilo'; hilo.setAttribute('aria-hidden', 'true');
  document.body.appendChild(hilo);
  let raf = 0;
  const pinta = () => {
    raf = 0;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    root.classList.toggle('hdr-solid', y > 24);
    hilo.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max).toFixed(4) : 0})`;
  };
  const pedir = () => { if (!raf) raf = requestAnimationFrame(pinta); };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir, { passive: true });
  addEventListener('hashchange', () => setTimeout(pedir, 60));
  pedir();

  /* ---------- Texto que rueda dentro de los botones ---------- */
  const BOTONES = '.btn.btn--accent, .btn.btn--ghost';
  const envolver = (b) => {
    if (b.dataset.rueda || b.querySelector('.btn__t')) return;
    const textos = [...b.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if (textos.length !== 1) return;                  // botones raros (varios textos): se quedan como están
    const t = textos[0], txt = t.textContent.trim();
    const s = document.createElement('span');
    s.className = 'btn__t'; s.setAttribute('data-t', txt);
    const i = document.createElement('span'); i.textContent = txt; s.appendChild(i);
    b.replaceChild(s, t); b.dataset.rueda = '1';
  };
  const revisar = (n) => {
    if (n.nodeType !== 1) return;
    if (n.matches?.(BOTONES)) envolver(n);
    n.querySelectorAll?.(BOTONES).forEach(envolver);
  };
  const iniciar = () => {
    revisar(document.body);
    new MutationObserver((ms) => ms.forEach(m => {
      m.addedNodes.forEach(revisar);
      // si el código cambia el texto de un botón (p. ej. "Guardando…"), se vuelve a envolver
      if (m.type === 'childList' && m.target.matches?.(BOTONES) && !m.target.querySelector('.btn__t')) { delete m.target.dataset.rueda; envolver(m.target); }
    })).observe(document.body, { childList: true, subtree: true });
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', iniciar) : iniciar();

  /* ---------- Botones magnéticos (solo con mouse) ---------- */
  if (fino) {
    const IMAN = '.btn.btn--accent, .btn.btn--ghost, .portada__cta, .cat-btn';
    let act = null;
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || quieto()) return;
      const b = e.target.closest?.(IMAN);
      if (b !== act) { if (act) { act.style.removeProperty('--mgx'); act.style.removeProperty('--mgy'); act.classList.remove('is-iman'); } act = b; if (b) b.classList.add('is-iman'); }
      if (!b) return;
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      b.style.setProperty('--mgx', (dx * 6).toFixed(2) + 'px');
      b.style.setProperty('--mgy', (dy * 4).toFixed(2) + 'px');
      b.style.setProperty('--lx', ((dx + 1) * 50).toFixed(1) + '%');
    }, { passive: true });
    document.addEventListener('pointerleave', () => { if (act) { act.style.removeProperty('--mgx'); act.style.removeProperty('--mgy'); act.classList.remove('is-iman'); act = null; } });
  }

  /* ---------- Fondo: tres luces suaves que se mueven muy despacio ---------- */
  const aura = document.createElement('div');
  aura.className = 'maison-aura'; aura.setAttribute('aria-hidden', 'true');
  aura.innerHTML = '<i></i><i></i><i></i>';
  document.body.prepend(aura);

  /* ---------- Menú: el nombre de cada apartado rueda al pasar el mouse ---------- */
  const rodarMenu = () => document.querySelectorAll('.dock__lbl').forEach((l) => {
    if (l.querySelector('span')) return;
    const txt = l.textContent.trim(); l.setAttribute('data-t', txt);
    l.innerHTML = ''; const s = document.createElement('span'); s.textContent = txt; l.appendChild(s);
  });
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', rodarMenu) : rodarMenu();

  if (fino) {    /* Vitrina de la portada: las fotos se mueven a distintas profundidades */
    document.addEventListener('pointermove', (e) => {
      const v = document.querySelector('.portada__vitrina');
      if (!v || !root.classList.contains('en-portada') || quieto()) return;
      v.classList.add('is-sigue');
      v.style.setProperty('--px', ((e.clientX / innerWidth) - .5).toFixed(3));
      v.style.setProperty('--py', ((e.clientY / innerHeight) - .5).toFixed(3));
    }, { passive: true });
  }
})();
