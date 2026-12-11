/* =========================================================
   Checkout: datos de contacto + dirección + resumen.
   El pedido se crea en estado "pendiente de pago".
   PUNTO DE INTEGRACIÓN DE PAGOS: ver comentario en onSubmit.
   ========================================================= */
(function () {
  const { $, esc, icon } = SF;
  SF.mountStylePanel();
  SF.mountLayout();
  const root = $('[data-checkout]');

  function render() {
    // Compras en "Próximamente" (se habilitan en el panel): aquí no se puede pagar todavía
    if (!SF.comprasActivas()) {
      root.innerHTML = `<div class="success" style="padding-top:calc(var(--header-h) + 80px)"><h1 class="display h-m">Comprar en línea · <span class="serif">próximamente</span></h1><p class="muted">Por ahora puedes <b>reservar</b> tus prendas desde la ficha de cada una. Se paga al reservar, en la ventana segura de Wompi: si no completas el pago, la prenda no queda reservada.</p><a class="btn btn--accent" href="index.html#explorar">Ver prendas ${icon.arrow}</a></div>`;
      return;
    }
    const lines = SF.cart.detailed();
    if (!lines.length) {
      root.innerHTML = `<div class="success" style="padding-top:calc(var(--header-h) + 80px)"><div class="empty__icon">${icon.cart}</div><h1 class="display h-m">Tu carrito está <span class="serif">vacío</span></h1><a class="btn btn--accent" href="index.html#explorar">Explorar ${icon.arrow}</a></div>`;
      return;
    }
    const u = SF.auth.user() || {}; const a = u.address || {}; const t = SF.cart.totals();
    // Si el único medio activo es Wompi, no se pregunta: el botón lleva directo al pago
    const metodos = SF.PAY_METHODS.filter(m => !m.hidden && !m.soon);
    const soloWompi = metodos.length === 1 && metodos[0].id === 'wompi';
    const pagoUI = soloWompi ? `
            <input type="hidden" name="payment" value="wompi">
            <div class="pay-wompi">
              <span class="pay-wompi__ic">${icon.card || ''}</span>
              <div><b>Pago seguro con Wompi (Bancolombia)</b><small>Tarjeta débito o crédito, PSE, Nequi, Daviplata o Bancolombia. Al tocar <b>Ir a pagar</b> se abre la ventana segura de Wompi; SF Urban nunca ve ni guarda los datos de tu tarjeta.</small></div>
            </div>` : `
            <div class="pay-opts pay-opts--choose" role="radiogroup" aria-label="Método de pago">
              ${SF.PAY_METHODS.filter(m => !m.hidden).map(m => `<label class="pay-opt ${m.soon ? 'is-soon' : ''}"><input type="radio" name="payment" value="${m.id}" ${m.soon ? 'disabled' : ''} ${!m.soon && m.online ? 'checked' : ''}><span class="pay-opt__t">${m.label}</span><small>${m.hint}${m.soon ? ' · <b>No disponible por ahora</b>' : ''}</small></label>`).join('')}
            </div>
            <p class="notice" style="margin-top:14px">${SF.config.pagosEnLinea ? '<strong>Pago en línea:</strong> pagas con tarjeta, PSE, Nequi, Daviplata o Bancolombia en la ventana segura de Wompi (Bancolombia); SF Urban nunca ve ni guarda los datos de tu tarjeta.' + (SF.ajustes.pagos.contraentrega || SF.ajustes.pagos.efectivo ? ' Con contra entrega o efectivo, confirmas tu pedido y te escribimos por WhatsApp para coordinar.' : '') : 'Confirmas tu pedido y te escribimos por WhatsApp para coordinar el pago y la entrega.'}</p>`;
    root.innerHTML = `
      <div class="page-head"><span class="eyebrow">Paso final</span><h1 class="display h-m mt-1">${SF.auth.nick() ? `Ya casi es tuyo, <span class="serif">${esc(SF.auth.nick())}</span>` : 'Finalizar <span class="serif">compra</span>'}</h1></div>
      ${SF.config.pagosModoPruebas ? '<p class="notice" style="margin-bottom:16px"><strong>Modo pruebas de pago activo en este navegador.</strong> Con Wompi en pruebas no se cobra dinero real. Para salir, abre la tienda con <code>?pagopruebas=0</code>.</p>' : ''}
      <div class="checkout">
        <form class="form" data-form novalidate>
          ${u.id ? '' : `<div class="notice">¿Ya tienes cuenta? <button type="button" class="link-btn" data-login>Inicia sesión</button> para guardar tu pedido y tus datos.</div>`}
          <div class="panel">
            <h2><i>1</i>Contacto</h2>
            <div class="form" style="gap:12px">
              <label>Nombre completo<input name="name" autocomplete="name" value="${esc(u.name || '')}" required></label>
              <div class="form-row">
                <label>Correo<input name="email" type="email" autocomplete="email" value="${esc(u.email || '')}" required></label>
                <label>Celular<input name="phone" type="tel" autocomplete="tel" value="${esc(u.phone || '')}" required></label>
              </div>
            </div>
          </div>
          <div class="panel">
            <h2><i>2</i>Envío</h2>
            <div class="form" style="gap:12px">
              <label>Dirección<input name="line1" autocomplete="address-line1" value="${esc(a.line1 || '')}" required></label>
              <label>Apartamento, barrio, referencias <span class="muted">(opcional)</span><input name="line2" autocomplete="address-line2" value="${esc(a.line2 || '')}"></label>
              ${SF.lugar.html({ region: a.region, city: a.city })}
              <label>Notas del pedido <span class="muted">(opcional)</span><textarea name="notes"></textarea></label>
              ${u.id ? '<label class="check"><input type="checkbox" name="save"> Guardar esta dirección en mi cuenta para próximas compras (opcional)</label>' : ''}
              <p class="legal-note">Usamos estos datos solo para entregarte el pedido y contactarte sobre él.</p>
            </div>
          </div>
          <div class="panel">
            <h2><i>3</i>${soloWompi ? 'Pago' : '¿Cómo quieres pagar?'}</h2>
            ${pagoUI}
          </div>
          <div class="panel">
            <h2><i>4</i>Confirmación</h2>
            <div class="form" style="gap:10px">${SF.legalChecks()}</div>
            <p class="legal-note legal-note--mini">No hacemos cambios ni devoluciones voluntarias. Aplican solo los derechos de ley (retracto, garantía y reversión del pago): <a href="${SF.config.legal.docs.reembolsos}" target="_blank" rel="noopener">condiciones de compra</a>.</p>
          </div>
          <p class="form-error" data-error></p>
          <button class="btn btn--accent btn--block" type="submit" data-pay-btn>${soloWompi || SF.config.pagosEnLinea ? 'Ir a pagar' : 'Confirmar pedido'} · ${SF.money(t.total)}</button>
        </form>

        <aside class="panel summary">
          <h2>Resumen</h2>
          ${lines.map(l => `
          <div class="cart-line" style="grid-template-columns:64px 1fr auto">
            <div class="cart-line__img"><img src="${l.product.images[0]}" alt=""></div>
            <div class="cart-line__info"><span class="cart-line__name">${esc(l.product.name)}</span><span class="muted">Talla ${esc(l.size)} · x${l.qty}</span>${SF.cart.colorHtml(l)}</div>
            <strong>${SF.money(l.lineTotal)}</strong>
          </div>`).join('')}
          <div style="display:grid;gap:8px;margin-top:16px">
            <div class="sum-row"><span>Subtotal</span><span>${SF.money(t.subtotal)}</span></div>
            ${t.discount ? `<div class="sum-row sum-row--loyal"><span>${SF.isoSVG} Tarjeta SF Club · 60%</span><span>−${SF.money(t.discount)}</span></div>` : ''}
            <div class="sum-row muted" data-sum-envio>${envioFila(t)}</div>
            <div class="sum-row sum-row--total"><span>Total</span><span data-sum-total>${SF.money(totalVisible(t))}</span></div>
            <p class="legal-note envio-nota" data-sum-envio-nota>${envioNota(t)}</p>
            <p class="legal-note">Precios en pesos colombianos (COP), con impuestos incluidos. El total es lo único que pagas.</p>
          </div>
        </aside>
      </div>`;
    $('[data-login]')?.addEventListener('click', () => SF.openAuth('login'));
    $('[data-form]').addEventListener('submit', onSubmit);
    // El botón dice "Ir a pagar" con Wompi y "Confirmar pedido" con contra entrega o efectivo
    $('[data-form]').addEventListener('change', (e) => {
      if (e.target.name === 'payment') return pintarBoton();
      // Al elegir departamento o municipio, el envío y el total se recalculan al instante
      if (e.target.closest('[data-lugar]')) actualizarEnvio();
    });
    $('[data-form]').addEventListener('focusout', (e) => { if (e.target.closest('[data-lugar]')) setTimeout(actualizarEnvio, 0); });
    actualizarEnvio();
  }

  /* ---------- Envío según la zona elegida (SF.envio; la base de datos calcula lo mismo) ---------- */
  // Sin ciudad elegida todavía, el total se muestra sin envío (la nota explica que depende de la zona)
  const totalVisible = (t) => (t.envio?.conocido || t.envio?.gratis ? t.total : t.total - t.shipping);
  const lugarDe = () => { const f = $('[data-form]'); return { region: f?.querySelector('input[type=hidden][name=region]')?.value || '', city: f?.querySelector('input[type=hidden][name=city]')?.value || '' }; };
  const envioFila = (t) => `<span>Envío${t.envio?.conocido ? ` <small>a ${esc(t.envio.zona)}</small>` : ''}</span><span>${t.envio?.gratis ? 'Gratis' : t.envio?.conocido ? SF.money(t.shipping) : 'Elige tu ciudad'}</span>`;
  const envioNota = (t) => {
    const e = t.envio || {};
    if (e.gratis) return '¡Tu envío es gratis!';
    if (!e.conocido) { const r = SF.envio.rango(); return `El envío depende de tu departamento y ciudad${r.min === r.max ? ` (${SF.money(r.min)})` : ` (de ${SF.money(r.min)} a ${SF.money(r.max)})`}${e.gratisDesde ? `. Gratis desde ${SF.money(e.gratisDesde)}` : ''}.`; }
    return e.faltaGratis ? `Te faltan ${SF.money(e.faltaGratis)} para envío gratis.` : '';
  };
  function pintarBoton() {
    const f = $('[data-form]'), b = $('[data-pay-btn]'); if (!f || !b || b.disabled) return;
    const pago = f.querySelector('[name="payment"]:checked')?.value || f.querySelector('input[type=hidden][name=payment]')?.value;
    b.textContent = `${pago === 'wompi' || (!pago && SF.config.pagosEnLinea) ? 'Ir a pagar' : 'Confirmar pedido'} · ${SF.money(totalVisible(SF.cart.totals(lugarDe())))}`;
  }
  function actualizarEnvio() {
    const t = SF.cart.totals(lugarDe());
    const fila = $('[data-sum-envio]'); if (fila) fila.innerHTML = envioFila(t);
    const nota = $('[data-sum-envio-nota]'); if (nota) nota.textContent = envioNota(t);
    const tot = $('[data-sum-total]'); if (tot) tot.textContent = SF.money(totalVisible(t));
    pintarBoton();
  }

  async function onSubmit(e) {
    e.preventDefault(); const f = e.target; const err = $('[data-error]'); err.textContent = '';
    const bad = [...f.querySelectorAll('input[required]:not([type=checkbox]), textarea[required]')].find(i => !i.value.trim());
    if (bad) { err.textContent = 'Completa los campos obligatorios.'; bad.focus(); return; }
    const lugarMal = SF.lugar.revisar(f);
    if (lugarMal) { err.textContent = lugarMal.msg; lugarMal.el.focus(); return; }
    const d = Object.fromEntries(new FormData(f));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) { err.textContent = 'Revisa el correo.'; f.email.focus(); return; }
    if (!d.payment) { err.textContent = 'Elige cómo quieres pagar.'; f.querySelector('[name="payment"]:not(:disabled)')?.focus(); return; }
    if (!f.c_terminos.checked) { err.textContent = 'Para continuar debes aceptar los Términos y condiciones.'; f.c_terminos.focus(); return; }
    if (!f.c_privacidad.checked) { err.textContent = 'Para continuar debes autorizar el tratamiento de tus datos (Política de privacidad).'; f.c_privacidad.focus(); return; }
    if (!f.c_mayoria_edad.checked) { err.textContent = 'Debes ser mayor de 18 años para comprar.'; f.c_mayoria_edad.focus(); return; }
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    if (d.payment === 'wompi') btn.innerHTML = '<span class="btn-spin" aria-hidden="true"></span> Abriendo el pago seguro…';
    const u0 = SF.auth.user();
    // Prueba de la autorización, ligada al correo del pedido
    await SF.consent.record({
      form: 'checkout', email: d.email.trim().toLowerCase(), userId: u0?.id || null,
      items: [{ purpose: 'terminos', granted: true }, { purpose: 'privacidad', granted: true }, { purpose: 'mayoria_edad', granted: true }],
    });
    const address = { line1: d.line1, line2: d.line2, city: d.city, region: d.region };
    if (d.save && u0) SF.auth.updateProfile({ address, phone: d.phone });

    // ▶ AQUÍ se conectará la pasarela de pagos:
    //   1) crear pedido en el servidor  2) crear sesión de pago  3) redirigir al proveedor
    //   4) webhook del proveedor actualiza el estado del pedido a "paid".
    let order;
    try { order = await SF.orders.create({ customer: { name: d.name, email: d.email, phone: d.phone }, address, notes: d.notes, paymentMethod: d.payment }); }
    catch (ex) { err.textContent = ex.message; btn.disabled = false; btn.textContent = `${d.payment === 'wompi' ? 'Ir a pagar' : 'Confirmar pedido'} · ${SF.money(SF.cart.totals().total)}`; return; }

    // Pago en línea: el pedido queda guardado y se va directo a la ventana segura de Wompi
    if (d.payment === 'wompi') return goPay(order, d.email);
    root.innerHTML = `
      <div class="success" style="padding-top:calc(var(--header-h) + 60px)">
        <div class="success__check"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
        <span class="eyebrow">Pedido ${esc(order.number)}</span>
        <h1 class="display h-m">¡Gracias, <span class="serif">${esc(SF.auth.nick() || d.name.split(' ')[0])}</span>!</h1>
        <p class="muted" style="max-width:480px">Tu pedido quedó confirmado por ${SF.money(order.total)}. Te escribiremos a ${esc(d.email)} para coordinar el pago y el envío.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">
          ${SF.auth.user() ? `<a class="btn btn--accent" href="index.html#perfil">Ver mis pedidos</a>` : `<button class="btn btn--accent" data-reg>Crear cuenta para seguir tu pedido</button>`}
          <a class="btn btn--ghost" href="index.html#inicio">Volver al inicio</a>
        </div>
      </div>`;
    $('[data-reg]')?.addEventListener('click', () => SF.openAuth('register'));
    SF.irA ? SF.irA(0) : scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Lleva a Wompi. Si algo falla, el pedido sigue reservado y se puede reintentar.
  async function goPay(order, email) {
    root.innerHTML = `
      <div class="success" style="padding-top:calc(var(--header-h) + 60px)">
        <div class="paygo"><span class="spin-lg"></span></div>
        <span class="eyebrow">Pedido ${esc(order.number)} · ${SF.money(order.total)}</span>
        <h1 class="display h-m">Te llevamos al <span class="serif">pago seguro</span></h1>
        <p class="muted" style="max-width:480px" data-paymsg>Estamos abriendo la ventana de Wompi (Bancolombia). Ahí pagas con tarjeta, PSE, Nequi o Bancolombia. SF Urban nunca ve los datos de tu tarjeta.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center" data-payactions hidden>
          <button class="btn btn--accent" data-payretry>Intentar pagar de nuevo</button>
          <a class="btn btn--ghost" href="index.html#perfil">Ver mis pedidos</a>
        </div>
      </div>`;
    SF.irA ? SF.irA(0) : scrollTo({ top: 0, behavior: 'smooth' });
    const fail = (msg) => {
      $('.paygo').innerHTML = '<span class="paygo__mark">!</span>';
      $('[data-paymsg]').innerHTML = `${esc(msg)} Tu pedido <b>${esc(order.number)}</b> quedó guardado: puedes pagarlo ahora o más tarde desde <b>Perfil → Pedidos</b>.`;
      $('[data-payactions]').hidden = false;
    };
    $('[data-payretry]')?.addEventListener('click', () => goPay(order, email));
    try { await SF.payOnline(order.number, email); } catch (e) { fail(e.message); }
  }

  render();
  SF.auth.onChange(() => { if ($('[data-form]')) render(); });
  // Si los admins cambiaron los medios de pago, se actualizan (solo si aún no ha escrito nada)
  addEventListener('sf:ajustes', () => { const f = $('[data-form]'); if (!f || ![...f.querySelectorAll('input:not([type=radio]):not([type=checkbox])')].some(i => i.value && i.value !== i.defaultValue)) render(); });
})();
