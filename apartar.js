/* =========================================================
   Prendas SOBRE PEDIDO
   · SF.anuncioPedido(): anuncio al entrar a la ficha (fondo difuminado + X para cerrar).
   · SF.apartar(id, { size, color }): ventana para APARTAR una prenda (cliente con cuenta).
     La reserva queda en la tabla `reservas` (db/supabase-reservas.sql) y la base de datos
     avisa al panel y a los celulares de los administradores.
   ========================================================= */
(function () {
  const { $, $$, esc } = SF;
  const TIEMPO = { proveedor: '3 a 4 días hábiles', transporte: '3 días', total: '6 a 7 días hábiles' };
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // Capa reutilizable: fondo difuminado, tarjeta centrada, Esc / X / clic afuera para cerrar
  function capa(html, { clase = '', etiqueta = '' } = {}) {
    const prev = document.activeElement;
    const el = document.createElement('div');
    el.className = 'sfx ' + clase;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    if (etiqueta) el.setAttribute('aria-label', etiqueta);
    el.innerHTML = `<div class="sfx__velo" data-sfx-x></div><div class="sfx__card" tabindex="-1"><button type="button" class="sfx__x" data-sfx-x aria-label="Cerrar">${X}</button>${html}</div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('sfx-on');
    requestAnimationFrame(() => el.classList.add('is-in'));
    const card = $('.sfx__card', el);
    setTimeout(() => (card.querySelector('[autofocus]') || card).focus({ preventScroll: true }), 60);
    const onKey = (e) => {
      if (e.key === 'Escape') cerrar();
      if (e.key === 'Tab') { // el foco no se sale de la ventana
        const f = $$('button:not([disabled]),input,select,textarea,a[href]', card).filter(x => x.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    function cerrar() {
      if (el.classList.contains('is-out')) return;
      el.classList.remove('is-in'); el.classList.add('is-out');
      removeEventListener('keydown', onKey);
      setTimeout(() => { el.remove(); if (!$('.sfx')) document.documentElement.classList.remove('sfx-on'); prev?.focus?.({ preventScroll: true }); }, 280);
    }
    addEventListener('keydown', onKey);
    el.addEventListener('click', (e) => { if (e.target.closest('[data-sfx-x]')) cerrar(); });
    return { el, card, cerrar };
  }

  /* ---------- Anuncio de la ficha ---------- */
  SF.anuncioPedido = () => {
    if ($('.sfx--anuncio')) return;
    const { el } = capa(`
      <span class="sfx__kicker">Prenda sobre pedido</span>
      <h2 class="sfx__title">Hecha especialmente para ti</h2>
      <p class="sfx__lead">Esta prenda se hace <b>sobre pedido</b>. Cuando completes el pago de tu reserva, nuestro proveedor la envía en <b>${TIEMPO.proveedor}</b> y la transportadora tarda <b>${TIEMPO.transporte}</b> más.</p>
      <ol class="sfx__pasos" aria-label="Tiempos de entrega">
        <li><b>${TIEMPO.proveedor}</b><span>El proveedor la prepara y la despacha</span></li>
        <li><b>+ ${TIEMPO.transporte}</b><span>La transportadora te la lleva</span></li>
        <li class="is-total"><b>${TIEMPO.total}</b><span>En total, hasta tu puerta</span></li>
      </ol>
      <button type="button" class="btn btn--accent btn--block" data-sfx-x autofocus>Entendido, ver la prenda</button>`, { clase: 'sfx--anuncio', etiqueta: 'Prenda sobre pedido' });
    return el;
  };

  /* ---------- Apartar una prenda ---------- */
  const fmtTel = (d) => d && d.startsWith('57') && d.length === 12 ? `${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}` : d || '';

  async function guardar(datos) {
    const cfg = SF.config.supabase || {};
    if (!cfg.url) throw new Error('La tienda no está conectada a la base de datos.');
    const t = await SF.auth.token();
    if (!t) throw new Error('Tu sesión expiró. Inicia sesión de nuevo.');
    let r;
    try {
      r = await fetch(`${cfg.url}/rest/v1/rpc/crear_reserva`, {
        method: 'POST',
        headers: { apikey: cfg.anonKey, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
    } catch { throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(/crear_reserva|PGRST202|schema cache/i.test(j.message || '') ? 'Reservar prendas estará disponible muy pronto.' : (j.message || 'No pudimos reservar la prenda. Intenta de nuevo.'));
    return j; // { numero }
  }

  SF.apartar = (id, pre = {}) => {
    const p = SF.getProduct(id);
    if (!p || p.status !== 'active') return SF.toast('Esta prenda no está disponible', 'err');
    // Un doble toque (frecuente en celular) no abre dos ventanas una encima de otra
    if (document.querySelector('.sfx--apartar:not(.is-out)')) return;
    const u = SF.auth.user();
    const foto = p.images?.[0] ? `<img src="${esc(p.images[0])}" alt="" style="${SF.foto?.estilo?.(p.images[0]) || ''}">` : '';
    const cabeza = `<div class="apr__prenda"><div class="apr__foto">${foto}</div><div><span class="sfx__kicker">Reservar prenda</span><b class="apr__nombre">${esc(p.name)}</b><span class="apr__precio">${SF.money(p.price)}</span></div></div>`;

    // Sin sesión: la reserva queda a nombre de su cuenta (ya aceptó términos y privacidad)
    if (!u) {
      const { cerrar } = capa(`${cabeza}
        <p class="sfx__lead">Para reservar una prenda necesitas tu cuenta: así sabemos a quién encargarla y te escribimos para confirmar.</p>
        <div class="apr__btns"><button type="button" class="btn btn--accent btn--block" data-apr-auth="login" autofocus>Iniciar sesión</button><button type="button" class="btn btn--ghost btn--block" data-apr-auth="register">Crear cuenta</button></div>`, { clase: 'sfx--apartar', etiqueta: 'Reservar prenda' });
      $$('[data-apr-auth]').forEach(b => b.addEventListener('click', () => { const tab = b.dataset.aprAuth; cerrar(); setTimeout(() => SF.openAuth?.(tab), 300); }));
      return;
    }

    const cols = SF.colores(p);
    let color = pre.color || (cols.length === 1 ? cols[0].name : '');
    let size = pre.size || (p.sizes.length === 1 ? p.sizes[0] : '');
    const tel = fmtTel(SF.auth.cleanPhone(u.phone || ''));
    const { card, cerrar } = capa(`${cabeza}
      <form class="apr" novalidate>
        ${cols.length ? `<fieldset class="apr__grupo"><legend>Color <em data-apr-lbl="color">${color ? '— ' + esc(color) : '— elige uno'}</em></legend>
          <div class="apr__chips" role="radiogroup" aria-label="Color">${cols.map(c => `<button type="button" class="apr__chip apr__chip--color${c.name === color ? ' is-on' : ''}" role="radio" aria-checked="${c.name === color}" data-apr-color="${esc(c.name)}"><i style="--c:${c.hex}" class="${c.claro ? 'is-claro' : ''}"></i>${esc(c.name)}</button>`).join('')}</div></fieldset>` : ''}
        ${p.sizes.length ? `<fieldset class="apr__grupo"><legend>Talla <em data-apr-lbl="size">${size ? '— ' + esc(size) : '— elige una'}</em></legend>
          <div class="apr__chips" role="radiogroup" aria-label="Talla">${p.sizes.map(s => `<button type="button" class="apr__chip${s === size ? ' is-on' : ''}" role="radio" aria-checked="${s === size}" data-apr-size="${esc(s)}">${esc(s)}</button>`).join('')}</div></fieldset>` : ''}
        <div class="apr__fila">
          <label class="apr__campo apr__campo--qty"><span>Cantidad</span><select name="qty">${[1, 2, 3, 4, 5].map(n => `<option>${n}</option>`).join('')}</select></label>
          <label class="apr__campo"><span>Tu WhatsApp</span><input name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="300 123 4567" value="${esc(tel)}" required><small data-apr-tel></small></label>
        </div>
        <label class="apr__campo"><span>Detalles (opcional)</span><textarea name="nota" rows="2" maxlength="300" placeholder="Ej. la quiero para el 20 de diciembre, mido 1,65 m…"></textarea></label>
        <p class="apr__total">Valor de la reserva <b data-apr-total>${SF.money(p.price)}</b></p>
        <p class="apr__nota"><b>Tu reserva se completa con el pago.</b> Te escribimos por WhatsApp con el valor total y los datos para pagar; apenas lo recibamos encargamos tu prenda, y llega en <b>${TIEMPO.total}</b>.</p>
        <p class="apr__err" data-apr-err role="alert"></p>
        <button class="btn btn--accent btn--block" data-apr-ok>Reservar prenda</button>
      </form>`, { clase: 'sfx--apartar', etiqueta: 'Reservar ' + p.name });

    const f = $('form', card), err = $('[data-apr-err]', card), hint = $('[data-apr-tel]', card);
    const elegir = (tipo, val) => {
      if (tipo === 'color') color = val; else size = val;
      $$(`[data-apr-${tipo}]`, card).forEach(b => { const on = b.getAttribute(`data-apr-${tipo}`) === val; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
      const l = $(`[data-apr-lbl="${tipo}"]`, card); if (l) l.textContent = '— ' + val;
      $(`[data-apr-${tipo}]`, card)?.closest('.apr__grupo')?.classList.remove('is-falta');
      err.textContent = '';
    };
    card.addEventListener('click', (e) => {
      const c = e.target.closest('[data-apr-color]'); if (c) elegir('color', c.dataset.aprColor);
      const s = e.target.closest('[data-apr-size]'); if (s) elegir('size', s.dataset.aprSize);
    });
    f.qty.addEventListener('change', () => { $('[data-apr-total]', card).textContent = SF.money(p.price * (+f.qty.value || 1)); });
    f.tel.addEventListener('input', () => { const h = SF.auth.phoneHint(f.tel.value); hint.textContent = h.text; hint.classList.toggle('is-ok', h.ok); });
    const falta = (tipo, msg) => { err.textContent = msg; const g = $(`[data-apr-${tipo}]`, card)?.closest('.apr__grupo'); if (g) { g.classList.add('is-falta'); g.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 280 }); } };

    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (cols.length && !color) return falta('color', 'Elige el color que quieres.');
      if (p.sizes.length && !size) return falta('size', 'Elige tu talla.');
      const telefono = SF.auth.cleanPhone(f.tel.value);
      if (!telefono) { err.textContent = 'Escribe tu número de WhatsApp (10 dígitos).'; f.tel.focus(); return; }
      const b = $('[data-apr-ok]', card); b.disabled = true; b.textContent = 'Reservando…'; err.textContent = '';
      try {
        const r = await guardar({ p_producto: p.id, p_talla: size || '', p_color: color || '', p_cantidad: +f.qty.value || 1, p_telefono: telefono, p_nota: f.nota.value.trim() });
        SF.track?.('reserve', { productId: p.id, size, color });
        f.outerHTML = `<div class="apr__listo" role="status">
          <span class="apr__check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span>
          <h3>¡Recibimos tu reserva!</h3>
          <p>Reserva <b>${esc(r?.numero || '')}</b> · ${esc([size, color].filter(Boolean).join(' · '))}${+f.qty.value > 1 ? ` · ${f.qty.value} unidades` : ''}</p>
          <p class="apr__pago"><b>Falta un paso: el pago.</b> Te escribiremos al WhatsApp <b>${esc(fmtTel(telefono))}</b> con el valor y los datos para pagar. Tu reserva queda confirmada cuando recibamos el pago, y la prenda llega <b>${TIEMPO.total}</b> después.</p>
          <button type="button" class="btn btn--accent btn--block" data-sfx-x>Seguir viendo</button>
        </div>`;
      } catch (ex) { err.textContent = ex.message; b.disabled = false; b.textContent = 'Reservar prenda'; }
    });
    return { cerrar };
  };

  // Botón "Apartar" de las tarjetas del catálogo (en cualquier parte de la tienda)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-apartar]'); if (!b) return;
    e.preventDefault(); SF.apartar(b.dataset.apartar);
  });
})();
