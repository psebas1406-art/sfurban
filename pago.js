/* =========================================================
   Resultado del pago con Wompi.
   Wompi devuelve al cliente aquí: pago.html?pedido=SF-XXXX&id=<transacción>
   El estado REAL lo decide el servidor (consulta a Wompi + aviso firmado);
   esta página solo lo muestra. Nada de lo que diga la URL marca un pedido como pagado.
   ========================================================= */
(function () {
  const { $, esc } = SF;
  SF.mountStylePanel();
  SF.mountLayout();
  const root = $('[data-pago]');
  const q = new URLSearchParams(location.search);
  const number = String(q.get('pedido') || '').toUpperCase();
  const txId = String(q.get('id') || '');
  const validNumber = /^SF-[A-Z0-9-]{2,20}$/.test(number);
  const validTx = !txId || /^[\w-]{6,60}$/.test(txId);
  let tries = 0, timer = null;

  const box = (icon, eyebrow, title, text, actions = '') => {
    root.innerHTML = `
      <div class="success" style="padding-top:calc(var(--header-h) + 60px)">
        <div class="paygo">${icon}</div>
        <span class="eyebrow">${eyebrow}</span>
        <h1 class="display h-m">${title}</h1>
        <p class="muted" style="max-width:500px">${text}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">${actions}</div>
      </div>`;
    $('[data-payretry]')?.addEventListener('click', retry);
  };
  const check = '<div class="success__check" style="margin:0"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>';
  const spin = '<span class="spin-lg"></span>';
  const name = () => esc(SF.auth.nick() || (SF.auth.user()?.name || '').split(' ')[0] || '');
  const ordersBtn = SF.auth.user() ? '<a class="btn btn--ghost" href="index.html#perfil">Ver mis pedidos</a>' : '';
  const homeBtn = '<a class="btn btn--ghost" href="index.html#inicio">Volver a la tienda</a>';
  const retryBtn = '<button class="btn btn--accent" data-payretry>Intentar pagar de nuevo</button>';
  const help = `<a class="btn btn--ghost" href="${SF.whatsappUrl ? SF.whatsappUrl('Hola SF Urban 👋 Tengo una duda con el pago de mi pedido ' + number) : 'index.html'}" target="_blank" rel="noopener">Escribirnos</a>`;

  function show(s) {
    const money = s.total ? SF.money(s.total) : '';
    if (['paid', 'shipped', 'delivered'].includes(s.orderStatus)) {
      SF.track?.('payment_approved', { orderNumber: number });
      try { sessionStorage.removeItem('sf-pay'); } catch {}
      if (SF.auth.user() && SF.loyaltyCard?.celebrar) return tarjeta(s, money); // con cuenta: las prendas pasan a la tarjeta SF Club
      return box(check, `Pedido ${esc(number)} · ${money}`, `¡Pago aprobado${name() ? `, <span class="serif">${name()}</span>` : ''}!`,
        'Recibimos tu pago. Ya estamos alistando tu pedido y te escribimos para coordinar el envío. Wompi te envía el comprobante a tu correo.',
        `${ordersBtn}${homeBtn}`);
    }
    if (s.orderStatus === 'cancelled') {
      return box('<span class="paygo__mark">!</span>', `Pedido ${esc(number)}`, 'Este pedido fue <span class="serif">cancelado</span>', 'Si crees que es un error o ya te descontaron el dinero, escríbenos y lo revisamos contigo.', `${help}${homeBtn}`);
    }
    if (s.payment === 'APPROVED') { // Wompi aprobó pero el pedido está en revisión (p. ej. se agotó una talla)
      return box(check, `Pedido ${esc(number)} · ${money}`, 'Recibimos tu <span class="serif">pago</span>',
        'Wompi aprobó tu pago. Estamos revisando tu pedido y te escribimos muy pronto para confirmarlo. No hagas otro pago.', `${help}${ordersBtn}`);
    }
    if (['DECLINED', 'ERROR', 'VOIDED'].includes(s.payment)) {
      const why = s.payment === 'DECLINED' ? 'Tu banco o la entidad no aprobó el pago.' : s.payment === 'VOIDED' ? 'El pago fue anulado.' : 'Hubo un error procesando el pago.';
      return box('<span class="paygo__mark">×</span>', `Pedido ${esc(number)} · ${money}`, 'El pago <span class="serif">no se completó</span>',
        `${why} No te cobramos nada. Tu pedido sigue reservado: puedes intentarlo otra vez, con otro medio, o escribirnos.`,
        `${retryBtn}${ordersBtn}${help}`);
    }
    // Pendiente (PSE o Nequi pueden tardar unos minutos en confirmar)
    if (tries < 20) {
      tries++;
      clearTimeout(timer); timer = setTimeout(load, tries < 6 ? 4000 : 9000);
    }
    return box(spin, `Pedido ${esc(number)}${money ? ' · ' + money : ''}`, 'Confirmando tu <span class="serif">pago</span>…',
      tries >= 20
        ? 'Tu banco aún no confirma el pago. Si ya pagaste, no hagas otro pago: apenas Wompi nos confirme, tu pedido se marca como pagado y te avisamos. Puedes cerrar esta página.'
        : 'Estamos esperando la confirmación de Wompi. Con PSE o Nequi puede tardar unos minutos. No cierres ni vuelvas a pagar.',
      tries >= 20 ? `${ordersBtn}${help}` : '');
  }

  // Pago aprobado con cuenta: se abre la tarjeta de fidelidad y cada prenda comprada se tacha y marca su sello
  let celebrado = false;
  async function tarjeta(s, money) {
    if (celebrado) return; celebrado = true;
    clearTimeout(timer);
    box(spin, `Pedido ${esc(number)} · ${money}`, `¡Pago aprobado${name() ? `, <span class="serif">${name()}</span>` : ''}!`, 'Abriendo tu tarjeta SF Club…');
    let order = null;
    try { await SF.auth.refreshOrders(); order = SF.orders.mine().find(o => (o.number || o.id) === number); } catch {}
    const okBtns = `<a class="btn btn--accent" href="index.html#pagos">Ver mi tarjeta</a>${ordersBtn}${homeBtn}`;
    if (!order || !order.items?.length) return box(check, `Pedido ${esc(number)} · ${money}`, `¡Pago aprobado${name() ? `, <span class="serif">${name()}</span>` : ''}!`,
      'Recibimos tu pago. Ya estamos alistando tu pedido y te escribimos para coordinar el envío. Wompi te envía el comprobante a tu correo.', okBtns);
    const c = SF.loyaltyCard.celebrar(order);
    root.innerHTML = `
      <div class="success lcel-page" style="padding-top:calc(var(--header-h) + 44px)">
        <span class="eyebrow">Pago aprobado · Pedido ${esc(number)} · ${money}</span>
        <h1 class="display h-m">¡Gracias${name() ? `, <span class="serif">${name()}</span>` : ''}!</h1>
        <p class="muted" style="max-width:520px">Ya estamos alistando tu pedido y te escribimos para coordinar el envío. Wompi te envía el comprobante a tu correo.</p>
        ${c.html}
        <div class="lcel__btns">${okBtns}</div>
      </div>`;
    SF.irA ? SF.irA(0) : scrollTo({ top: 0 });
    c.start(root);
  }

  async function load() {
    try {
      const u = new URL(SF.config.agentUrl + '/pago/estado');
      u.searchParams.set('pedido', number);
      if (txId && tries === 0 || txId && tries % 3 === 0) u.searchParams.set('id', txId); // consulta directa a Wompi de vez en cuando
      const r = await fetch(u, { cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'No pudimos consultar el pago.');
      if (!j.enabled) return box('<span class="paygo__mark">i</span>', 'Pagos en línea', 'Pagos en línea <span class="serif">no disponibles</span>', 'Por ahora coordina el pago con nosotros por WhatsApp.', `${help}${homeBtn}`);
      show(j);
    } catch (e) {
      // Tras varios intentos se deja de reintentar y se dice claro qué hacer (antes quedaba girando para siempre)
      if (tries < 20) { tries++; clearTimeout(timer); timer = setTimeout(load, 6000); return box(spin, `Pedido ${esc(number)}`, 'Conectando…', `${esc(e.message)} Reintentando…`, help); }
      box('<span class="paygo__mark">!</span>', `Pedido ${esc(number)}`, 'No pudimos <span class="serif">confirmarlo</span>', `${esc(e.message)} Si ya pagaste, no pagues otra vez: escríbenos con tu número de pedido y lo revisamos.`, `${help}${homeBtn}`);
    }
  }

  async function retry() {
    let saved = {}; try { saved = JSON.parse(sessionStorage.getItem('sf-pay') || '{}'); } catch {}
    const email = saved.number === number && saved.email ? saved.email : (SF.auth.user()?.email || '');
    if (!email) { location.href = 'index.html#perfil'; return; }
    const b = $('[data-payretry]'); if (b) { b.disabled = true; b.textContent = 'Abriendo el pago…'; }
    try { await SF.payOnline(number, email); }
    catch (e) { if (b) { b.disabled = false; b.textContent = 'Intentar pagar de nuevo'; } SF.toast ? SF.toast(e.message) : alert(e.message); }
  }

  /* ---------- Pago de una RESERVA (prenda sobre pedido): pago.html?reserva=R-…&id=<transacción> ---------- */
  const reserva = String(q.get('reserva') || '').toUpperCase();
  if (q.has('reserva')) {
    const resBtn = '<a class="btn btn--ghost" href="index.html#perfil" data-res-perfil>Ver mis reservas</a>';
    const ayuda = `<a class="btn btn--ghost" href="${SF.whatsappUrl ? SF.whatsappUrl('Hola SF Urban 👋 Tengo una duda con el pago de mi reserva ' + reserva) : 'index.html'}" target="_blank" rel="noopener">Escribirnos</a>`;
    try { sessionStorage.setItem('sf-ptab', 'reservas'); } catch {}
    const pagarOtraVez = async (b) => {
      const email = SF.auth.user()?.email; if (!email) { location.href = 'index.html#perfil'; return; }
      b.disabled = true; b.textContent = 'Abriendo el pago…';
      try {
        const r = await fetch(SF.config.agentUrl + '/reserva/pagar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ numero: reserva, email }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !/^https:\/\/checkout\.wompi\.co\/p\/\?/.test(j.url || '')) throw new Error(j.error || 'No pudimos abrir el pago.');
        location.href = j.url;
      } catch (e) { b.disabled = false; b.textContent = 'Intentar pagar de nuevo'; SF.toast ? SF.toast(e.message, 'err') : alert(e.message); }
    };
    const resBox = (...a) => { box(...a); const b = $('[data-res-retry]'); if (b) b.onclick = () => pagarOtraVez(b); };
    const cargar = async () => {
      try {
        const u = new URL(SF.config.agentUrl + '/reserva/estado');
        u.searchParams.set('reserva', reserva);
        if (txId && (tries === 0 || tries % 3 === 0)) u.searchParams.set('id', txId);
        const r = await fetch(u, { cache: 'no-store' });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'No pudimos consultar el pago.');
        const money = j.total ? SF.money(j.total) : '';
        const eb = `Reserva ${esc(reserva)}${money ? ' · ' + money : ''}`;
        if (['pagada', 'encargada', 'lista', 'entregada'].includes(j.estado)) {
          SF.track?.('payment_approved', { reserva });
          return resBox(check, eb, `¡Reserva confirmada${name() ? `, <span class="serif">${name()}</span>` : ''}!`,
            `Recibimos tu pago${j.producto ? ` de <b>${esc(j.producto)}</b>` : ''}. Ya la estamos encargando al proveedor: llega en <b>6 a 7 días hábiles</b>. Te avisamos cada paso por correo y lo ves en tu perfil. Wompi te envía el comprobante a tu correo.`, `${resBtn}${homeBtn}`);
        }
        if (j.estado === 'cancelada') return resBox('<span class="paygo__mark">!</span>', eb, 'Esta reserva fue <span class="serif">cancelada</span>', 'Si ya te descontaron el dinero, escríbenos y lo revisamos contigo.', `${ayuda}${homeBtn}`);
        if (['DECLINED', 'ERROR', 'VOIDED'].includes(j.payment)) {
          return resBox('<span class="paygo__mark">×</span>', eb, 'El pago <span class="serif">no se completó</span>',
            'No te cobramos nada, pero <b>la prenda aún no está reservada</b>: la reserva solo queda hecha con el pago aprobado. Puedes intentarlo otra vez, con otro medio, o escribirnos.',
            `<button class="btn btn--accent" data-res-retry>Intentar pagar de nuevo</button>${resBtn}${ayuda}`);
        }
        if (tries < 20) { tries++; clearTimeout(timer); timer = setTimeout(cargar, tries < 6 ? 4000 : 9000); }
        return resBox(spin, eb, 'Confirmando tu <span class="serif">pago</span>…', tries >= 20
          ? 'Tu banco aún no confirma el pago. Si ya pagaste, no pagues otra vez: apenas Wompi nos confirme, tu reserva queda hecha y te avisamos.'
          : 'Esperando la confirmación de Wompi. Con PSE o Nequi puede tardar unos minutos. No cierres ni vuelvas a pagar.', tries >= 20 ? `${resBtn}${ayuda}` : '');
      } catch (e) {
        if (tries < 20) { tries++; clearTimeout(timer); timer = setTimeout(cargar, 6000); return box(spin, `Reserva ${esc(reserva)}`, 'Conectando…', `${esc(e.message)} Reintentando…`, ayuda); }
        box('<span class="paygo__mark">!</span>', `Reserva ${esc(reserva)}`, 'No pudimos <span class="serif">confirmarla</span>', `${esc(e.message)} Si ya pagaste, no pagues otra vez: revisa tu perfil (Reservas) o escríbenos.`, `${resBtn}${ayuda}`);
      }
    };
    if (!/^R-\d{6}-[A-Z0-9]{4}$/.test(reserva) || !validTx) box('<span class="paygo__mark">!</span>', 'Pago', 'No encontramos <span class="serif">esa reserva</span>', 'El enlace no es válido. Revisa tus reservas en tu perfil o escríbenos.', `${resBtn}${homeBtn}`);
    else { box(spin, `Reserva ${esc(reserva)}`, 'Confirmando tu <span class="serif">pago</span>…', 'Un momento…'); cargar(); }
    return;
  }

  if (!validNumber || !validTx) box('<span class="paygo__mark">!</span>', 'Pago', 'No encontramos <span class="serif">ese pedido</span>', 'El enlace no es válido. Revisa tus pedidos en tu perfil o escríbenos.', `${ordersBtn}${homeBtn}`);
  else { box(spin, `Pedido ${esc(number)}`, 'Confirmando tu <span class="serif">pago</span>…', 'Un momento…'); load(); }
})();
