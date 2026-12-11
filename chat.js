/* =========================================================
   Chat con el asistente de IA de SF Urban (en todas las páginas).
   - Ventana grande, centrada, con animación al abrir y al cerrar.
   - Habla con el agente del servidor (SF.config.agentUrl + '/chat'), que consulta
     el catálogo real y responde con precios, tallas y enlaces.
   - Cuando el asistente menciona una prenda, aparece su tarjeta: tallas con stock,
     agregar al carrito y guardar en favoritos sin salir del chat.
   - Fotos de referencia (botón, pegar con Ctrl+V o arrastrar), accesos rápidos,
     "Hablar con el equipo" por WhatsApp, reintentar si falla y bajar al último mensaje.
   - La conversación se guarda en este navegador para no perderla al cambiar de página.
   ========================================================= */
(function () {
  const { $, $$, esc, icon } = SF;
  const KEY_SESSION = 'chatSession', KEY_LOG = 'chatLog';
  const MAX_LOG = 60;
  let busy = false, warmed = false, closing = null;

  const session = () => {
    let s = SF.db.kv.get(KEY_SESSION);
    if (!s) { s = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); SF.db.kv.set(KEY_SESSION, s); }
    return s;
  };
  const log = () => SF.db.kv.get(KEY_LOG, []);
  const save = (list) => SF.db.kv.set(KEY_LOG, list.slice(-MAX_LOG));
  const hhmm = (t) => t ? new Date(t).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }) : '';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
  const ERROR_REPLY = /problema técnico|No pude conectarme/;

  /* ---------- Texto del asistente → HTML seguro ---------- */
  function format(text) {
    let h = esc(text);
    h = h.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, (u) => {
      const internal = u.startsWith(location.origin) || u.includes('sfurban.vercel.app') || u.includes('psebas1406-art.github.io/sfurban');
      return `<a href="${u}"${internal ? '' : ' target="_blank" rel="noopener"'}>${internal ? 'Ver en la tienda →' : u}</a>`;
    });
    h = h.replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>');
    return h.replace(/\n/g, '<br>');
  }
  // Prendas mencionadas en la respuesta (por su enlace producto.html?id=…)
  const productIds = (text) => [...new Set([...String(text).matchAll(/producto\.html\?id=([\w-]+)/g)].map(m => m[1]))];

  /* ---------- Tarjeta de prenda dentro del chat ---------- */
  function productCard(id) {
    const p = SF.getProduct?.(id); if (!p || p.status !== 'active') return '';
    const sizes = (p.sizes || []).map(s => `<button type="button" class="cp__size" data-cp-size="${esc(s)}" ${(p.stock?.[s] || 0) > 0 ? '' : 'disabled title="Agotada"'}>${esc(s)}</button>`).join('');
    const cols = SF.colores ? SF.colores(p) : [];
    const colores = cols.map(c => `<button type="button" class="cp__color${cols.length === 1 ? ' is-on' : ''}" data-cp-color="${esc(c.name)}" style="--c:${c.hex}" title="${esc(c.name)}" aria-label="Color ${esc(c.name)}"></button>`).join('');
    const fav = SF.wish?.has(p.id);
    return `<div class="cp" data-cp="${esc(p.id)}"${cols.length === 1 ? ` data-color="${esc(cols[0].name)}"` : ''}>
      <a class="cp__img" href="producto.html?id=${esc(p.id)}">${p.images?.[0] ? `<img src="${esc(p.images[0])}" alt="" loading="lazy">` : ''}</a>
      <div class="cp__body">
        <div class="cp__top"><a class="cp__name" href="producto.html?id=${esc(p.id)}">${esc(p.name)}</a><button type="button" class="cp__fav ${fav ? 'is-on' : ''}" data-cp-fav aria-pressed="${fav}" aria-label="Guardar en favoritos">${icon.heart}</button></div>
        <div class="cp__price">${SF.money(p.price)}${p.compareAt ? ` <s>${SF.money(p.compareAt)}</s>` : ''}</div>
        ${colores ? `<div class="cp__colors" role="radiogroup" aria-label="Color (obligatorio)">${colores}</div>` : ''}
        ${sizes ? `<div class="cp__sizes" role="radiogroup" aria-label="Talla">${sizes}</div>` : ''}
        <button type="button" class="cp__add" data-cp-add>${SF.comprasActivas && !SF.comprasActivas() && SF.apartar ? 'Reservar prenda' : `${icon.cart} Agregar al carrito`}</button>
      </div>
    </div>`;
  }

  function bubble(m, { animate = true } = {}) {
    const wrap = document.createElement('div');
    wrap.className = `msg-row msg-row--${m.role}${animate ? ' is-new' : ''}`;
    const isErr = m.role === 'bot' && ERROR_REPLY.test(m.text || '');
    const cards = m.role === 'bot' ? productIds(m.text).map(productCard).join('') : '';
    wrap.innerHTML = `
      <div class="msg msg--${m.role}">
        ${m.img ? `<img class="msg__img" src="${m.img}" alt="Foto de referencia">` : ''}
        ${m.role === 'bot' ? format(m.text) : esc(m.text).replace(/\n/g, '<br>')}
      </div>
      ${cards ? `<div class="cp-list">${cards}</div>` : ''}
      <div class="msg__meta">${hhmm(m.at)}${isErr ? ' · <button type="button" class="msg__retry" data-chat-retry>↻ Reintentar</button>' : ''}</div>`;
    return wrap;
  }

  // Saludo: con sesión le habla por su apodo; sin sesión, para todo el mundo
  const greeting = () => {
    const n = SF.auth?.nick?.() || '';
    return (n ? `¡Hola, *${n}*! 👋 Qué bueno tenerte por acá.` : '¡Hola! 👋 Soy el asistente de *SF Urban*.') +
      ' Pregúntame por prendas, tallas, precios o envíos… o mándame una foto 📷 de algo que te guste y te busco lo más parecido.';
  };

  function render() {
    const box = $('[data-chat-messages]'); if (!box) return;
    box.innerHTML = '';
    box.appendChild(bubble({ role: 'bot', text: greeting() }, { animate: false }));
    log().forEach(m => box.appendChild(bubble(m, { animate: false })));
    $('[data-chat-empty]').hidden = log().length > 0;
    updateCartCount();
    toBottom(false);
  }

  const toBottom = (smooth = true) => { const b = $('[data-chat-messages]'); if (b) b.scrollTo({ top: b.scrollHeight, behavior: smooth && !reduced() ? 'smooth' : 'auto' }); };
  function updateCartCount() { const c = $('[data-chat-cartn]'); if (c) { const n = SF.cart?.count() || 0; c.textContent = n; c.hidden = !n; } }

  function wake() {
    if (warmed || !SF.config.agentUrl) return;
    warmed = true;
    fetch(SF.config.agentUrl + '/ping', { mode: 'cors' }).catch(() => { warmed = false; });
  }

  /* ---------- Fotos de referencia ---------- */
  let pending = null; // { full: dataURL para el asistente, thumb: miniatura para el historial }
  async function shrink(file, max, quality) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', quality);
  }
  async function pickPhoto(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { SF.toast?.('Elige una foto (JPG o PNG)', 'err'); return; }
    try {
      pending = { full: await shrink(file, 900, 0.82), thumb: await shrink(file, 220, 0.7) };
      const pv = $('[data-chat-preview]');
      pv.innerHTML = `<img src="${pending.thumb}" alt="Foto lista para enviar"><span>Foto lista · escribe algo o envíala así</span><button type="button" data-chat-photo-x aria-label="Quitar foto">×</button>`;
      pv.hidden = false; $('[data-chat-input]').focus();
    } catch { SF.toast?.('No pude abrir esa foto. Prueba con otra', 'err'); }
  }
  const clearPhoto = () => { pending = null; const pv = $('[data-chat-preview]'); if (pv) { pv.hidden = true; pv.innerHTML = ''; } const f = $('[data-chat-file]'); if (f) f.value = ''; };

  /* ---------- Enviar ---------- */
  async function send(text, { photo = pending, isRetry = false } = {}) {
    text = String(text || '').trim();
    if ((!text && !photo) || busy) return;
    if (!text) text = '¿Tienen algo parecido a esta prenda?';
    busy = true;
    if (photo === pending) clearPhoto();
    const box = $('[data-chat-messages]'), input = $('[data-chat-input]'), btn = $('[data-chat-send]');
    const list = log();
    if (!isRetry) {
      const m = { role: 'user', text, img: photo?.thumb || null, at: Date.now() };
      list.push(m); save(list); box.appendChild(bubble(m));
    }
    $('[data-chat-empty]').hidden = true;
    const typing = document.createElement('div'); typing.className = 'msg-row msg-row--bot is-new';
    typing.innerHTML = '<div class="msg msg--bot msg--typing" aria-label="El asistente está escribiendo"><i></i><i></i><i></i></div>';
    box.appendChild(typing); toBottom();
    input.value = ''; autosize(); input.disabled = true; btn.disabled = true;
    // El plan gratis del servidor se "duerme": si tarda, avisamos
    const slow = setTimeout(() => { typing.querySelector('.msg').insertAdjacentHTML('beforeend', '<small>Despertando al asistente… la primera respuesta puede tardar hasta un minuto.</small>'); toBottom(); }, 7000);
    SF.track('chat_message', { channel: 'web', photo: photo ? 1 : 0 });

    let answer;
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 95000);
      // Datos mínimos: el mensaje, un identificador de conversación, la foto si la mandó
      // y el apodo SOLO si tiene sesión (nunca su nombre completo, correo ni celular)
      const res = await fetch(SF.config.agentUrl + '/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ session: session(), message: text, nickname: SF.auth?.nick?.() || '', image: photo?.full || undefined }),
      });
      clearTimeout(to);
      const data = await res.json().catch(() => ({}));
      answer = data.reply || 'Uy, tuve un problema técnico 🙏 ¿Me escribes de nuevo en un momento?';
    } catch {
      answer = 'No pude conectarme con el asistente 😕 Revisa tu conexión e inténtalo otra vez.';
    }
    clearTimeout(slow);
    typing.remove();
    const m = { role: 'bot', text: answer, at: Date.now() };
    if (ERROR_REPLY.test(answer)) m.retry = { text, full: photo?.full || null, thumb: photo?.thumb || null };
    const l2 = log(); l2.push(m); save(l2);
    box.appendChild(bubble(m)); toBottom();
    input.disabled = false; btn.disabled = false; input.focus();
    busy = false;
  }

  // Reintentar el último mensaje que falló (sin duplicarlo en la conversación)
  function retry() {
    const list = log(); const last = list[list.length - 1];
    if (!last?.retry || busy) return;
    list.pop(); save(list);
    $('[data-chat-messages] .msg-row:last-child')?.remove();
    const r = last.retry;
    send(r.text, { photo: r.full ? { full: r.full, thumb: r.thumb } : null, isRetry: true });
  }

  // El campo de texto crece con lo que escribes (hasta 5 líneas)
  function autosize() { const t = $('[data-chat-input]'); if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 132) + 'px'; }

  /* ---------- Abrir y cerrar con animación ---------- */
  function open() {
    const p = $('[data-chat-panel]'); if (!p) return;
    clearTimeout(closing); closing = null;
    if (!p.hidden && p.classList.contains('is-open')) return;
    p.hidden = false; render(); wake();
    document.documentElement.classList.add('chat-on');
    void p.offsetWidth;            // aplica el estado inicial y luego anima (sin depender de requestAnimationFrame)
    p.classList.add('is-open');
    setTimeout(() => $('[data-chat-input]')?.focus({ preventScroll: true }), reduced() ? 0 : 260);
    SF.track('chat_open');
  }
  function close() {
    const p = $('[data-chat-panel]'); if (!p || p.hidden || closing) return;
    p.classList.remove('is-open'); p.classList.add('is-closing');
    document.documentElement.classList.remove('chat-on');
    closing = setTimeout(() => { p.hidden = true; p.classList.remove('is-closing'); closing = null; }, reduced() ? 0 : 320);
  }

  const QUICK = [
    ['photo', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="1.5"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 6l1.5-2.5h5L16 6"/></svg>', 'Buscar por foto'],
    ['q:¿Qué tienen disponible?', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>', 'Lo disponible'],
    ['q:¿Qué viene próximamente?', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>', 'Próximamente'],
    ['q:¿Cómo sé cuál es mi talla?', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 15.5l12-12 5 5-12 12z"/><path d="M7.5 11.5l2 2M10.5 8.5l2 2M13.5 5.5l2 2"/></svg>', 'Mi talla'],
    ['q:¿Cuánto cuesta el envío y cuánto se demora?', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>', 'Envíos'],
    ['card', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3 10h18"/></svg>', 'Mi tarjeta SF Club'],
    ['cart', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>', 'Mi carrito'],
  ];

  SF.chat = {
    markup() {
      const hasWa = !!(SF.config.brand.whatsapp || '').replace(/\D/g, '');
      return `
      <div class="chat-panel" data-chat-panel hidden>
        <div class="chat-panel__scrim" data-chat-close></div>
        <section class="chat-panel__win" role="dialog" aria-modal="true" aria-label="Asistente de SF Urban">
          <header class="chat-panel__head">
            <span class="chat-av">${SF.isoSVG}<i class="chat-av__on" aria-hidden="true"></i></span>
            <div class="chat-panel__title"><strong>Asistente SF Urban</strong><span>En línea · responde al instante con IA</span></div>
            ${hasWa ? `<a class="chat-team" href="#" target="_blank" rel="noopener" data-chat-team title="Hablar con una persona de SF Urban por WhatsApp">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm4.52 11.98c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.22-.17-.47-.29Z"/></svg>
              <span>Hablar con el equipo</span></a>` : ''}
            <button type="button" class="chat-ico" data-chat-reset aria-label="Nueva conversación" title="Nueva conversación"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg></button>
            <button type="button" class="chat-x" data-chat-close aria-label="Cerrar el chat" title="Cerrar (Esc)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
          </header>
          <nav class="chat-quick" aria-label="Accesos rápidos">
            ${QUICK.map(([k, e, l]) => `<button type="button" data-chat-quick="${esc(k)}"><span aria-hidden="true">${e}</span>${l}${k === 'cart' ? ' <b class="chat-quick__n" data-chat-cartn hidden></b>' : ''}</button>`).join('')}
          </nav>
          <div class="chat-panel__body" data-chat-messages aria-live="polite"></div>
          <button type="button" class="chat-down" data-chat-down hidden aria-label="Ir al último mensaje">↓</button>
          <div class="chat-empty" data-chat-empty>
            <p>Prueba con algo como:</p>
            <div class="chat-empty__ideas">
              <button type="button" data-chat-quick="q:Busco algo para entrenar que sea cómodo y oversized">“Busco algo para entrenar, cómodo y oversized”</button>
              <button type="button" data-chat-quick="q:¿Qué me recomiendas para un look negro y rojo?">“¿Qué me recomiendas en negro y rojo?”</button>
              <button type="button" data-chat-quick="photo">“Mira esta foto, ¿tienen algo así?”</button>
            </div>
          </div>
          <div class="chat-preview" data-chat-preview hidden></div>
          <form class="chat-panel__form" data-chat-form>
            <button type="button" class="chat-attach" data-chat-quick="photo" aria-label="Enviar una foto de referencia" title="Enviar una foto (también puedes pegarla o arrastrarla)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></button>
            <input type="file" accept="image/*" data-chat-file hidden>
            <textarea data-chat-input rows="1" maxlength="800" placeholder="Escribe tu mensaje… (Enter para enviar)" aria-label="Mensaje"></textarea>
            <button class="chat-send" data-chat-send aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4 10 14M21 4l-6.5 16-3.5-6.5L4.5 10z"/></svg></button>
          </form>
          <p class="chat-legal">Asistente con IA (Claude, de Anthropic). No compartas datos sensibles ni de pago. <a href="${SF.config.legal.docs.privacidad}#chat" target="_blank" rel="noopener">Privacidad</a></p>
          <div class="chat-drop" data-chat-drop hidden><span>Suelta la foto aquí</span></div>
        </section>
      </div>`;
    },
    open, close,
    toggle() { const p = $('[data-chat-panel]'); p && (p.hidden || !p.classList.contains('is-open')) ? open() : close(); },
    bind() {
      document.addEventListener('submit', (e) => { if (e.target.matches('[data-chat-form]')) { e.preventDefault(); send($('[data-chat-input]').value); } });
      document.addEventListener('keydown', (e) => {
        // Enter envía · Shift+Enter hace salto de línea
        if (e.target.matches?.('[data-chat-input]') && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(e.target.value); }
      });
      document.addEventListener('input', (e) => { if (e.target.matches?.('[data-chat-input]')) autosize(); });
      document.addEventListener('click', (e) => {
        const t = e.target;
        const quick = t.closest('[data-chat-quick]');
        if (quick) {
          const k = quick.dataset.chatQuick;
          if (k === 'photo') $('[data-chat-file]')?.click();
          else if (k === 'cart') { close(); SF.goView ? SF.goView('carrito') : (location.href = 'index.html#carrito'); }
          else if (k === 'card') { close(); if (SF.loyaltyCard) setTimeout(() => SF.loyaltyCard.open(), 340); else location.href = 'index.html#pagos'; }
          else if (k.startsWith('q:')) send(k.slice(2));
          return;
        }
        if (t.closest('[data-chat-reset]')) { SF.db.kv.del(KEY_LOG); SF.db.kv.del(KEY_SESSION); clearPhoto(); render(); SF.toast?.('Nueva conversación', 'info'); return; }
        if (t.closest('[data-chat-photo-x]')) { clearPhoto(); return; }
        if (t.closest('[data-chat-retry]')) { retry(); return; }
        if (t.closest('[data-chat-down]')) { toBottom(); return; }
        // "Hablar con el equipo": abre WhatsApp con un mensaje listo (con su apodo si tiene sesión)
        const team = t.closest('[data-chat-team]');
        if (team) {
          const n = SF.auth?.nick?.() || '';
          team.href = SF.whatsappUrl?.(`Hola SF Urban 👋${n ? ` Soy ${n}.` : ''} Vengo del chat de la tienda y quiero hablar con alguien del equipo.`) || '#';
          SF.track('whatsapp_click', { from: 'chat' });
          return;
        }
        // Tarjetas de prenda: talla, favoritos y agregar al carrito
        const card = t.closest('[data-cp]'); if (!card) return;
        const id = card.dataset.cp;
        const sz = t.closest('[data-cp-size]');
        if (sz) { $$('[data-cp-size]', card).forEach(b => b.classList.toggle('is-on', b === sz)); card.dataset.size = sz.dataset.cpSize; return; }
        const co = t.closest('[data-cp-color]');
        if (co) { $$('[data-cp-color]', card).forEach(b => b.classList.toggle('is-on', b === co)); card.dataset.color = co.dataset.cpColor; return; }
        if (t.closest('[data-cp-fav]')) {
          const on = SF.wish.toggle(id); const b = t.closest('[data-cp-fav]');
          b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on);
          SF.toast?.(on ? 'Guardada en favoritos' : 'Quitada de favoritos', 'info'); return;
        }
        if (t.closest('[data-cp-add]')) {
          const p = SF.getProduct(id);
          const size = card.dataset.size || ((p.sizes || []).filter(s => (p.stock?.[s] || 0) > 0).length === 1 ? p.sizes.find(s => (p.stock?.[s] || 0) > 0) : '');
          const color = card.dataset.color || '';
          if (SF.colores?.(p).length && !color) { SF.toast?.('Elige un color primero', 'err'); card.querySelector('.cp__colors')?.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); return; }
          if (!size) { SF.toast?.('Elige una talla primero', 'err'); card.querySelector('.cp__sizes')?.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); return; }
          // Compras en "Próximamente": la prenda se reserva (con la talla y el color ya elegidos)
          if (SF.comprasActivas && !SF.comprasActivas() && SF.apartar) { SF.apartar(id, { size, color }); return; }
          try {
            SF.cart.add(id, size, 1, color); SF.bump?.(); updateCartCount();
            const n = SF.auth?.nick?.();
            SF.toast?.(`${n ? n + ', ' : ''}${p.name} (${[size, color].filter(Boolean).join(' · ')}) ya está en tu carrito`, 'ok');
            const btn = t.closest('[data-cp-add]'); btn.classList.add('is-done'); btn.innerHTML = 'En tu carrito';
            setTimeout(() => { btn.classList.remove('is-done'); btn.innerHTML = `${icon.cart} Agregar otra`; }, 1800);
          } catch (ex) { SF.toast?.(ex.message, 'err'); }
        }
      });
      document.addEventListener('change', (e) => { if (e.target.matches('[data-chat-file]')) pickPhoto(e.target.files[0]); });
      // Pegar una foto con Ctrl+V dentro del chat
      document.addEventListener('paste', (e) => {
        if (!e.target.closest?.('[data-chat-panel]')) return;
        const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/'));
        if (f) { e.preventDefault(); pickPhoto(f); }
      });
      // Arrastrar y soltar una foto sobre el chat
      let dragN = 0;
      document.addEventListener('dragenter', (e) => { if (e.target.closest?.('.chat-panel__win') && [...(e.dataTransfer?.types || [])].includes('Files')) { dragN++; $('[data-chat-drop]').hidden = false; } });
      document.addEventListener('dragleave', (e) => { if (e.target.closest?.('.chat-panel__win') && --dragN <= 0) { dragN = 0; $('[data-chat-drop]').hidden = true; } });
      document.addEventListener('dragover', (e) => { if (e.target.closest?.('.chat-panel__win')) e.preventDefault(); });
      document.addEventListener('drop', (e) => {
        if (!e.target.closest?.('.chat-panel__win')) return;
        e.preventDefault(); dragN = 0; $('[data-chat-drop]').hidden = true;
        pickPhoto([...(e.dataTransfer?.files || [])].find(x => x.type.startsWith('image/')));
      });
      // Botón "↓" cuando el cliente sube a leer mensajes anteriores
      document.addEventListener('scroll', (e) => {
        if (!e.target.matches?.('[data-chat-messages]')) return;
        const b = e.target; $('[data-chat-down]').hidden = b.scrollHeight - b.scrollTop - b.clientHeight < 120;
      }, true);
      // Re-saludar con el apodo si inicia o cierra sesión; contador del carrito al día
      SF.auth?.onChange?.(() => { const p = $('[data-chat-panel]'); if (p && !p.hidden) render(); });
      SF.cart?.onChange?.(updateCartCount);
    },
  };
})();
