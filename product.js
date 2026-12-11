/* =========================================================
   Página de producto: galería con zoom, tallas con stock,
   añadir al carrito, favoritos y detalles.
   ========================================================= */
(function () {
  const { $, $$, esc, icon } = SF;
  SF.mountStylePanel();
  SF.mountLayout();

  const id = new URLSearchParams(location.search).get('id') || 'p-0001';
  const ICR = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v16l-5-3.6L7 20z"/></svg>';
  const root = $('[data-pdp]');
  let shownJson = null, tracked = false;

  // Se pinta al cargar y otra vez si la prenda cambia en la base de datos (precio, stock, fotos…)
  function show() {
  const p = SF.getProduct(id);
  const json = JSON.stringify(p || null);
  if (json === shownJson) return;
  shownJson = json;

  if (!p || p.status !== 'active') {
    root.innerHTML = `<div class="success" style="padding-top:calc(var(--header-h) + 80px)"><h1 class="display h-m">Esta prenda <span class="serif">aún no llega</span></h1><p class="muted">Estamos preparando nuevas piezas. Mientras tanto, mira lo que ya está disponible.</p><a class="btn btn--accent" href="index.html#explorar">Explorar ${icon.arrow}</a></div>`;
    return;
  }
  document.title = `${p.name} — SF Urban`;
  if (!tracked) { SF.track('product_view', { productId: p.id }); tracked = true; }

  let size = null;
  const cols = SF.colores(p);
  const wish = SF.wish.has(p.id);
  // Galería: primero las fotos y luego los videos de la prenda
  const vids = (p.videos || []).filter(Boolean);
  const media = [...p.images.map(src => ({ src })), ...vids.map(src => ({ src, video: true }))];
  // Miniaturas: en maison van FUERA de la foto (columna al lado en PC, fila debajo en celular) para ver la prenda completa
  const fuera = !!SF.disenoMaison;
  const miniaturas = media.length > 1 ? `<div class="pdp__thumbs${fuera ? ' pdp__thumbs--fuera' : ''}">${media.map((m, k) => m.video
        ? `<button class="pdp__thumb--video" data-thumb="${k}" aria-label="Video ${k - p.images.length + 1}"><video src="${esc(m.src)}#t=0.5" muted playsinline preload="metadata"></video><span class="pdp__play" aria-hidden="true"></span></button>`
        : `<button class="${k ? '' : 'is-on'}" data-thumb="${k}" aria-label="Foto ${k + 1}"><img src="${m.src}" alt="" loading="lazy" style="${SF.foto.estilo(m.src)}"></button>`).join('')}</div>` : '';
  root.innerHTML = `
  <div class="pdp">
    ${fuera ? `<div class="pdp__galeria${media.length > 1 ? ' tiene-miniaturas' : ''}">` : ''}
    <div class="pdp__gallery" data-zoom aria-label="Imagen del producto. Haz clic para ampliar.">
      <div class="ring" aria-hidden="true"></div>
      ${p.images[0] ? `<img src="${p.images[0]}" alt="${esc(p.name)}" style="${SF.foto.estilo(p.images[0])}">` : ''}
      ${vids.length ? `<video class="pdp__video" playsinline muted loop controls preload="none" hidden></video>` : ''}
      ${fuera ? '' : miniaturas}
      ${media.length > 1 ? `
      <button type="button" class="pdp__nav pdp__nav--prev" data-media-step="-1" aria-label="Foto o video anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="pdp__nav pdp__nav--next" data-media-step="1" aria-label="Foto o video siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      <span class="pdp__count" aria-live="polite"><b data-media-n>1</b> / ${media.length}</span>` : ''}
    </div>
    ${fuera ? `${miniaturas}</div>` : ''}
    <div class="pdp__info">
      <nav class="crumbs" aria-label="Migas de pan"><a href="index.html#inicio">Inicio</a> / <a href="index.html#explorar">Explorar</a> / <span>${esc(p.name)}</span></nav>
      <div class="card__badges" style="position:static;margin-bottom:14px">${p.badges.map((b, k) => `<span class="tag ${k ? '' : 'tag--accent'}">${esc(b)}</span>`).join('')}</div>
      <h1 class="display">${esc(p.name)}</h1>
      <div class="pdp__price">${SF.money(p.price)}${p.compareAt ? ` <s class="muted" style="font-size:.6em">${SF.money(p.compareAt)}</s>` : ''}</div>
      ${p.drop ? `<p class="muted">${esc(p.drop)}</p>` : ''}
      <p>${esc(p.description)}</p>
      ${cols.length ? `
      <div class="pdp__opt"><span>Color <span class="muted" data-color-lbl>— ${cols.length === 1 ? esc(cols[0].name) : 'elige uno'}</span></span><span class="muted pdp__obl">Obligatorio</span></div>
      <div class="tonos tonos--elegir" role="radiogroup" aria-label="Color (obligatorio)">${cols.map((c, k) => `<button type="button" class="tono${c.claro ? ' tono--claro' : ''}${cols.length === 1 ? ' is-on' : ''}" role="radio" aria-checked="${cols.length === 1}" data-color="${esc(c.name)}" style="--c:${c.hex};--k:${k}"><i aria-hidden="true"></i><span>${esc(c.name)}</span></button>`).join('')}</div>` : ''}

      <div class="pdp__opt"><span>Talla <span class="muted" data-size-lbl>— elige una</span></span><button class="link-btn" data-soon="Guía de tallas">Guía de tallas</button></div>
      <div class="sizes" role="radiogroup" aria-label="Talla">
        ${p.sizes.map(s => `<button class="size" role="radio" aria-checked="false" data-size="${s}" ${p.stock?.[s] ? '' : 'disabled'}>${s}</button>`).join('')}
      </div>
      <p class="muted" style="font-size:13px;margin-top:8px" data-stock></p>

      ${SF.comprasActivas() ? `
      <div class="pdp__actions">
        <button class="btn btn--accent btn--block" data-add>Añadir al carrito ${icon.cart}</button>
        <button class="icon-btn ${wish ? 'is-on' : ''}" data-wish="${p.id}" aria-pressed="${wish}" aria-label="Guardar en favoritos">${icon.heart}</button>
        <button class="btn btn--ghost btn--block pdp__comprar" data-comprar>Comprar ahora</button>
      </div>
      ${SF.apartar ? `<button type="button" class="btn btn--ghost btn--block pdp__reservar pdp__reservar--sec" data-apartar-pdp>${ICR} Reservar esta prenda</button>` : ''}` : `
      <div class="pdp__actions pdp__actions--res">
        ${SF.apartar ? `<button type="button" class="btn btn--accent btn--block pdp__reservar" data-apartar-pdp>${ICR} Reservar esta prenda</button>` : ''}
        <button type="button" class="icon-btn pdp__cartbtn" data-add aria-label="Añadir al carrito" title="Añadir al carrito">${icon.cart}</button>
        <button class="icon-btn ${wish ? 'is-on' : ''}" data-wish="${p.id}" aria-pressed="${wish}" aria-label="Guardar en favoritos" title="Guardar en favoritos">${icon.heart}</button>
      </div>
      <p class="pdp__pronto-linea"><span>Comprar en línea</span><i aria-hidden="true"></i><em>Próximamente</em></p>
      <p class="pdp__reservar-nota">Eliges talla y color y pagas ahí mismo con Wompi (tarjeta, PSE, Nequi, Daviplata o Bancolombia). <b>Si no pagas, la prenda no queda reservada.</b></p>`}

      <div class="perks">
        <div><b>Envío</b>Llega en 6 a 7 días hábiles · ${(() => { const z = SF.envio.delCliente(), r = SF.envio.rango(); const costo = z.region ? `a ${esc([z.city, z.region].filter(Boolean).join(', '))}: ${SF.money(SF.envio.zona(z.region, z.city).valor)}` : (r.min === r.max ? SF.money(r.min) : `según tu ciudad, desde ${SF.money(r.min)}`); return costo + (r.gratisDesde ? ` · gratis desde ${SF.money(r.gratisDesde)}` : ''); })()}</div>
        <div><b>Pago seguro</b>${SF.config.pagosEnLinea ? (SF.ajustes?.pagos?.contraentrega ? 'En línea con Wompi o contra entrega' : 'En línea con Wompi: tarjeta, PSE, Nequi o Bancolombia') : 'Muy pronto en línea'}</div>
      </div>

      <details class="acc" open><summary>Detalles</summary><ul>${(p.features || []).map(f => `<li><strong>${esc(f.title)}:</strong> ${esc(f.text)}</li>`).join('')}</ul></details>
      ${p.cuidado ? `<details class="acc"><summary>Material y cuidado</summary><p class="muted">${esc(p.cuidado).replace(/\n/g, '<br>')}</p></details>` : ''}
      <details class="acc"><summary>Envíos</summary><p class="muted">Esta prenda se hace <b>sobre pedido</b>: nuestro proveedor la despacha en 3 a 4 días hábiles y la transportadora tarda unos 3 días más. En total te llega en <b>6 a 7 días hábiles</b>, a todo Colombia. Revisa bien las medidas antes de comprar: no hacemos cambios por talla.</p></details>
    </div>
  </div>
  `;

  const lbl = $('[data-size-lbl]'), stock = $('[data-stock]');
  $$('.size').forEach(b => b.addEventListener('click', () => {
    size = b.dataset.size;
    $$('.size').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', x === b); });
    lbl.textContent = '— ' + size;
    const n = p.stock?.[size] || 0;
    stock.textContent = n <= 5 ? `¡Solo quedan ${n} en talla ${size}!` : 'Disponible';
  }));

  // Color: obligatorio cuando la prenda tiene colores (si solo hay uno, queda elegido)
  let color = cols.length === 1 ? cols[0].name : '';
  const colorLbl = $('[data-color-lbl]');
  $$('[data-color]').forEach(b => b.addEventListener('click', () => {
    color = b.dataset.color;
    $$('[data-color]').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', x === b); });
    if (colorLbl) colorLbl.textContent = '— ' + color;
    $('.tonos--elegir')?.classList.remove('is-falta');
  }));

  const sacude = (s) => {
    SF.irA ? SF.irA(s, { offset: -innerHeight / 3 }) : s.scrollIntoView({ behavior: 'smooth', block: 'center' });
    s.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 320 });
  };
  const pideTalla = () => { SF.toast('Elige una talla primero', 'err'); sacude($('.sizes')); };
  const pideColor = () => { SF.toast('Elige un color primero', 'err'); const t = $('.tonos--elegir'); t.classList.add('is-falta'); sacude(t); };
  // Revisa que ya eligió color y talla; si falta algo, lo señala y devuelve false
  const listo = () => { if (cols.length && !color) { pideColor(); return false; } if (!size) { pideTalla(); return false; } return true; };
  const detalle = () => [size, color].filter(Boolean).join(' · ');
  // Comprar ahora: la deja en el carrito (si ya estaba en esa talla y color, no suma otra) y va directo a pagar
  $$('[data-comprar]').forEach(b => b.addEventListener('click', () => {
    if (!listo()) return;
    try {
      if (!SF.cart.has(p.id, size, color)) SF.cart.add(p.id, size, 1, color);
      SF.track?.('buy_now', { productId: p.id, size, color });
      location.href = 'checkout.html';
    } catch (ex) { SF.toast(ex.message, 'err'); }
  }));

  $$('[data-add]').forEach(b => b.addEventListener('click', () => {
    if (!listo()) return;
    try { SF.cart.add(p.id, size, 1, color); SF.bump();
      // El recuadro del carrito se marca un momento, como el de favoritos
      if (b.classList.contains('pdp__cartbtn')) { b.classList.remove('is-added'); void b.offsetWidth; b.classList.add('is-added'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('is-added'), 1600); }
      SF.toast(SF.auth.nick() ? `${SF.auth.nick()}, ${p.name} (${detalle()}) ya está en tu carrito` : `${p.name} (${detalle()}) en tu carrito`, 'ok', { label: 'Ver carrito', href: 'index.html#carrito' }); }
    catch (ex) { SF.toast(ex.message, 'err'); }
  }));

  // Apartar: abre la ventana de reserva con la talla y el color que ya eligió
  $('[data-apartar-pdp]')?.addEventListener('click', () => SF.apartar(p.id, { size, color }));

  // Zoom que sigue al cursor
  const g = $('[data-zoom]'), img = $(':scope > img', g), video = $('.pdp__video', g);
  $$('[data-thumb]').forEach(b => b.addEventListener('click', (e) => {
    e.stopPropagation(); g.classList.remove('is-zoom');
    const m = media[+b.dataset.thumb];
    if (m.video) {
      if (img) img.hidden = true;
      video.hidden = false; g.classList.add('is-video');
      if (video.dataset.src !== m.src) { video.src = m.src; video.dataset.src = m.src; }
      video.play().catch(() => {});
    } else {
      if (video) { video.pause(); video.hidden = true; }
      g.classList.remove('is-video');
      if (img) { img.hidden = false; img.src = m.src; SF.foto.aplicar(img, m.src); }
    }
    $$('[data-thumb]').forEach(x => x.classList.toggle('is-on', x === b));
    const n = $('[data-media-n]', g); if (n) n.textContent = +b.dataset.thumb + 1;
    // pequeña animación al cambiar
    (m.video ? video : img)?.animate([{ opacity: 0, transform: `translateX(${(b._dir || 0) * 24}px) scale(.98)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
  }));
  // Flechas ‹ › (y deslizar con el dedo / teclas ← →): foto o video anterior y siguiente
  const step = (d) => {
    const th = $$('[data-thumb]'); if (th.length < 2) return;
    const cur = th.findIndex(x => x.classList.contains('is-on'));
    const next = th[(Math.max(0, cur) + d + th.length) % th.length];
    next._dir = d; next.click(); next._dir = 0;
  };
  $$('[data-media-step]', g).forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); step(+b.dataset.mediaStep); }));
  let tx = null;
  g.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
  g.addEventListener('touchend', (e) => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1); }, { passive: true });
  if (!show._keys) { show._keys = true; addEventListener('keydown', (e) => { if (e.target.closest?.('input,textarea,select') || !$('[data-zoom]')) return; if (e.key === 'ArrowRight') $('[data-media-step="1"]')?.click(); if (e.key === 'ArrowLeft') $('[data-media-step="-1"]')?.click(); }); }
  if (!img) return;
  // El punto de zoom solo sigue al cursor mientras la foto está ampliada (si no, respeta el encuadre del panel)
  const seguir = (e) => { const r = g.getBoundingClientRect(); img.style.setProperty('--zx', ((e.clientX - r.left) / r.width) * 100 + '%'); img.style.setProperty('--zy', ((e.clientY - r.top) / r.height) * 100 + '%'); };
  const soltar = () => { g.classList.remove('is-zoom'); img.style.removeProperty('--zx'); img.style.removeProperty('--zy'); };
  g.addEventListener('click', (e) => { if (g.classList.contains('is-video') || e.target.closest('video')) return; if (g.classList.contains('is-zoom')) return soltar(); seguir(e); g.classList.add('is-zoom'); });
  g.addEventListener('mousemove', (e) => { if (g.classList.contains('is-zoom')) seguir(e); });
  g.addEventListener('mouseleave', soltar);
  }

  show();
  addEventListener('sf:catalog', show);
  // Si los admins habilitan o apagan las compras, los botones cambian solos
  addEventListener('sf:ajustes', () => { shownJson = null; show(); });
  // Anuncio al entrar a la ficha: la prenda se hace sobre pedido (se cierra con la X)
  if (SF.getProduct(id)?.status === 'active') SF.anuncioPedido?.();
})();
