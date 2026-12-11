/* =========================================================
   Prendas SOBRE PEDIDO
   · SF.anuncioPedido(): anuncio al entrar a la ficha (fondo difuminado + X para cerrar).
   · SF.apartar(id, { size, color }): ventana para RESERVAR una prenda (cliente con cuenta).
     Se paga al reservar (Wompi). Si no paga, la prenda no queda reservada. Con el pago
     aprobado la base de datos avisa al panel y a los celulares (db/supabase-reservas-wompi.sql).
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
    return j; // { numero, total, envio }
  }

  // Envío según la zona (SF.envio en config.js; la base de datos lo calcula igual y es la que manda)
  const envioDe = (sub, region, city) => SF.envio.costo({ region, city, subtotal: sub });

  /* Pago de la reserva con Wompi: el servidor firma el enlace con el total que dice la base de datos */
  SF.payReserva = async (numero, email) => {
    if (!SF.config.pagosEnLinea) throw new Error('El pago en línea no está disponible en este momento. Escríbenos por WhatsApp.');
    const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 70000); // el servidor gratis puede tardar en despertar
    try {
      const r = await fetch(SF.config.agentUrl + '/reserva/pagar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ numero, email: String(email || '').trim().toLowerCase() }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url || !/^https:\/\/checkout\.wompi\.co\/p\/\?/.test(j.url)) throw new Error(j.error || 'No pudimos abrir el pago. Intenta de nuevo.');
      SF.track?.('payment_started', { reserva: numero, provider: 'wompi' });
      location.href = j.url;
    } catch (e) {
      throw new Error(e.name === 'AbortError' ? 'El pago está tardando en responder. Intenta de nuevo en un momento.' : e.message);
    } finally { clearTimeout(to); }
  };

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
    const dir = u.address || {};   // se llena con la dirección guardada en su perfil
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
        <fieldset class="apr__grupo apr__envio"><legend>¿A dónde te la enviamos?</legend>
          ${SF.lugar ? SF.lugar.html({ region: dir.region, city: dir.city }) : ''}
          <label class="apr__campo"><span>Dirección</span><input name="line1" autocomplete="address-line1" maxlength="120" placeholder="Calle 10 # 20-30" value="${esc(dir.line1 || '')}" required></label>
          <label class="apr__campo"><span>Apartamento, barrio, referencias (opcional)</span><input name="line2" autocomplete="address-line2" maxlength="120" value="${esc(dir.line2 || '')}"></label>
        </fieldset>
        <label class="apr__campo"><span>Detalles (opcional)</span><textarea name="nota" rows="2" maxlength="300" placeholder="Ej. la quiero para el 20 de diciembre, mido 1,65 m…"></textarea></label>
        <div class="apr__total" data-apr-total></div>
        <p class="apr__nota"><b>Se paga al reservar.</b> Al tocar el botón se abre el pago seguro de Wompi (tarjeta, PSE, Nequi, Daviplata o Bancolombia). <b>Si no completas el pago, la prenda no queda reservada.</b> Con el pago aprobado la encargamos y llega en <b>${TIEMPO.total}</b>. Te enviamos el costo del envío a tu correo apenas reserves.</p>
        <p class="apr__err" data-apr-err role="alert"></p>
        <button class="btn btn--accent btn--block" data-apr-ok>Reservar y pagar</button>
        <p class="apr__seguro"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg> Pago procesado por Wompi (Bancolombia). SF Urban no ve ni guarda los datos de tu tarjeta.</p>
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
    const zona = () => ({ region: f.querySelector('input[type=hidden][name=region]')?.value || '', city: f.querySelector('input[type=hidden][name=city]')?.value || '' });
    const pintarTotal = () => {
      const q = +f.qty.value || 1, sub = p.price * q, z = zona(), e = envioDe(sub, z.region, z.city);
      const envTxt = e.gratis ? 'Gratis' : e.conocido ? SF.money(e.valor) : 'Elige tu ciudad';
      $('[data-apr-total]', card).innerHTML = `<span><i>Prenda${q > 1 ? 's' : ''} (${q})</i><b>${SF.money(sub)}</b></span><span><i>Envío${e.conocido ? ` a ${esc(e.zona)}` : ''}</i><b>${envTxt}</b></span><span class="is-total"><i>Total a pagar</i><b>${e.conocido || e.gratis ? SF.money(sub + e.valor) : '—'}</b></span>`;
      $('[data-apr-ok]', card).textContent = e.conocido || e.gratis ? `Reservar y pagar · ${SF.money(sub + e.valor)}` : 'Reservar y pagar';
    };
    pintarTotal();
    f.qty.addEventListener('change', pintarTotal);
    // Al elegir departamento o municipio, el envío se recalcula al instante
    f.addEventListener('change', (e) => { if (e.target.closest('[data-lugar]')) pintarTotal(); });
    f.addEventListener('focusout', (e) => { if (e.target.closest('[data-lugar]')) setTimeout(pintarTotal, 0); });
    f.tel.addEventListener('input', () => { const h = SF.auth.phoneHint(f.tel.value); hint.textContent = h.text; hint.classList.toggle('is-ok', h.ok); });
    const falta = (tipo, msg) => { err.textContent = msg; const g = $(`[data-apr-${tipo}]`, card)?.closest('.apr__grupo'); if (g) { g.classList.add('is-falta'); g.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 280 }); } };

    let ultima = { clave: '', numero: '' };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (cols.length && !color) return falta('color', 'Elige el color que quieres.');
      if (p.sizes.length && !size) return falta('size', 'Elige tu talla.');
      const telefono = SF.auth.cleanPhone(f.tel.value);
      if (!telefono) { err.textContent = 'Escribe tu número de WhatsApp (10 dígitos).'; f.tel.focus(); return; }
      const lugarMal = SF.lugar?.revisar(f);
      if (lugarMal) { err.textContent = lugarMal.msg; lugarMal.el.focus(); return; }
      const z = zona(), line1 = f.line1.value.trim(), line2 = f.line2.value.trim();
      if (!z.region || !z.city) { err.textContent = 'Elige tu departamento y tu ciudad para calcular el envío.'; return; }
      if (line1.length < 5) { err.textContent = 'Escribe la dirección de entrega.'; f.line1.focus(); return; }
      if (!SF.config.pagosEnLinea) { err.textContent = 'El pago en línea no está disponible en este momento. Escríbenos por WhatsApp y te ayudamos.'; return; }
      const b = $('[data-apr-ok]', card), txt = b.textContent; b.disabled = true; b.textContent = 'Abriendo el pago…'; err.textContent = '';
      // Si el pago falló y reintenta con los mismos datos, se paga la MISMA reserva (no se crea otra)
      const clave = [size, color, f.qty.value, telefono, z.region, z.city, line1, line2].join('|');
      let numero = ultima.clave === clave ? ultima.numero : '';
      try {
        if (!numero) {
        // Si no tenía dirección guardada, se le ofrece guardarla en su perfil para la próxima vez
        if (!dir.line1 && SF.auth.updateProfile) SF.auth.updateProfile({ address: { line1, line2, city: z.city, region: z.region } })?.catch?.(() => {});
        const r = await guardar({ p_producto: p.id, p_talla: size || '', p_color: color || '', p_cantidad: +f.qty.value || 1, p_telefono: telefono, p_nota: f.nota.value.trim(),
          p_direccion: [line1, line2].filter(Boolean).join(' · '), p_region: z.region, p_ciudad: z.city });
        numero = r?.numero || ''; ultima = { clave, numero };
        SF.track?.('reserve', { productId: p.id, size, color });
        }
        await SF.payReserva(numero, u.email);   // lleva a la ventana segura de Wompi
      } catch (ex) {
        err.textContent = numero ? `${ex.message} Puedes completar el pago desde tu perfil (Reservas).` : ex.message;
        b.disabled = false; b.textContent = txt;
      }
    });
    return { cerrar };
  };

  // Botón "Apartar" de las tarjetas del catálogo (en cualquier parte de la tienda)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-apartar]'); if (!b) return;
    e.preventDefault(); SF.apartar(b.dataset.apartar);
  });
})();
