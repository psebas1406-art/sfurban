/* =========================================================
   SF Urban — Panel privado (admin.html)
   Inventario · Pedidos · Consentimientos, directo sobre Supabase.
   Sin librerías: usa la API REST de Supabase (auth, base de datos y fotos).
   La seguridad real la ponen las reglas RLS de db/supabase-instalar.sql:
   aunque alguien encuentre esta página, sin un usuario de la tabla
   "admins" no puede leer ni cambiar nada.
   ========================================================= */
(function () {
  const cfg = SF.config.supabase || {};
  const app = document.getElementById('app');
  const LOGO = 'bolsa-vino.svg';
  const SESSION = 'sf-admin-session';

  /* ---------------- Utilidades ---------------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => n == null ? '—' : new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);
  const date = (d) => new Date(d).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  const slugify = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // Íconos de línea (sin emojis)
  const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
  const IC = {
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    resumen: svg('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
    ventas: svg('<path d="M4 19V5M4 19h16"/><path d="M8 15l3.5-4 3 2.5L20 7"/>'),
    inventario: svg('<path d="M4 8l8-4 8 4-8 4-8-4z"/><path d="M4 8v8l8 4 8-4V8"/><path d="M12 12v8"/>'),
    pedidos: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/>'),
    clientes: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a5.5 5.5 0 0 1 3.5 6"/>'),
    consentimientos: svg('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>'),
    compras: svg('<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    tienda: svg('<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    base: svg('<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13"/><path d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>'),
    reload: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>'),
    borrar: svg('<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/><path d="M10 11v5M14 11v5"/>'),
    salir: svg('<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4"/><path d="M6 12h10"/>'),
    restablecer: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5v4.6h4.6"/><path d="M12 8v4.2l2.8 1.8"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
    colores: svg('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.9-.9 1.9-1.8 0-1.4-1.2-1.6-1.2-2.8 0-.9.7-1.6 1.7-1.6h2.1a4 4 0 0 0 4-4C20.5 6.4 16.7 3.5 12 3.5z"/><circle cx="7.6" cy="11.5" r="1.1"/><circle cx="10.2" cy="7.6" r="1.1"/><circle cx="14.6" cy="7.4" r="1.1"/>'),
  };
  // Bolsa del logo (se balancea suave en la barra)
  const BAG = '<svg class="tbag" viewBox="-4 -2 54 66" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 21h28v35H5z"/><path d="M33 21l7 2.6v31.2L33 56"/><path d="M14 21.5v-6.5a5 5 0 0 1 10 0v6.5"/><circle cx="14" cy="22.6" r="1.6"/><circle cx="24" cy="22.6" r="1.6"/></svg>';
  const DB_URL = `https://supabase.com/dashboard/project/${(cfg.url || '').replace(/^https:\/\/|\.supabase\.co.*$/g, '')}/editor`;
  let toastT;
  function toast(msg, err) {
    const t = $('[data-toast]'); t.textContent = msg; t.classList.toggle('is-err', !!err); t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, err ? 6000 : 2600);
  }
  /* Ventana de confirmación propia. Reemplaza al confirm() del navegador, que algunos
     celulares y navegadores dentro de apps (Instagram, WhatsApp…) bloquean sin avisar. */
  function ask(message, okLabel = 'Aceptar', danger = false) {
    return new Promise((resolve) => {
      const m = document.createElement('div');
      m.className = 'ask';
      m.innerHTML = `<div class="ask__box" role="alertdialog" aria-modal="true">
        <p>${esc(message).replace(/\n/g, '<br>')}</p>
        <div class="ask__btns"><button class="btn btn--ghost" data-no>Cancelar</button><button class="btn ${danger ? 'btn--danger-solid' : 'btn--accent'}" data-yes>${esc(okLabel)}</button></div>
      </div>`;
      document.body.appendChild(m);
      const done = (v) => { m.remove(); removeEventListener('keydown', onKey); resolve(v); };
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      addEventListener('keydown', onKey);
      m.addEventListener('click', (e) => {
        if (e.target.closest('[data-yes]')) done(true);
        else if (e.target.closest('[data-no]') || e.target === m) done(false);
      });
      setTimeout(() => m.querySelector('[data-yes]').focus(), 30);
    });
  }

  // Elimina una prenda y confirma con la base de datos que de verdad se borró
  async function deleteProduct(p) {
    if (!(await ask(`¿Eliminar "${p.name}" para siempre?\n\nSi solo quieres ocultarla de la tienda, cambia su estado a "Archivada".`, 'Eliminar', true))) return false;
    try {
      const gone = await api(`products?id=eq.${encodeURIComponent(p.id)}`, { method: 'DELETE', prefer: 'return=representation' });
      if (!gone || !gone.length) throw new Error('No se pudo eliminar: la prenda ya no existe o tu usuario no tiene permiso.');
      st.products = st.products.filter(x => x.id !== p.id);
      toast(`"${p.name}" eliminada`); render();
      return true;
    } catch (ex) { toast(ex.message, true); return false; }
  }

  const STATUS = { active: 'Publicada', coming_soon: 'Próximamente', draft: 'Borrador (oculta)', archived: 'Archivada (oculta)' };
  const ORDER_STATUS = { pending_payment: 'Pendiente de pago', paid: 'Pagado', shipped: 'Enviado', delivered: 'Entregado', cancelled: 'Cancelado', refunded: 'Reembolsado' };

  /* ---------------- Sesión (Supabase Auth) ---------------- */
  let session = null;
  try { session = JSON.parse(localStorage.getItem(SESSION)); } catch {}
  const saveSession = (s) => { session = s; try { s ? localStorage.setItem(SESSION, JSON.stringify(s)) : localStorage.removeItem(SESSION); } catch {} };

  async function authCall(grant, body) {
    // Entrar con contraseña exige la verificación anti-bots (renovar la sesión no)
    if (grant === 'password' && SF.captcha) body = await SF.captcha.body(body);
    const r = await fetch(`${cfg.url}/auth/v1/token?grant_type=${grant}`, {
      method: 'POST', headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error_description || j.msg || j.message || 'No se pudo iniciar sesión');
    saveSession({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in - 60) * 1000, email: j.user?.email });
  }
  const login = (email, password) => authCall('password', { email, password });

  /* Usuarios del panel → correo de su cuenta en Supabase.
     La contraseña NO está aquí: la guarda y la verifica Supabase (cifrada).
     El usuario no distingue mayúsculas. También se puede entrar con el correo. */
  const ADMIN_USERS = { sfurban1812: 'sfurban.1814@gmail.com' };
  const userToEmail = (u) => { const k = String(u || '').trim().toLowerCase(); return k.includes('@') ? k : (ADMIN_USERS[k] || null); };
  async function token() {
    if (!session) throw new Error('Sin sesión');
    if (Date.now() > session.expires_at) {
      try { await authCall('refresh_token', { refresh_token: session.refresh_token }); }
      catch { saveSession(null); showLogin('Tu sesión expiró. Vuelve a entrar.'); throw new Error('Sesión expirada'); }
    }
    return session.access_token;
  }
  async function logout() {
    try { await fetch(`${cfg.url}/auth/v1/logout`, { method: 'POST', headers: { apikey: cfg.anonKey, Authorization: `Bearer ${session?.access_token}` } }); } catch {}
    saveSession(null); showLogin();
  }

  /* ---------------- Base de datos (REST) ---------------- */
  async function api(path, { method = 'GET', body, prefer } = {}) {
    const r = await fetch(`${cfg.url}/rest/v1/${path}`, {
      method,
      headers: { apikey: cfg.anonKey, Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      if (j.code === '23505') throw new Error('Ya existe una prenda con ese enlace (slug). Cambia el nombre o el enlace.');
      if (r.status === 401 || r.status === 403 || j.code === '42501') throw new Error('Tu usuario no tiene permiso para esto.');
      throw new Error(j.message || `Error ${r.status}`);
    }
    return r.status === 204 ? null : r.json();
  }

  /* ---------------- Fotos (Supabase Storage) ---------------- */
  // Reduce la foto antes de subirla (máx. 1600 px, WebP): carga más rápido y gasta menos espacio.
  async function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise(res => c.toBlob(res, 'image/webp', 0.86));
      return blob && blob.size < file.size ? blob : file;
    } catch { return file; }
  }
  async function uploadImage(file, productKey) {
    const data = await shrink(file);
    const ext = data.type === 'image/webp' ? 'webp' : (file.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `${productKey}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const r = await fetch(`${cfg.url}/storage/v1/object/productos/${path}`, {
      method: 'POST', headers: { apikey: cfg.anonKey, Authorization: `Bearer ${await token()}`, 'Content-Type': data.type || 'application/octet-stream' }, body: data,
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error('No se pudo subir la foto: ' + (j.message || r.status)); }
    return `${cfg.url}/storage/v1/object/public/productos/${path}`;
  }

  /* ---------------- Videos (mismo bucket; máx. 50 MB, con barra de progreso) ---------------- */
  const VIDEO_TYPES = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
  const VIDEO_MAX_MB = 50;
  async function uploadVideo(file, productKey, onProgress) {
    const ext = VIDEO_TYPES[file.type];
    if (!ext) throw new Error(`"${file.name}" no es un video MP4, WebM o MOV.`);
    if (file.size > VIDEO_MAX_MB * 1024 * 1024) throw new Error(`"${file.name}" pesa ${(file.size / 1048576).toFixed(0)} MB. El máximo es ${VIDEO_MAX_MB} MB: recórtalo o compártelo en menor calidad.`);
    const path = `${productKey}/video-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const tk = await token();
    await new Promise((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open('POST', `${cfg.url}/storage/v1/object/productos/${path}`);
      x.setRequestHeader('apikey', cfg.anonKey); x.setRequestHeader('Authorization', `Bearer ${tk}`); x.setRequestHeader('Content-Type', file.type);
      x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
      x.onload = () => { if (x.status < 300) resolve(); else { let m = x.status; try { m = JSON.parse(x.responseText).message || m; } catch {} reject(new Error('No se pudo subir el video: ' + m)); } };
      x.onerror = () => reject(new Error('Se cortó la conexión subiendo el video.'));
      x.send(file);
    });
    return `${cfg.url}/storage/v1/object/public/productos/${path}`;
  }

  /* ---------------- Recortar / ajustar la foto al recuadro de la tienda (4:5) ----------------
     Devuelve: Blob (foto ya ajustada) · 'original' (subirla tal cual) · null (cancelar) */
  const CROP_W = 1280, CROP_H = 1600;
  function cropImage(src, { title = 'Ajustar foto', allowOriginal = true } = {}) {
    return new Promise((resolve) => {
      const el = document.createElement('div'); el.className = 'crop';
      el.innerHTML = `
      <div class="crop__panel" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="crop__head"><h2>${esc(title)}</h2><button class="btn btn--sm btn--ghost" data-crop-cancel>Cancelar</button></div>
        <div class="crop__modes" role="group" aria-label="Cómo acomodar la foto">
          <button type="button" class="is-on" data-crop-mode="cover">Llenar recuadro</button>
          <button type="button" data-crop-mode="contain">Prenda completa</button>
        </div>
        <div class="crop__stage"><div class="crop__frame" data-frame><img alt="" draggable="false" class="crop__fondo" data-fondo aria-hidden="true"><img alt="" draggable="false" data-img><i class="crop__grid" aria-hidden="true"></i></div></div>
        <p class="crop__hint">Arrastra la foto para moverla. Así se verá en la tienda: el marco siempre queda lleno (en "Prenda completa" los bordes se rellenan con la misma foto difuminada).</p>
        <label class="crop__zoom"><span>Zoom</span><input type="range" min="0" max="1000" value="0" data-zoom aria-label="Zoom"></label>
        <div class="crop__btns">
          <button type="button" class="btn btn--sm btn--ghost" data-crop-center>Centrar</button>
          ${allowOriginal ? '<button type="button" class="btn btn--sm btn--ghost" data-crop-orig>Usar sin recortar</button>' : ''}
          <button type="button" class="btn btn--sm btn--accent" data-crop-ok disabled>Aplicar</button>
        </div>
      </div>`;
      document.body.appendChild(el);
      const frame = $('[data-frame]', el), img = $('[data-img]', el), fondo = $('[data-fondo]', el), zoom = $('[data-zoom]', el);
      let nw = 0, nh = 0, s = 1, x = 0, y = 0, mode = 'cover', W = 0, H = 0;
      const lim = () => { const cover = Math.max(W / nw, H / nh), contain = Math.min(W / nw, H / nh); return { cover, contain, min: (mode === 'cover' ? cover : contain * 0.6), max: cover * 4 }; };
      const clamp = () => {
        const w = nw * s, h = nh * s;
        // Más grande que el recuadro: sin dejar huecos · más pequeña: siempre completa dentro del recuadro
        x = w >= W ? Math.min(0, Math.max(W - w, x)) : Math.min(W - w, Math.max(0, x));
        y = h >= H ? Math.min(0, Math.max(H - h, y)) : Math.min(H - h, Math.max(0, y));
      };
      const paint = () => { img.style.width = nw * s + 'px'; img.style.height = nh * s + 'px'; img.style.transform = `translate(${x}px, ${y}px)`; };
      const zoomTo = (ns, cx = W / 2, cy = H / 2) => { const L = lim(); ns = Math.min(L.max, Math.max(L.min, ns)); x = cx - (cx - x) * (ns / s); y = cy - (cy - y) * (ns / s); s = ns; clamp(); paint(); zoom.value = Math.round(((s - L.min) / (L.max - L.min)) * 1000); };
      const reset = () => { const L = lim(); s = mode === 'cover' ? L.cover : L.contain; x = (W - nw * s) / 2; y = (H - nh * s) / 2; clamp(); paint(); zoom.value = Math.round(((s - L.min) / (L.max - L.min)) * 1000); };
      const measure = () => { const r = frame.getBoundingClientRect(); const ow = W; W = r.width; H = r.height; if (ow && W !== ow) { const k = W / ow; s *= k; x *= k; y *= k; clamp(); paint(); } };
      img.onload = () => { nw = img.naturalWidth; nh = img.naturalHeight; measure(); reset(); $('[data-crop-ok]', el).disabled = false; };
      img.onerror = () => { toast('No se pudo abrir esa foto para recortarla', true); done(allowOriginal ? 'original' : null); };
      if (/^https?:/.test(src)) { img.crossOrigin = 'anonymous'; fondo.crossOrigin = 'anonymous'; }
      img.src = src; fondo.src = src;
      const onResize = () => measure(); addEventListener('resize', onResize);
      const done = (v) => { removeEventListener('resize', onResize); el.remove(); resolve(v); };

      // Arrastrar (mouse y dedo) + pellizcar en el celular
      const pts = new Map(); let last = null, pinch = null;
      frame.addEventListener('pointerdown', (e) => { frame.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = { x: e.clientX, y: e.clientY }; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s }; } });
      frame.addEventListener('pointermove', (e) => {
        if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()], r = frame.getBoundingClientRect(); zoomTo(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); return; }
        if (!last) return; x += e.clientX - last.x; y += e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; clamp(); paint();
      });
      const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; last = pts.size ? { ...[...pts.values()][0] } : null; };
      frame.addEventListener('pointerup', up); frame.addEventListener('pointercancel', up);
      frame.addEventListener('wheel', (e) => { e.preventDefault(); const r = frame.getBoundingClientRect(); zoomTo(s * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
      zoom.addEventListener('input', () => { const L = lim(); zoomTo(L.min + (L.max - L.min) * (+zoom.value / 1000)); });

      el.addEventListener('click', async (e) => {
        const m = e.target.closest('[data-crop-mode]');
        if (m) { mode = m.dataset.cropMode; $$('[data-crop-mode]', el).forEach(b => b.classList.toggle('is-on', b === m)); frame.classList.toggle('is-contain', mode === 'contain'); reset(); return; }
        if (e.target.closest('[data-crop-center]')) return reset();
        if (e.target === el || e.target.closest('[data-crop-cancel]')) return done(null);
        if (e.target.closest('[data-crop-orig]')) return done('original');
        if (e.target.closest('[data-crop-ok]')) {
          const c = document.createElement('canvas'); c.width = CROP_W; c.height = CROP_H;
          const k = CROP_W / W, ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
          // Si la foto no llena el marco, los bordes se rellenan con ella misma ampliada y difuminada (nunca quedan huecos)
          if (nw * s < W - .5 || nh * s < H - .5) {
            const cv = Math.max(CROP_W / nw, CROP_H / nh) * 1.12;
            ctx.filter = 'blur(42px) saturate(1.05)';
            ctx.drawImage(img, (CROP_W - nw * cv) / 2, (CROP_H - nh * cv) / 2, nw * cv, nh * cv);
            ctx.filter = 'none';
          }
          ctx.drawImage(img, x * k, y * k, nw * s * k, nh * s * k);
          try {
            const blob = await new Promise((res, rej) => { try { c.toBlob(res, 'image/webp', 0.88); } catch (ex) { rej(ex); } });
            if (!blob) throw new Error('vacío');
            done(blob);
          } catch { toast('No se pudo recortar esta foto (el navegador la bloqueó). Prueba subiéndola de nuevo.', true); }
        }
      });
    });
  }

  /* ---------------- Pantalla de ingreso ---------------- */
  function showLogin(msg = '') {
    SF.captcha?.warm(); // precarga la verificación anti-bots para que "Entrar" sea rápido
    app.innerHTML = `
    <section class="login">
      <form class="login__box" data-login>
        <div class="lbag" aria-hidden="true">
          <div class="lbag__swing">
            <svg class="lbag__svg" viewBox="-4 -2 54 66" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
              <path class="lb-d lb-1" pathLength="1" d="M5 21h28v35H5z"/><path class="lb-d lb-2" pathLength="1" d="M33 21l7 2.6v31.2L33 56"/>
              <path class="lb-d lb-3" pathLength="1" d="M14 21.5v-6.5a5 5 0 0 1 10 0v6.5"/><circle class="lb-d lb-4" pathLength="1" cx="14" cy="22.6" r="1.6"/><circle class="lb-d lb-4" pathLength="1" cx="24" cy="22.6" r="1.6"/>
            </svg>
            <span class="lbag__tag"><i></i>SF</span>
          </div>
          <span class="lbag__shadow"></span>
        </div>
        <div class="login__brand"><h1 class="lname">${'SF URBAN'.split('').map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</h1><span class="lrule"></span><p class="lkicker">Panel privado</p></div>
        <p class="muted small login__note">Solo para el equipo de la tienda.</p>
        <label class="field"><span>Usuario</span><input class="input" name="user" type="text" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" required></label>
        <label class="field"><span>Contraseña</span><input class="input" name="password" type="password" autocomplete="current-password" required></label>
        <p class="err" data-err>${esc(msg)}</p>
        <button class="btn btn--accent" type="submit">Entrar</button>
      </form>
    </section>`;
    $('[data-login]').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, b = $('button', f), err = $('[data-err]');
      b.disabled = true; b.innerHTML = '<span class="spin"></span>'; err.textContent = '';
      try {
        const email = userToEmail(f.user.value);
        if (!email) throw new Error('invalid');
        await login(email, f.password.value); await start();
      }
      catch (ex) { err.textContent = /invalid/i.test(ex.message) ? 'Usuario o contraseña incorrectos.' : ex.message; b.disabled = false; b.textContent = 'Entrar'; }
    });
  }

  /* ---------------- Estado del panel ---------------- */
  const TABS = [['resumen', 'Resumen'], ['ventas', 'Ventas'], ['inventario', 'Inventario'], ['pedidos', 'Pedidos'], ['clientes', 'Clientes'], ['consentimientos', 'Consentimientos']];
  const st = {
    tab: (location.hash.slice(1) && TABS.some(t => t[0] === location.hash.slice(1))) ? location.hash.slice(1) : 'resumen',
    products: [], categories: [], orders: [], consents: [], customers: [], admins: [], events: [], accounts: [],
    q: '', loaded: false, period: 'dia', metric: 'dinero', orderFilter: 'todos', table: false,
  };

  async function start() {
    if (!cfg.url || !cfg.anonKey) {
      app.innerHTML = `<section class="login"><div class="login__box"><h1>Falta conectar</h1><p class="muted">Pon la URL y la anon key de Supabase en <code>config.js → supabase</code>.</p></div></section>`;
      return;
    }
    if (!session) return showLogin();
    try {
      const me = await api('admins?select=email');
      if (!me.length) { saveSession(null); return showLogin('Este usuario no está autorizado como administrador.'); }
    } catch (ex) { if (ex.message !== 'Sesión expirada') { saveSession(null); showLogin(ex.message); } return; }
    shell();
    await load();
  }

  /* ---------- Estructura: barra superior con menú ≡, menú lateral y botón + ---------- */
  function shell() {
    const tabLabel = () => (TABS.find(t => t[0] === st.tab) || [, ''])[1];
    app.innerHTML = `
    <header class="top">
      <button class="glass-btn" data-menu-open aria-label="Abrir menú" aria-expanded="false" aria-controls="adminMenu">${IC.menu}</button>
      <div class="top__brand">${BAG}<div><span class="top__kicker">Panel SF Urban</span><h1 data-top-title>${esc(tabLabel())}</h1></div></div>
      <button class="top__buys" data-open-buys aria-label="Compras">${IC.compras}<b class="buy-badge" data-buy-badge hidden></b></button>
    </header>

    <div class="drawer" data-drawer hidden>
      <div class="drawer__scrim" data-menu-close></div>
      <nav class="drawer__panel glass" id="adminMenu" aria-label="Menú del panel">
        ${SF.seda && SF.disenoPortada ? '<div class="drawer__seda" aria-hidden="true"><canvas></canvas><span class="seda-grano"></span></div>' : ''}
        <div class="drawer__head">
          <div class="top__brand">${BAG}<div><span class="top__kicker">Panel</span><h1>SF URBAN</h1></div></div>
          <button class="glass-btn glass-btn--sm" data-menu-close aria-label="Cerrar menú">${IC.close}</button>
        </div>
        <div class="drawer__list">
          ${TABS.map(([k, l], i) => `<button class="drawer__item ${st.tab === k ? 'is-on' : ''}" data-tab="${k}" style="--i:${i}">${IC[k] || ''}<span>${l}</span></button>`).join('')}
        </div>
        <div class="drawer__foot">
          <button class="drawer__item drawer__item--tool" data-open-colors>${IC.colores}<span>Ajustes de la tienda</span></button>
          <p class="drawer__who">${esc(session?.email || '')}</p>
          <button class="drawer__danger drawer__reset" data-open-wipe>${IC.restablecer}<span>Restablecer</span></button>
        </div>
      </nav>
    </div>

    <div class="wrap" data-view><p class="muted"><span class="spin"></span> Cargando…</p></div>

    <div class="fab" data-fab>
      <div class="fab__scrim" data-fab-close></div>
      <div class="fab__menu" role="menu" aria-label="Acciones">
        ${[
          ['compras', 'Compras', 'data-open-buys', '<b class="buy-badge" data-buy-badge hidden></b>'],
          ['reload', 'Actualizar datos', 'data-reload'],
          ['tienda', 'Ver la tienda', 'data-go-store'],
          ['colores', 'Ajustes de la tienda', 'data-open-colors'],
          ['base', 'Base de datos', 'data-go-db'],
          ['restablecer', 'Restablecer', 'data-open-wipe', '', 'is-reset'],
          ['salir', 'Salir', 'data-logout'],
        ].map(([ic, label, attr, extra = '', cls = ''], i, arr) => `<button class="fab__item ${cls}" role="menuitem" ${attr} style="--i:${arr.length - 1 - i}"><span class="fab__label">${label}</span><span class="fab__ic glass">${IC[ic]}${extra}</span></button>`).join('')}
      </div>
      <button class="fab__btn glass" data-fab-toggle aria-label="Más acciones" aria-expanded="false">${IC.plus}</button>
    </div>`;

    // Menú lateral (≡)
    const drawer = $('[data-drawer]'), openBtn = $('[data-menu-open]');
    // Menú en seda ónix con olas vino (como Ajustes de la tienda); la tela solo se mueve con el menú abierto
    let menuSeda = null;
    const sedaMenu = (on) => {
      const c = $('.drawer__seda canvas', drawer); if (!c) return;
      if (on) { menuSeda = menuSeda || SF.seda(c, 'ajustes'); menuSeda.start(); }
      else setTimeout(() => { if (!drawer.classList.contains('is-open')) menuSeda?.stop(); }, 600);
    };
    const openMenu = () => { drawer.hidden = false; sedaMenu(true); requestAnimationFrame(() => drawer.classList.add('is-open')); openBtn.setAttribute('aria-expanded', 'true'); setTimeout(() => $('.drawer__item.is-on', drawer)?.focus(), 80); };
    const closeMenu = () => { drawer.classList.remove('is-open'); sedaMenu(false); openBtn.setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!drawer.classList.contains('is-open')) drawer.hidden = true; }, 380); };
    openBtn.onclick = openMenu;
    drawer.addEventListener('click', (e) => {
      if (e.target.closest('[data-menu-close]')) closeMenu();
      const t = e.target.closest('[data-tab]');
      if (t) {
        st.tab = t.dataset.tab; st.q = ''; history.replaceState(null, '', '#' + st.tab);
        $$('.drawer__item', drawer).forEach(x => x.classList.toggle('is-on', x === t));
        $('[data-top-title]').textContent = tabLabel();
        render(); scrollTo({ top: 0 }); closeMenu();
      }
      if (e.target.closest('[data-open-wipe], [data-open-colors]')) closeMenu();
    });

    // Botón + (acciones hacia arriba)
    const fab = $('[data-fab]'), fabBtn = $('[data-fab-toggle]');
    const setFab = (on) => { fab.classList.toggle('is-open', on); fabBtn.setAttribute('aria-expanded', String(on)); };
    fabBtn.onclick = () => setFab(!fab.classList.contains('is-open'));
    fab.addEventListener('click', (e) => {
      if (e.target.closest('[data-fab-close]')) return setFab(false);
      const it = e.target.closest('.fab__item'); if (!it) return;
      setFab(false);
      if (it.hasAttribute('data-reload')) load(true);
      else if (it.hasAttribute('data-go-store')) window.open('index.html', '_blank', 'noopener');
      else if (it.hasAttribute('data-logout')) logout();
      // data-go-db pide la clave de la base de datos (openDbGate)
      // data-open-buys y data-open-wipe los atienden sus propios escuchas
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { setFab(false); if (!drawer.hidden) closeMenu(); } });
  }

  // Trae todo una vez (y al tocar ↻). Los cálculos de estadísticas se hacen aquí mismo.
  async function load(force) {
    const v = $('[data-view]');
    if (force && v) v.insertAdjacentHTML('afterbegin', '<p class="muted small" data-loading><span class="spin"></span> Actualizando…</p>');
    try {
      const since = new Date(Date.now() - 90 * 864e5).toISOString();
      [st.products, st.categories, st.orders, st.customers, st.admins, st.consents, st.events, st.accounts] = await Promise.all([
        api('products?select=*&order=sort.asc,created_at.asc'),
        api('categories?select=*&order=sort.asc'),
        api('orders?select=*&order=created_at.desc&limit=2000'),
        api('customers?select=*&order=created_at.desc&limit=2000').catch(() => []),
        api('admins?select=email').catch(() => []),
        api('consent_records?select=*&order=server_ts.desc&limit=1000'),
        api(`events?select=type,user_id,anon_id,path,data,created_at&created_at=gte.${since}&order=created_at.desc&limit=10000`).catch(() => []),
        api('account_activity?select=*&order=created_at.desc&limit=1000').catch(() => []),
      ]);
      // Lo que ya existe al abrir el panel NO se anuncia como compra nueva (ni siquiera lo oculto por "Restablecer")
      if (!st.loaded) markNotified(st.orders);
      // "Restablecer" del panel: solo se muestra lo creado después de cada fecha de corte
      st.cuts = {};
      try { (await api('panel_cortes?select=categoria,desde')).forEach(c => { st.cuts[c.categoria] = c.desde; }); } catch {}
      applyCuts();
      st.loaded = true;
      updateBuyBadge(); startOrderWatch();
      render();
    } catch (ex) { if (v) v.innerHTML = `<div class="empty">${esc(ex.message)}</div>`; }
  }

  const CUT_FIELD = { pedidos: 'orders', movimientos: 'events', actividad: 'accounts', clientes: 'customers' };
  function applyCuts() {
    for (const [cat, key] of Object.entries(CUT_FIELD)) {
      const since = st.cuts?.[cat]; if (!since) continue;
      const t = new Date(since).getTime();
      st[key] = st[key].filter(r => new Date(r.created_at).getTime() > t);
    }
  }

  function render() {
    const v = $('[data-view]'); if (!v || !st.loaded) return;
    const views = { resumen, ventas, inventario: inventory, pedidos: orders, clientes, consentimientos: consents };
    // Las piezas entran animadas al llegar a un apartado; si solo se repinta el mismo (buscador, filtros) no
    if (SF.aparecer) { SF.aparecer.quieto = st._apTab === st.tab; st._apTab = st.tab; setTimeout(() => { SF.aparecer.quieto = false; }); }
    v.innerHTML = views[st.tab]();
    bindCharts(v);
  }

  /* =========================================================
     Cálculos (ventas = pedidos pagados, enviados o entregados)
     ========================================================= */
  const PAID = ['paid', 'shipped', 'delivered'];
  const isPaid = (o) => PAID.includes(o.status);
  const units = (o) => (o.items || []).reduce((a, i) => a + (+i.qty || 0), 0);
  const adminEmails = () => new Set(st.admins.map(a => a.email));
  const realCustomers = () => st.customers.filter(c => !adminEmails().has(c.email));
  const isAdminEmail = (email) => adminEmails().has(email);
  // Nombre a mostrar: el que escribió al registrarse o, si no hay, la primera parte del correo
  const displayName = (c) => (c?.name || '').trim() || (c?.email ? c.email.split('@')[0] : '(sin nombre)');
  const nickOf = (c) => (c?.nickname || '').trim();

  /* ---------- Movimientos de cuentas (registro de seguridad, siempre activo) ---------- */
  const ACCOUNT_ACTION = {
    signup: ['+', 'Creó su cuenta'],
    email_confirmed: ['@', 'Confirmó su correo'],
    login: ['›', 'Inició sesión'],
    password_reset_requested: ['?', 'Pidió recuperar la contraseña'],
    password_changed: ['*', 'Cambió su contraseña'],
    account_deleted: ['×', 'Eliminó su cuenta'],
    deleted_by_admin: ['×', 'Datos eliminados por la tienda'],
  };
  function accountList(rows, { withWho = true } = {}) {
    if (!rows.length) return '<p class="muted small" style="margin:0">Aún no hay movimientos.</p>';
    return `<ul class="acts">${rows.map(a => {
      const [ic, label] = ACCOUNT_ACTION[a.action] || ['•', a.action];
      const c = st.customers.find(x => x.id === a.user_id);
      // Si la cuenta se eliminó, sus movimientos quedan sin nombre ni correo
      const name = (!c && !a.name && !a.email) ? 'Cliente eliminado' : displayName(c || { name: a.name, email: a.email });
      const who = withWho
        ? `<b>${c ? `<button class="linkbtn" style="padding:0" data-customer="${esc(c.id)}">${esc(name)}</button>` : esc(name)}${isAdminEmail(a.email) ? '<span class="tag-admin">Admin</span>' : ''}</b><span class="muted small">${esc(label)} · ${esc(a.email || '')}</span>`
        : `<b>${esc(label)}</b>`;
      return `<li><span class="acts__ic" aria-hidden="true">${ic}</span><span class="acts__who">${who}</span><time>${date(a.created_at)}</time></li>`;
    }).join('')}</ul>`;
  }
  const day = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const fmtDay = (d) => `${d.getDate()} ${d.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '')}`;
  const compact = (n) => n >= 1e6 ? `$${(n / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M` : n >= 1e3 ? `$${Math.round(n / 1e3)} mil` : `$${n}`;

  // Agrupa las ventas por día (30), semana (12) o mes (12)
  function series(period, metric) {
    const now = day(new Date()), buckets = [];
    if (period === 'dia') for (let i = 29; i >= 0; i--) { const s = new Date(now); s.setDate(s.getDate() - i); const e = new Date(s); e.setDate(e.getDate() + 1); buckets.push({ s, e, label: fmtDay(s) }); }
    if (period === 'semana') {
      const monday = new Date(now); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
      for (let i = 11; i >= 0; i--) { const s = new Date(monday); s.setDate(s.getDate() - i * 7); const e = new Date(s); e.setDate(e.getDate() + 7); buckets.push({ s, e, label: `Sem. ${fmtDay(s)}` }); }
    }
    if (period === 'mes') for (let i = 11; i >= 0; i--) { const s = new Date(now.getFullYear(), now.getMonth() - i, 1); const e = new Date(s.getFullYear(), s.getMonth() + 1, 1); buckets.push({ s, e, label: s.toLocaleDateString('es-CO', { month: 'short', year: '2-digit' }) }); }
    const paid = st.orders.filter(isPaid);
    return buckets.map(b => {
      const os = paid.filter(o => { const t = new Date(o.created_at); return t >= b.s && t < b.e; });
      const value = metric === 'dinero' ? os.reduce((a, o) => a + o.total, 0) : os.reduce((a, o) => a + units(o), 0);
      return { label: b.label, value, tip: `${b.label}: ${metric === 'dinero' ? money(value) : value + ' prendas'} · ${os.length} pedido${os.length === 1 ? '' : 's'}` };
    });
  }

  function topProducts(limit = 10) {
    const m = new Map();
    for (const o of st.orders.filter(isPaid)) for (const i of o.items || []) {
      const r = m.get(i.productId) || { id: i.productId, name: i.name, units: 0, revenue: 0 };
      r.units += +i.qty || 0; r.revenue += (+i.qty || 0) * (+i.unitPrice || 0); m.set(i.productId, r);
    }
    return [...m.values()].map(r => ({ ...r, name: st.products.find(p => p.id === r.id)?.name || r.name })).sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, limit);
  }

  function customerStats(c) {
    const os = st.orders.filter(o => o.user_id === c.id);
    const paid = os.filter(isPaid);
    const stamps = paid.reduce((a, o) => a + units(o), 0);
    return { orders: os, paid, stamps, spent: paid.reduce((a, o) => a + o.total, 0), pending: os.filter(o => o.status === 'pending_payment').length, inCard: stamps % 10 };
  }

  /* =========================================================
     Gráficas (SVG propio, sin librerías). Una sola serie → un solo color (rojo
     de la marca, validado contra el fondo oscuro). Barras finas con punta
     redondeada, cuadrícula tenue, tooltip al pasar el dedo/mouse y vista de tabla.
     ========================================================= */
  function barChart(data, { fmt = (v) => v, height = 220 } = {}) {
    const W = 720, H = height, padL = 54, padR = 8, padT = 12, padB = 28;
    const max = Math.max(1, ...data.map(d => d.value));
    const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); const m = max / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; })();
    const ticks = [0, nice / 2, nice];
    const iw = W - padL - padR, ih = H - padT - padB, step = iw / data.length, bw = Math.max(3, Math.min(28, step - 4));
    const y = (v) => padT + ih - (v / nice) * ih;
    const every = Math.ceil(data.length / 8);
    const bar = (d, i) => {
      const x = padL + i * step + (step - bw) / 2, top = y(d.value), h = padT + ih - top;
      if (h <= 0) return `<rect class="ch-hit" x="${padL + i * step}" y="${padT}" width="${step}" height="${ih}" data-tip="${esc(d.tip)}"/>`;
      const r = Math.min(4, bw / 2, h);
      return `<path class="ch-bar" d="M${x},${padT + ih}V${top + r}Q${x},${top} ${x + r},${top}H${x + bw - r}Q${x + bw},${top} ${x + bw},${top + r}V${padT + ih}Z"/>
        <rect class="ch-hit" x="${padL + i * step}" y="${padT}" width="${step}" height="${ih}" data-tip="${esc(d.tip)}"/>`;
    };
    return `<div class="chart" data-chart>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfica de barras">
        ${ticks.map(t => `<line class="ch-grid" x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}"/><text class="ch-ax" x="${padL - 8}" y="${y(t) + 4}" text-anchor="end">${esc(fmt(t))}</text>`).join('')}
        ${data.map(bar).join('')}
        ${data.map((d, i) => (data.length - 1 - i) % every === 0 ? `<text class="ch-ax" x="${padL + i * step + step / 2}" y="${H - 8}" text-anchor="middle">${esc(d.label)}</text>` : '').join('')}
      </svg>
      <div class="ch-tip" hidden></div>
    </div>`;
  }
  function bindCharts(root) {
    $$('[data-chart]', root).forEach(ch => {
      const tip = $('.ch-tip', ch);
      const show = (e) => {
        const t = e.target.closest('[data-tip]'); if (!t) { tip.hidden = true; return; }
        $$('.ch-hit', ch).forEach(h => h.classList.toggle('is-on', h === t));
        tip.textContent = t.dataset.tip; tip.hidden = false;
        const r = ch.getBoundingClientRect(), b = t.getBoundingClientRect();
        tip.style.left = Math.min(r.width - tip.offsetWidth - 4, Math.max(4, b.left - r.left + b.width / 2 - tip.offsetWidth / 2)) + 'px';
      };
      ch.addEventListener('pointermove', show);
      ch.addEventListener('pointerdown', show);
      ch.addEventListener('pointerleave', () => { tip.hidden = true; $$('.ch-hit', ch).forEach(h => h.classList.remove('is-on')); });
    });
  }
  // Barras horizontales (ranking): el nombre siempre visible, el valor al final
  const hbars = (rows, val, fmt) => {
    const max = Math.max(1, ...rows.map(val));
    return `<div class="hbars">${rows.map(r => `<div class="hbar"><span class="hbar__name">${esc(r.name)}</span><span class="hbar__track"><i style="width:${Math.max(2, (val(r) / max) * 100)}%"></i></span><span class="hbar__val">${fmt(r)}</span></div>`).join('')}</div>`;
  };
  const tableView = (rows, cols) => `<div class="tbl-wrap"><table><thead><tr>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const kpi = (label, value, sub = '', tone = '') => `<div class="kpi ${tone}"><span class="kpi__label">${label}</span><b class="kpi__value">${value}</b>${sub ? `<span class="kpi__sub">${sub}</span>` : ''}</div>`;

  /* =========================================================
     Resumen
     ========================================================= */
  function resumen() {
    const now = new Date(), monthStart = new Date(now.getFullYear(), now.getMonth(), 1), weekAgo = Date.now() - 7 * 864e5, d30 = Date.now() - 30 * 864e5;
    const paid = st.orders.filter(isPaid);
    const month = paid.filter(o => new Date(o.created_at) >= monthStart);
    const pend = st.orders.filter(o => o.status === 'pending_payment');
    const cust = realCustomers();
    const newWeek = cust.filter(c => new Date(c.created_at) >= weekAgo).length;
    const active30 = cust.filter(c => c.last_login_at && new Date(c.last_login_at) >= d30).length;
    const low = [];
    st.products.filter(p => p.status === 'active').forEach(p => (p.sizes || []).forEach(s => { const k = +(p.stock?.[s] || 0); if (k <= 3) low.push({ p, s, k }); }));
    const visitors7 = new Set(st.events.filter(e => new Date(e.created_at) >= weekAgo).map(e => e.user_id || e.anon_id)).size;
    const top = topProducts(5);
    return `
    <div class="kpis">
      ${kpi('Ventas este mes', money(month.reduce((a, o) => a + o.total, 0)), `${month.length} pedido${month.length === 1 ? '' : 's'} pagado${month.length === 1 ? '' : 's'}`)}
      ${kpi('Por cobrar', money(pend.reduce((a, o) => a + o.total, 0)), `${pend.length} pedido${pend.length === 1 ? '' : 's'} reservado${pend.length === 1 ? '' : 's'}`, pend.length ? 'kpi--warn' : '')}
      ${kpi('Clientes con cuenta', cust.length, `${newWeek} nuevo${newWeek === 1 ? '' : 's'} esta semana · ${active30} activo${active30 === 1 ? '' : 's'} (30 días)`)}
      ${kpi('Prendas vendidas', paid.reduce((a, o) => a + units(o), 0), 'en total')}
      ${kpi('Visitantes (7 días)', visitors7, 'solo quienes aceptaron analítica')}
      ${kpi('Tallas por agotarse', low.length, low.length ? 'quedan 3 o menos' : 'todo con stock', low.length ? 'kpi--warn' : '')}
    </div>
    <section class="card">
      <div class="card__head"><h2>Ventas de los últimos 30 días</h2><button class="btn btn--sm btn--ghost" data-goto="ventas">Ver más</button></div>
      ${barChart(series('dia', 'dinero'), { fmt: compact })}
    </section>
    <div class="grid-2">
      <section class="card">
        <div class="card__head"><h2>Más vendidos</h2><button class="btn btn--sm btn--ghost" data-goto="ventas">Ver todos</button></div>
        ${top.length ? hbars(top, r => r.units, r => `${r.units} u.`) : '<p class="muted small">Aún no hay ventas pagadas.</p>'}
      </section>
      <section class="card">
        <div class="card__head"><h2>Inventario por agotarse</h2><button class="btn btn--sm btn--ghost" data-goto="inventario">Inventario</button></div>
        ${low.length ? `<ul class="list">${low.slice(0, 8).map(x => `<li><span>${esc(x.p.name)} · talla <b>${esc(x.s)}</b></span><span class="${x.k === 0 ? 'out' : 'low'}">${x.k === 0 ? 'Agotada' : x.k + ' u.'}</span></li>`).join('')}</ul>` : '<p class="muted small">Todo con buen stock.</p>'}
      </section>
    </div>
    <section class="card">
      <div class="card__head"><h2>Últimos pedidos</h2><button class="btn btn--sm btn--ghost" data-goto="pedidos">Ver todos</button></div>
      ${st.orders.length ? `<ul class="list">${st.orders.slice(0, 6).map(o => `<li><span><b>${esc(o.number)}</b> · ${esc(o.customer?.name || '')} <span class="muted small">${date(o.created_at)}</span></span><span><span class="chip chip--o-${o.status}">${ORDER_STATUS[o.status]}</span> ${money(o.total)}</span></li>`).join('')}</ul>` : '<p class="muted small">Aún no hay pedidos.</p>'}
    </section>`;
  }

  /* =========================================================
     Ventas (por día, semana o mes) + productos más vendidos
     ========================================================= */
  function ventas() {
    const data = series(st.period, st.metric);
    const total = data.reduce((a, d) => a + d.value, 0);
    const paid = st.orders.filter(isPaid);
    const ticket = paid.length ? Math.round(paid.reduce((a, o) => a + o.total, 0) / paid.length) : 0;
    const top = topProducts(15);
    const byCat = st.categories.map(c => ({ name: c.label, units: top.filter(t => st.products.find(p => p.id === t.id)?.category === c.id).reduce((a, t) => a + t.units, 0) })).filter(c => c.units);
    const unitLabel = { dia: 'los últimos 30 días', semana: 'las últimas 12 semanas', mes: 'los últimos 12 meses' }[st.period];
    return `
    <div class="bar">
      <div class="seg">${[['dia', 'Días'], ['semana', 'Semanas'], ['mes', 'Meses']].map(([k, l]) => `<button data-period="${k}" class="${st.period === k ? 'is-on' : ''}">${l}</button>`).join('')}</div>
      <div class="seg">${[['dinero', 'Dinero'], ['prendas', 'Prendas']].map(([k, l]) => `<button data-metric="${k}" class="${st.metric === k ? 'is-on' : ''}">${l}</button>`).join('')}</div>
    </div>
    <div class="kpis">
      ${kpi(`Total en ${unitLabel}`, st.metric === 'dinero' ? money(total) : `${total} prendas`)}
      ${kpi('Ticket promedio', money(ticket), 'por pedido pagado')}
      ${kpi('Pedidos pagados', paid.length, 'desde el inicio')}
    </div>
    <section class="card">
      <div class="card__head"><h2>${st.metric === 'dinero' ? 'Ventas en pesos' : 'Prendas vendidas'} · ${unitLabel}</h2><button class="btn btn--sm btn--ghost" data-table>${st.table ? 'Ver gráfica' : 'Ver tabla'}</button></div>
      ${st.table ? tableView(data, [['Periodo', d => esc(d.label)], [st.metric === 'dinero' ? 'Ventas' : 'Prendas', d => st.metric === 'dinero' ? money(d.value) : d.value]]) : barChart(data, { fmt: st.metric === 'dinero' ? compact : (v) => Math.round(v) })}
      <p class="muted small">Cuenta los pedidos <b>pagados, enviados o entregados</b>. Los reservados sin pagar no suman hasta que los marques como pagados en Pedidos.</p>
    </section>
    <div class="grid-2">
      <section class="card">
        <div class="card__head"><h2>Productos más vendidos</h2></div>
        ${top.length ? tableView(top, [['Prenda', r => esc(r.name)], ['Unidades', r => r.units], ['Ingresos', r => money(r.revenue)]]) : '<p class="muted small">Aún no hay ventas pagadas.</p>'}
      </section>
      <section class="card">
        <div class="card__head"><h2>Por categoría</h2></div>
        ${byCat.length ? hbars(byCat, r => r.units, r => `${r.units} u.`) : '<p class="muted small">Aún no hay ventas pagadas.</p>'}
      </section>
    </div>`;
  }

  /* =========================================================
     Clientes
     ========================================================= */
  function clientes() {
    const q = st.q.toLowerCase();
    const cust = realCustomers();
    // En la lista salen TODAS las cuentas (también las de ustedes, marcadas como Admin)
    const list = st.customers.filter(c => (!q || [c.name, c.nickname, c.email, c.phone].join(' ').toLowerCase().includes(q))
      && (!st.onlyInactive || (!isAdminEmail(c.email) && daysInactive(c) >= INACTIVE_DAYS)));
    const inactiveCount = cust.filter(c => daysInactive(c) >= INACTIVE_DAYS).length;
    const d30 = Date.now() - 30 * 864e5;
    return `
    <div class="kpis">
      ${kpi('Clientes con cuenta', cust.length, `${st.customers.length - cust.length} cuenta${st.customers.length - cust.length === 1 ? '' : 's'} de administrador aparte`)}
      ${kpi('Iniciaron sesión (30 días)', cust.filter(c => c.last_login_at && new Date(c.last_login_at) >= d30).length)}
      ${kpi('Con al menos una compra', cust.filter(c => st.orders.some(o => o.user_id === c.id && isPaid(o))).length)}
      ${kpi('Aceptan publicidad', cust.filter(c => c.marketing).length)}
    </div>
    <div class="bar"><input class="input" type="search" placeholder="Buscar por nombre, apodo, correo o celular…" value="${esc(st.q)}" data-q>
      <div class="bar__end">
        <button class="chipbtn ${st.onlyInactive ? 'is-on' : ''}" data-inactive>Inactivos (+${INACTIVE_DAYS} días) <span>${inactiveCount}</span></button>
        <button class="btn btn--sm" data-open-log>Movimientos <span class="muted">${st.accounts.length + st.events.filter(e => e.user_id).length}</span></button>
      </div></div>
    ${list.length ? `<div class="clist">${list.map(c => {
      const s = customerStats(c), seen = lastSeen(c);
      return `<button class="crow" data-customer="${esc(c.id)}">
        <span class="crow__avatar">${c.avatar_url ? `<img src="${esc(c.avatar_url)}" alt="">` : esc(displayName(c).charAt(0).toUpperCase())}</span>
        <span class="crow__main">
          <b class="crow__name">${esc(displayName(c))}${nickOf(c) ? ` <span class="crow__nick">“${esc(nickOf(c))}”</span>` : ''}${isAdminEmail(c.email) ? '<span class="tag-admin">Admin</span>' : ''}</b>
          <span class="crow__info">${[c.phone ? esc(fmtPhone(c.phone)) : '', esc(c.email)].filter(Boolean).join(' · ')}</span>
          <span class="crow__info crow__info--muted">${seen ? 'En línea ' + ago(seen) : 'Sin ingresos todavía'} · ${c.login_count || 0} ingreso${c.login_count === 1 ? '' : 's'}${daysInactive(c) >= INACTIVE_DAYS && !isAdminEmail(c.email) ? ' · <span class="low">Inactivo</span>' : ''}</span>
        </span>
        <span class="crow__stat"><b>${s.paid.length}</b><span class="muted small">compras</span></span>
        <span class="crow__stat"><b>${money(s.spent)}</b><span class="muted small">total</span></span>
        <span class="crow__dots" title="Tarjeta SF Club: ${s.inCard} de 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < s.inCard ? 'on' : ''}"></i>`).join('')}</span>
      </button>`;
    }).join('')}</div>` : `<div class="empty">${st.customers.length ? 'Nadie coincide con la búsqueda.' : 'Aún no hay cuentas. Cuando alguien se registre en la tienda, aparecerá aquí.'}</div>`}`;
  }

  const EVENT_LABEL = { view: 'Vio una sección', product_view: 'Vio una prenda', add_to_cart: 'Agregó al carrito', remove_from_cart: 'Quitó del carrito', wishlist_add: 'Guardó en favoritos', wishlist_remove: 'Quitó de favoritos', search: 'Buscó', filter: 'Filtró', sign_up: 'Creó su cuenta', login: 'Inició sesión', logout: 'Cerró sesión', checkout_order_created: 'Hizo un pedido', notify_me: 'Pidió aviso de prenda', chat_open: 'Abrió el chat', chat_message: 'Escribió al asistente' };
  function eventText(e) {
    const d = e.data || {};
    const prod = d.productId ? st.products.find(p => p.id === d.productId)?.name || d.productId : '';
    const extra = [prod, d.size ? `talla ${d.size}` : '', d.q ? `“${d.q}”` : '', d.view || '', d.orderNumber || '', d.total ? money(d.total) : ''].filter(Boolean).join(' · ');
    return `${EVENT_LABEL[e.type] || e.type}${extra ? ` <span class="muted">${esc(extra)}</span>` : ''}`;
  }

  /* =========================================================
     COMPRAS: registro completo de cada compra + aviso a los administradores
     ========================================================= */
  const ADMIN_WA = (SF.config.adminWhatsapp || []).map(n => String(n).replace(/\D/g, '')).filter(Boolean);
  const SEEN_KEY = 'sf-admin-compras-vistas';
  const payMethod = (id) => (SF.PAY_METHODS || []).find(m => m.id === id);
  const payLabel = (id) => { const m = payMethod(id); return m ? m.label : 'Sin elegir'; };
  const PAY_STATE = {
    pending_payment: ['', 'No ha pagado', 'warn'], paid: ['', 'Pagado', 'ok'], shipped: ['', 'Pagado · enviado', 'ok'],
    delivered: ['', 'Pagado · entregado', 'ok'], cancelled: ['', 'Cancelado', 'muted'], refunded: ['', 'Reembolsado', 'muted'],
  };
  // Datos del pago en línea (los escribe SOLO el servidor tras verificar con Wompi)
  const WOMPI_STATE = { STARTED: 'Abrió el pago, aún no paga', PENDING: 'Pendiente en el banco', APPROVED: 'Aprobado', DECLINED: 'Rechazado', VOIDED: 'Anulado', ERROR: 'Error' };
  const WOMPI_METHOD = { CARD: 'Tarjeta', PSE: 'PSE', NEQUI: 'Nequi', BANCOLOMBIA_TRANSFER: 'Botón Bancolombia', BANCOLOMBIA_QR: 'QR Bancolombia', DAVIPLATA: 'Daviplata', BANCOLOMBIA_COLLECT: 'Corresponsal Bancolombia' };
  function wompiText(o) {
    const p = o.payment_info; if (o.payment_method !== 'wompi' || !p) return '';
    return [WOMPI_STATE[p.status] || p.status, p.method_type ? (WOMPI_METHOD[p.method_type] || p.method_type) : '', p.txn_id ? `transacción ${p.txn_id}` : ''].filter(Boolean).join(' · ');
  }
  function wompiBlock(o) {
    const p = o.payment_info; if (o.payment_method !== 'wompi' || !p) return '';
    return `<p class="small">Wompi: <b>${esc(WOMPI_STATE[p.status] || p.status || '—')}</b>${p.method_type ? ` · ${esc(WOMPI_METHOD[p.method_type] || p.method_type)}` : ''}${p.txn_id ? `<br><span class="muted">Transacción ${esc(p.txn_id)}</span>` : ''}${p.at ? `<br><span class="muted">${date(p.at)}</span>` : ''}</p>${p.alerta ? `<p class="small" style="color:var(--accent)">Alerta: ${esc(p.alerta)}</p>` : ''}`;
  }
  const addrText = (a) => a ? [a.line1, a.line2, a.city, a.region].filter(Boolean).join(', ') : '';
  const seenAt = () => { try { return localStorage.getItem(SEEN_KEY) || ''; } catch { return ''; } };
  const isNewSince = (o, s) => !s || new Date(o.created_at).getTime() > new Date(s).getTime();
  const markSeen = () => { try { localStorage.setItem(SEEN_KEY, new Date().toISOString()); } catch {} updateBuyBadge(); };
  function updateBuyBadge() {
    const s = seenAt(); const n = st.orders.filter(o => isNewSince(o, s)).length;
    $$('[data-buy-badge]').forEach(b => { b.textContent = n > 99 ? '99+' : n; b.hidden = !n; });
    $('[data-open-buys]')?.classList.toggle('has-new', !!n);
  }

  // Mensaje para avisar a los administradores (lo redacta el panel con los datos reales)
  function adminOrderMessage(o) {
    const c = o.customer || {}, [, state, tone0] = PAY_STATE[o.status] || ['', o.status, ''], ic = { ok: '✅', warn: '❌', muted: '🚫' }[tone0] || '';
    const lines = (o.items || []).map(i => `• ${i.qty} × ${i.name} (talla ${i.size}) — ${money(i.unitPrice * i.qty)}`).join('\n');
    return [
      `🛍️ *Nueva compra en SF Urban*`,
      `Pedido *${o.number}* · ${date(o.created_at)}`,
      ``,
      `👤 *${c.name || 'Cliente'}*${c.phone ? ` · 📱 ${fmtPhone(c.phone)}` : ''}${c.email ? ` · ${c.email}` : ''}`,
      `Compró:`,
      lines,
      o.discount ? `Descuento tarjeta SF Club: −${money(o.discount)}` : null,
      `*Total: ${money(o.total)}*${o.shipping ? ` (envío ${money(o.shipping)})` : ' (envío gratis)'}`,
      ``,
      `💳 Método de pago: *${payLabel(o.payment_method)}*`,
      `${ic} Estado del pago: *${state}*`,
      wompiText(o) ? `🔐 Wompi: ${wompiText(o)}` : null,
      `📍 Dirección: ${addrText(o.address) || 'No registrada'}`,
      o.notes ? `📝 Nota: ${o.notes}` : null,
    ].filter(x => x !== null).join('\n');
  }
  // Mensaje al cliente sobre ESTE pedido (tenga o no cuenta)
  function orderClientMessage(o) {
    if (o.status === 'shipped' && trackingOf(o)) return shipClientMessage(o);
    const cu = st.customers.find(x => x.id === o.user_id);
    const n = (cu && nickOf(cu)) || String(o.customer?.name || '').trim().split(/\s+/)[0] || '';
    const pm = payMethod(o.payment_method);
    return `¡Hola${n ? ' ' + n : ''}! 👋 Te escribimos de SF Urban sobre tu pedido *${o.number}* (${(o.items || []).map(i => `${i.qty} × ${i.name}, talla ${i.size}`).join('; ')}) por *${money(o.total)}*. ${STATUS_LINE[o.status] || ''}${pm && o.status === 'pending_payment' ? ` Elegiste pagar con *${pm.label}*.` : ''} Cualquier duda, responde este mensaje. ¡Gracias por tu compra! 🖤`;
  }
  const adminWaButtons = (o) => ADMIN_WA.map((n, i) => `<a class="btn btn--sm btn--wa" href="https://api.whatsapp.com/send?phone=${n}&text=${encodeURIComponent(adminOrderMessage(o))}" target="_blank" rel="noopener">Avisar a admin ${i + 1} · ${esc(fmtPhone(n))}</a>`).join('');

  /* =========================================================
     ENVÍO CON GUÍA DE RASTREO + CORREOS AUTOMÁTICOS
     - La guía se guarda en orders.shipping_info (db/supabase-envios.sql)
     - Los correos los envía el servidor (whatsapp-agente/correos.js), una sola vez cada uno
     ========================================================= */
  const CARRIERS = SF.config.transportadoras || [];
  function trackingOf(o) {
    const s = o.shipping_info || {}; if (!s.guia) return null;
    const c = CARRIERS.find(x => x.id === s.transportadora_id);
    return { carrier: s.transportadora || c?.name || 'Transportadora', guia: s.guia, url: s.url || c?.url || '', at: s.at };
  }
  function shipClientMessage(o) {
    const t = trackingOf(o); if (!t) return orderClientMessage(o);
    const cu = st.customers.find(x => x.id === o.user_id);
    const n = (cu && nickOf(cu)) || String(o.customer?.name || '').trim().split(/\s+/)[0] || '';
    return `¡Hola${n ? ' ' + n : ''}! 👋 Te escribimos de SF Urban: tu pedido *${o.number}* ya va en camino 🚚\n\nTransportadora: *${t.carrier}*\nNúmero de guía: *${t.guia}*${t.url ? `\nRastréalo aquí 👉 ${t.url}` : ''}\n\nCualquier duda, responde este mensaje. ¡Gracias por tu compra! 🖤`;
  }
  // Pide al servidor que envíe el correo; nunca bloquea el panel si el servidor está dormido
  async function emailCustomer(o, tipo) {
    if (!SF.config.agentUrl || !o?.customer?.email) return null;
    try {
      const r = await fetch(`${SF.config.agentUrl}/correo/pedido`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: o.id, tipo }) });
      const j = await r.json().catch(() => ({}));
      if (j.sent) { o.emails = { ...(o.emails || {}), [tipo]: tipo === 'enviado' ? { guia: trackingOf(o)?.guia, at: new Date().toISOString() } : new Date().toISOString() }; }
      return j;
    } catch { return { sent: false, reason: 'El servidor no respondió (puede estar despertando). Intenta de nuevo en un minuto.' }; }
  }
  const emailNote = (j, what) => !j ? '' : j.sent ? ` · correo de ${what} enviado a ${j.to}` : j.already ? '' : ` · correo no enviado: ${j.reason}`;
  function shipBlock(o) {
    const t = trackingOf(o), wa = waNumber(o.customer?.phone);
    if (!t) return ['paid', 'shipped'].includes(o.status) ? `<div class="ship ship--empty"><span class="small">Sin guía de envío todavía.</span><button class="btn btn--sm" data-ship="${esc(o.id)}">Registrar guía de envío</button></div>` : '';
    const mailed = o.emails?.enviado?.guia === t.guia;
    return `<div class="ship">
      <div class="ship__info"><span class="ship__lbl">Envío</span><b>${esc(t.carrier)}</b> · guía <b class="ship__guia">${esc(t.guia)}</b>${t.at ? ` <span class="muted small">· ${date(t.at)}</span>` : ''}<br>
        <span class="muted small">${mailed ? 'El cliente ya recibió el correo con la guía.' : o.customer?.email ? 'Correo con la guía: pendiente.' : 'El pedido no tiene correo.'}</span></div>
      <div class="ship__btns">
        ${wa ? `<a class="btn btn--sm btn--wa" href="https://api.whatsapp.com/send?phone=${wa}&text=${encodeURIComponent(shipClientMessage(o))}" target="_blank" rel="noopener">Enviar guía por WhatsApp</a>` : ''}
        ${!mailed && o.customer?.email && o.status === 'shipped' ? `<button class="btn btn--sm btn--ghost" data-ship-mail="${esc(o.id)}">Enviar correo</button>` : ''}
        ${t.url ? `<a class="btn btn--sm btn--ghost" href="${esc(t.url)}" target="_blank" rel="noopener">Rastrear</a>` : ''}
        <button class="btn btn--sm btn--ghost" data-ship="${esc(o.id)}">Editar guía</button>
      </div>
    </div>`;
  }
  /** Registrar / editar la guía. Al guardar, el pedido pasa a Enviado y el cliente recibe el correo. */
  function openShip(o, after) {
    const s = o.shipping_info || {};
    const el = document.createElement('div'); el.className = 'sheet';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.remove(); document.body.style.overflow = ''; after?.(); };
    const cur = s.transportadora_id || CARRIERS[0]?.id || 'otra';
    el.innerHTML = `
    <div class="sheet__panel" role="dialog" aria-modal="true" aria-label="Guía de envío">
      <div class="sheet__head"><h2>Guía de envío · ${esc(o.number)}</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <div class="sheet__body">
        <p class="muted small" style="margin-top:0">${esc(o.customer?.name || '')} · ${esc(addrText(o.address) || 'sin dirección')}</p>
        <form class="form ship-form" data-ship-form>
          <label class="field"><span>Transportadora</span><select class="select" name="carrier">${CARRIERS.map(c => `<option value="${esc(c.id)}" ${c.id === cur ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
          <label class="field" data-other ${cur === 'otra' ? '' : 'hidden'}><span>Nombre de la transportadora</span><input class="input" name="other" maxlength="40" value="${esc(cur === 'otra' ? s.transportadora || '' : '')}" placeholder="Ej. mensajero propio"></label>
          <label class="field"><span>Número de guía</span><input class="input" name="guia" required maxlength="40" autocomplete="off" inputmode="text" value="${esc(s.guia || '')}" placeholder="Ej. 2400123456"></label>
          <label class="field"><span>Enlace de rastreo <span class="muted">(opcional; si lo dejas vacío se usa la página de la transportadora)</span></span><input class="input" name="url" type="url" maxlength="300" value="${esc(s.url || '')}" placeholder="https://…"></label>
          ${o.customer?.email ? `<label class="ship-mail"><input type="checkbox" name="mail" checked><span><b>Enviar correo al cliente</b><small>"Tu pedido va en camino", con la guía, a ${esc(o.customer.email)}</small></span></label>` : '<p class="muted small">Este pedido no tiene correo: avísale por WhatsApp después de guardar.</p>'}
          <p class="muted small" style="margin:0">Al guardar, el pedido queda como <b>Enviado</b>.</p>
          <button class="btn" data-ship-save>Guardar guía</button>
        </form>
        <div data-ship-done></div>
      </div>
    </div>`;
    const f = $('[data-ship-form]', el);
    f.carrier.addEventListener('change', () => { $('[data-other]', el).hidden = f.carrier.value !== 'otra'; });
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) close(); });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const guia = f.guia.value.trim().replace(/\s+/g, ' ');
      if (!guia) return toast('Escribe el número de guía', true);
      const url = f.url.value.trim();
      if (url && !/^https:\/\//i.test(url)) return toast('El enlace debe empezar por https://', true);
      const c = CARRIERS.find(x => x.id === f.carrier.value) || { id: 'otra', name: 'Otra' };
      const name = c.id === 'otra' ? (f.other.value.trim() || 'Mensajero') : c.name;
      const info = { transportadora_id: c.id, transportadora: name, guia, url: url || null, at: s.guia === guia && s.at ? s.at : new Date().toISOString() };
      const btn = $('[data-ship-save]', el); btn.disabled = true; btn.textContent = 'Guardando…';
      try {
        const body = { shipping_info: info };
        if (['paid', 'pending_payment'].includes(o.status)) body.status = 'shipped';
        const [saved] = await api(`orders?id=eq.${o.id}`, { method: 'PATCH', body, prefer: 'return=representation' });
        Object.assign(o, saved);
        let j = null;
        if (f.mail?.checked && o.status === 'shipped') { btn.textContent = 'Enviando correo…'; j = await emailCustomer(o, 'enviado'); }
        toast('Guía guardada' + emailNote(j, 'envío'), !!(j && !j.sent && !j.already));
        const wa = waNumber(o.customer?.phone);
        f.hidden = true;
        $('[data-ship-done]', el).innerHTML = `<div class="ship-ok">
          <p><b>Listo.</b> ${esc(name)} · guía <b>${esc(guia)}</b>. El pedido quedó como <b>Enviado</b>.</p>
          ${j ? `<p class="small ${j.sent ? '' : 'muted'}">${j.sent ? `El cliente recibió el correo con la guía (${esc(j.to)}).` : esc(j.reason || '')}</p>` : ''}
          <div class="ship__btns">${wa ? `<a class="btn btn--wa" href="https://api.whatsapp.com/send?phone=${wa}&text=${encodeURIComponent(shipClientMessage(o))}" target="_blank" rel="noopener">Enviar guía por WhatsApp</a>` : '<span class="muted small">El cliente no dejó celular.</span>'}<button class="btn btn--ghost" data-close>Terminar</button></div>
        </div>`;
      } catch (ex) { toast(ex.message, true); btn.disabled = false; btn.textContent = 'Guardar guía'; }
    });
    setTimeout(() => f.guia.focus(), 50);
  }
  // Cambio de estado desde cualquier lista de pedidos
  async function changeOrderStatus(id, value, redraw) {
    const o = st.orders.find(x => x.id === id); if (!o) return;
    // Para "Enviado" primero se pide la guía (si aún no tiene)
    if (value === 'shipped' && !trackingOf(o)) { redraw(); return openShip(o, redraw); }
    try {
      const [saved] = await api(`orders?id=eq.${id}`, { method: 'PATCH', body: { status: value }, prefer: 'return=representation' });
      Object.assign(o, saved);
      // El inventario pudo cambiar (se descuenta al pagar): se recarga para verlo al día
      st.products = await api('products?select=*&order=sort.asc,created_at.asc');
      let j = null;
      if (value === 'paid' && !o.emails?.confirmado) j = await emailCustomer(o, 'confirmado');
      if (value === 'shipped' && trackingOf(o) && o.emails?.enviado?.guia !== trackingOf(o).guia) j = await emailCustomer(o, 'enviado');
      toast('Estado actualizado' + emailNote(j, value === 'paid' ? 'confirmación' : 'envío'), !!(j && !j.sent && !j.already));
    } catch (ex) { toast(ex.message, true); }
    redraw();
  }
  async function shipClick(e, redraw) {
    const b = e.target.closest('[data-ship]');
    if (b) { const o = st.orders.find(x => x.id === b.dataset.ship); if (o) openShip(o, redraw); return true; }
    const m = e.target.closest('[data-ship-mail]');
    if (m) {
      const o = st.orders.find(x => x.id === m.dataset.shipMail); if (!o) return true;
      m.disabled = true; m.textContent = 'Enviando…';
      const j = await emailCustomer(o, 'enviado');
      toast(j?.sent ? `Correo enviado a ${j.to}` : (j?.reason || 'No se pudo enviar'), !j?.sent); redraw(); return true;
    }
    return false;
  }

  function buyCard(o) {
    const c = o.customer || {}, [ic, state, tone] = PAY_STATE[o.status] || ['', o.status, ''];
    const wa = waNumber(c.phone);
    return `<article class="buy">
      <header class="buy__head">
        <div><b class="buy__num">${esc(o.number)}</b><span class="muted small">${date(o.created_at)}</span></div>
        <div class="buy__chips"><span class="paystate paystate--${tone}">${ic} ${esc(state)}</span><span class="paymethod">${esc(payLabel(o.payment_method))}</span></div>
      </header>
      <div class="buy__grid">
        <section><h4>Cliente</h4>
          <p><b>${esc(c.name || '—')}</b>${o.user_id && st.customers.some(x => x.id === o.user_id) ? ` <button class="linkbtn" data-customer-open="${esc(o.user_id)}">ver ficha</button>` : ' <span class="muted small">(sin cuenta)</span>'}</p>
          <p class="small">${c.phone ? esc(fmtPhone(c.phone)) : 'Sin celular'}<br>${c.email ? esc(c.email) : 'Sin correo'}</p>
        </section>
        <section><h4>Entrega</h4>
          <p class="small">${esc(addrText(o.address) || 'Sin dirección')}</p>
          ${o.notes ? `<p class="small">Nota: ${esc(o.notes)}</p>` : ''}
          ${wompiBlock(o)}
        </section>
        <section class="buy__items"><h4>Prendas</h4>
          <ul>${(o.items || []).map(i => `<li><span>${esc(i.qty)} × ${esc(i.name)} <span class="muted">· talla ${esc(i.size)}</span></span><span>${money(i.unitPrice * i.qty)}</span></li>`).join('')}</ul>
          <div class="buy__tot">
            <span>Subtotal ${money(o.subtotal)}</span>
            ${o.discount ? `<span class="loyal-txt">Tarjeta SF Club −${money(o.discount)}</span>` : ''}
            <span>Envío ${o.shipping ? money(o.shipping) : 'gratis'}</span>
            <b>Total ${money(o.total)}</b>
          </div>
        </section>
      </div>
      ${shipBlock(o)}
      <footer class="buy__actions">
        <label class="buy__status">Estado <select class="select" data-ostatus="${esc(o.id)}">${Object.entries(ORDER_STATUS).map(([k, l]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="buy__btns">
          ${adminWaButtons(o)}
          ${wa ? `<a class="btn btn--sm" href="https://api.whatsapp.com/send?phone=${wa}&text=${encodeURIComponent(orderClientMessage(o))}" target="_blank" rel="noopener">Escribir al cliente</a>` : ''}
          <button class="btn btn--sm btn--ghost" data-copy-buy="${esc(o.id)}">Copiar datos</button>
        </div>
      </footer>
    </article>`;
  }

  function openBuys() {
    const el = document.createElement('div'); el.className = 'sheet';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.remove(); document.body.style.overflow = ''; };
    const lastSeen = seenAt();
    markSeen();
    const f = { q: '', from: '', to: '', method: 'todos', state: 'todos' };
    const canNotify = 'Notification' in window;
    el.innerHTML = `
    <div class="sheet__panel sheet__panel--wide" role="dialog" aria-modal="true" aria-label="Registro de compras">
      <div class="sheet__head"><h2>Registro de compras</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <div class="sheet__body">
        <div data-buy-kpis></div>
        <div class="logf">
          <input class="input" type="search" placeholder="Nombre, celular, correo, ciudad o número de pedido…" data-bf="q">
          <label class="field"><span>Desde</span><input class="input" type="date" data-bf="from"></label>
          <label class="field"><span>Hasta</span><input class="input" type="date" data-bf="to"></label>
          <label class="field"><span>Método de pago</span><select class="select" data-bf="method"><option value="todos">Todos</option>${(SF.PAY_METHODS || []).map(m => `<option value="${m.id}">${esc(m.label)}</option>`).join('')}<option value="ninguno">Sin elegir</option></select></label>
          <label class="field"><span>Pago</span><select class="select" data-bf="state"><option value="todos">Todos</option><option value="nopago">No ha pagado</option><option value="pago">Pagado</option><option value="cancelado">Cancelado / reembolsado</option></select></label>
          <div class="field"><span>&nbsp;</span><button class="btn btn--sm" data-buy-csv>Descargar CSV</button></div>
        </div>
        ${canNotify && Notification.permission !== 'granted' ? '<p class="notifybox"><button class="linkbtn" data-notify-on>Activar avisos en este dispositivo</button> para que el panel te avise apenas alguien compre (con el panel abierto).</p>' : ''}
        <div data-buys></div>
      </div>
    </div>`;
    const filtered = () => {
      const q = f.q.toLowerCase(), qd = f.q.replace(/\D/g, '');
      const from = f.from ? new Date(f.from + 'T00:00:00') : null, to = f.to ? new Date(f.to + 'T23:59:59') : null;
      return st.orders.filter(o => {
        const t = new Date(o.created_at);
        if ((from && t < from) || (to && t > to)) return false;
        if (f.method === 'ninguno' ? o.payment_method : (f.method !== 'todos' && o.payment_method !== f.method)) return false;
        if (f.state === 'nopago' && o.status !== 'pending_payment') return false;
        if (f.state === 'pago' && !isPaid(o)) return false;
        if (f.state === 'cancelado' && !['cancelled', 'refunded'].includes(o.status)) return false;
        if (!q) return true;
        const c = o.customer || {};
        return [o.number, c.name, c.email, o.address?.city, o.address?.region].join(' ').toLowerCase().includes(q) || (qd.length >= 3 && String(c.phone || '').replace(/\D/g, '').includes(qd));
      });
    };
    const draw = () => {
      const list = filtered();
      const sum = (arr) => arr.reduce((a, o) => a + o.total, 0);
      $('[data-buy-kpis]', el).innerHTML = `<div class="kpis">
        ${kpi('Compras', list.length, `${lastSeen ? list.filter(o => isNewSince(o, lastSeen)).length : 0} nuevas desde tu última visita`)}
        ${kpi('Pagadas', money(sum(list.filter(isPaid))), `${list.filter(isPaid).length} pedidos`)}
        ${kpi('Por cobrar', money(sum(list.filter(o => o.status === 'pending_payment'))), `${list.filter(o => o.status === 'pending_payment').length} pedidos`, list.some(o => o.status === 'pending_payment') ? 'kpi--warn' : '')}
        ${kpi('Contra entrega', list.filter(o => o.payment_method === 'contraentrega').length, 'pedidos')}
      </div>`;
      $('[data-buys]', el).innerHTML = list.length ? list.map(o => (lastSeen && isNewSince(o, lastSeen) ? '<div class="buy-new">Nueva</div>' : '') + buyCard(o)).join('') : '<div class="empty">No hay compras con esos filtros.</div>';
    };
    el.addEventListener('input', (e) => { const k = e.target.dataset.bf; if (k) { f[k] = e.target.value; draw(); } });
    el.addEventListener('change', async (e) => {
      const k = e.target.dataset.bf; if (k) { f[k] = e.target.value; draw(); return; }
      if (e.target.matches('[data-ostatus]')) await changeOrderStatus(e.target.dataset.ostatus, e.target.value, () => { draw(); render(); });
    });
    el.addEventListener('click', async (e) => {
      if (e.target === el || e.target.closest('[data-close]')) close();
      if (await shipClick(e, () => { draw(); render(); })) return;
      const co = e.target.closest('[data-customer-open]'); if (co) openCustomer(co.dataset.customerOpen);
      const cp = e.target.closest('[data-copy-buy]');
      if (cp) { const o = st.orders.find(x => x.id === cp.dataset.copyBuy); try { await navigator.clipboard.writeText(adminOrderMessage(o).replace(/\*/g, '')); toast('Datos de la compra copiados'); } catch { toast('No se pudo copiar', true); } }
      if (e.target.closest('[data-notify-on]')) { const r = await Notification.requestPermission(); toast(r === 'granted' ? 'Listo: este dispositivo te avisará de cada compra nueva' : 'No se activaron los avisos', r !== 'granted'); if (r === 'granted') e.target.closest('.notifybox')?.remove(); }
      if (e.target.closest('[data-buy-csv]')) downloadOrdersCsv(filtered());
    });
    draw();
  }
  function downloadOrdersCsv(list) {
    const cols = [['Pedido', o => o.number], ['Fecha', o => date(o.created_at)], ['Cliente', o => o.customer?.name], ['Celular', o => o.customer?.phone], ['Correo', o => o.customer?.email], ['Dirección', o => addrText(o.address)], ['Prendas', o => (o.items || []).map(i => `${i.qty}x ${i.name} (${i.size})`).join(' | ')], ['Subtotal', o => o.subtotal], ['Descuento', o => o.discount || 0], ['Envío', o => o.shipping], ['Total', o => o.total], ['Método de pago', o => payLabel(o.payment_method)], ['Estado', o => ORDER_STATUS[o.status]], ['Pago en línea', o => wompiText(o)], ['Nota', o => o.notes]];
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '﻿' + [cols.map(c => c[0]).join(','), ...list.map(o => cols.map(c => cell(c[1](o))).join(','))].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `compras-sfurban-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* =========================================================
     RESTABLECER EL PANEL (empezar de cero) — con la contraseña de administrador
     La base de datos exige que la contraseña se haya escrito hace < 5 min
     (db/supabase-borrar-datos.sql), así que este menú no se puede saltar.
     ========================================================= */
  const WIPE_CATS = [
    { id: 'pedidos', title: 'Compras y ventas', desc: 'Pedidos, ventas, dinero recibido, gráficas y más vendidos.', count: () => { const paid = st.orders.filter(isPaid); return `${st.orders.length} pedidos · ${money(paid.reduce((a, o) => a + (+o.total || 0), 0))} recibido`; } },
    { id: 'movimientos', title: 'Movimientos de la tienda', desc: 'Visitas, búsquedas, favoritos, carritos y clics.', count: () => `${st.events.length} registros` },
    { id: 'actividad', title: 'Actividad de cuentas', desc: 'Registros, inicios de sesión y cambios de contraseña.', count: () => `${st.accounts.length} registros` },
    { id: 'clientes', title: 'Clientes', desc: 'La lista de clientes del panel. Sus cuentas siguen activas en la tienda.', count: () => `${realCustomers().length} clientes` },
  ];
  const cutDay = (d) => new Date(d).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  /* "Restablecer": primero la contraseña de administrador; después se elige qué dejar en cero.
     Solo se OCULTA del panel (fecha de corte); en la base de datos todo se conserva. */
  function openWipe() {
    const el = document.createElement('div'); el.className = 'sheet';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.remove(); document.body.style.overflow = ''; };
    el.innerHTML = `
    <div class="sheet__panel" role="dialog" aria-modal="true" aria-label="Restablecer el panel">
      <div class="sheet__head"><h2>Restablecer el panel</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <div class="sheet__body wipe" data-wipe-body></div>
    </div>`;
    const body = $('[data-wipe-body]', el);
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) close(); });

    // Paso 1: contraseña
    body.innerHTML = `
      <form class="wipe__gate" data-gate autocomplete="off">
        <span class="wipe__lock">${IC.lock}</span>
        <h3>Confirma que eres administrador</h3>
        <p class="muted small">Escribe la misma contraseña con la que entras al panel.</p>
        <input class="input" type="password" name="pw" autocomplete="current-password" placeholder="Contraseña" required>
        <p class="wipe__err" data-err></p>
        <button class="btn btn--accent btn--block" type="submit">Continuar</button>
      </form>`;
    const gate = $('[data-gate]', body);
    setTimeout(() => gate.pw.focus(), 60);
    gate.addEventListener('submit', async (e) => {
      e.preventDefault(); const err = $('[data-err]', gate); err.textContent = '';
      const b = gate.querySelector('[type=submit]'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Verificando…';
      try { await login(session?.email || ADMIN_USERS.sfurban1812, gate.pw.value); gate.pw.value = ''; step2(); }
      catch { err.textContent = 'Contraseña incorrecta.'; b.disabled = false; b.textContent = 'Continuar'; gate.pw.select(); }
    });

    // Paso 2: qué dejar en cero (y qué volver a mostrar)
    function step2() {
      const cuts = st.cuts || {};
      const hidden = WIPE_CATS.filter(c => cuts[c.id]);
      body.innerHTML = `
        <p class="wipe__info"><b>Restablecer deja el panel como nuevo</b>: las ventas, compras, gráficas y contadores vuelven a cero para empezar de nuevo desde hoy. <b>No se borra nada</b>: todo lo anterior queda guardado en la base de datos y lo puedes recuperar aquí mismo cuando quieras.</p>
        <div class="wipe__list">
          ${WIPE_CATS.map(c => `
            <label class="wipe__item is-on">
              <input type="checkbox" value="${c.id}" data-wipe-cat checked>
              <span class="wipe__txt"><b>${c.title}</b><small>${esc(c.desc)}</small><em>En el panel: ${esc(c.count())}${cuts[c.id] ? ` · desde el ${cutDay(cuts[c.id])}` : ''}</em></span>
            </label>`).join('')}
        </div>
        <button class="btn btn--accent btn--block" data-wipe-go>${IC.restablecer}&nbsp;Restablecer y empezar de cero</button><p class="muted small" style="margin:0;text-align:center">Puedes desmarcar lo que no quieras reiniciar.</p>
        ${hidden.length ? `
        <div class="wipe__restore">
          <h3>Recuperar lo anterior</h3>
          <p class="muted small">Vuelve a mostrar en el panel lo que había antes de restablecer (nunca se borró).</p>
          ${hidden.map(c => `<div class="wipe__rrow"><span><b>${c.title}</b><small>Restablecido el ${cutDay(cuts[c.id])}</small></span><button class="btn btn--sm" data-restore="${c.id}">${IC.eye}Recuperar</button></div>`).join('')}
        </div>` : ''}
        <button type="button" class="wipe__db" data-go-db>${IC.base}<span>Ver todos los datos en la base de datos</span></button>
        <p class="wipe__err" data-err></p>`;
      const go = $('[data-wipe-go]', body), err = $('[data-err]', body);
      const chosen = () => $$('[data-wipe-cat]:checked', body).map(i => i.value);
      body.addEventListener('change', () => { go.disabled = !chosen().length; $$('.wipe__item', body).forEach(l => l.classList.toggle('is-on', l.querySelector('input').checked)); });
      const run = async (cats, restaurar, btn) => {
        err.textContent = ''; btn.disabled = true;
        try {
          const cutsNow = await api('rpc/admin_limpiar_panel', { method: 'POST', body: { categorias: cats, restaurar } });
          st.cuts = cutsNow || {};
          if (!restaurar && cats.includes('pedidos')) { try { localStorage.removeItem(SEEN_KEY); } catch {} }
          close();
          toast(restaurar ? 'Listo, se recuperó lo anterior en el panel' : 'Panel restablecido: empieza de cero. Lo anterior quedó guardado.');
          await load(true);
        } catch (ex) {
          err.textContent = /contraseña/i.test(ex.message) ? 'Pasaron más de 5 minutos: cierra y vuelve a escribir tu contraseña.' : ex.message;
          btn.disabled = false;
        }
      };
      go.addEventListener('click', async () => {
        const cats = chosen(); if (!cats.length) return;
        const names = cats.map(id => WIPE_CATS.find(c => c.id === id).title).join(', ');
        if (!(await ask(`Restablecer el panel y empezar de cero:\n${names}\n\nNo se borra nada: lo anterior queda guardado y lo puedes recuperar.`, 'Restablecer'))) return;
        run(cats, false, go);
      });
      body.addEventListener('click', (e) => { const r = e.target.closest('[data-restore]'); if (r) run([r.dataset.restore], true, r); });
    }
  }
  app.addEventListener('click', (e) => { if (e.target.closest('[data-open-wipe]')) openWipe(); });

  /* =========================================================
     BASE DE DATOS: clave aparte que solo sabe el dueño.
     Se guarda cifrada en Supabase (db/supabase-clave-bd.sql); el panel solo la envía
     para comprobarla. 5 intentos fallidos = 15 minutos de espera.
     ========================================================= */
  async function openDbGate() {
    document.querySelector('.sheet')?.remove();
    const el = document.createElement('div'); el.className = 'sheet';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.remove(); document.body.style.overflow = ''; };
    el.innerHTML = `
    <div class="sheet__panel" role="dialog" aria-modal="true" aria-label="Base de datos">
      <div class="sheet__head"><h2>Base de datos</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <div class="sheet__body wipe" data-db-body><p class="muted"><span class="spin"></span> Un momento…</p></div>
    </div>`;
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) close(); });
    const body = $('[data-db-body]', el);
    let existe = false;
    try { existe = !!(await api('rpc/admin_clave_bd_estado', { method: 'POST', body: {} }))?.existe; }
    catch (ex) { body.innerHTML = `<div class="empty">${esc(ex.message)}<br><span class="small">¿Ya se ejecutó <b>db/supabase-clave-bd.sql</b> en Supabase?</span></div>`; return; }

    const lockHead = (t, s) => `<span class="wipe__lock">${IC.lock}</span><h3>${t}</h3><p class="muted small">${s}</p>`;
    const showOpen = () => {
      body.innerHTML = `<div class="wipe__gate">${lockHead('Clave correcta', 'Abre la base de datos en Supabase. Allá te pedirá también tu cuenta de Supabase.')}
        <a class="btn btn--accent btn--block" href="${DB_URL}" target="_blank" rel="noopener" data-db-open>${IC.base}&nbsp;Abrir la base de datos</a></div>`;
      $('[data-db-open]', body).addEventListener('click', () => setTimeout(close, 300));
    };
    const showCreate = (change = false) => {
      body.innerHTML = `
        <form class="wipe__gate" data-db-form autocomplete="off">
          ${lockHead(change ? 'Cambiar la clave' : 'Crea la clave de la base de datos', 'Es distinta a la del panel y solo tú la sabrás. Se guarda cifrada: nadie puede verla, ni en Supabase. Mínimo 8 caracteres.')}
          ${change ? '<input class="input" type="password" name="actual" autocomplete="off" placeholder="Clave actual" required>' : ''}
          <input class="input" type="password" name="nueva" autocomplete="new-password" placeholder="Clave nueva" minlength="8" required>
          <input class="input" type="password" name="repite" autocomplete="new-password" placeholder="Repite la clave" required>
          <p class="wipe__err" data-err></p>
          <button class="btn btn--accent btn--block" type="submit">Guardar clave</button>
          ${change ? '<button type="button" class="linkbtn" data-db-back>Volver</button>' : ''}
        </form>`;
      const f = $('[data-db-form]', body), err = $('[data-err]', f);
      setTimeout(() => (f.actual || f.nueva).focus(), 60);
      $('[data-db-back]', f)?.addEventListener('click', showAsk);
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); err.textContent = '';
        if (f.nueva.value.length < 8) { err.textContent = 'La clave debe tener al menos 8 caracteres.'; return; }
        if (f.nueva.value !== f.repite.value) { err.textContent = 'Las dos claves no coinciden.'; return; }
        const b = f.querySelector('[type=submit]'); b.disabled = true;
        try {
          await api('rpc/admin_clave_bd_guardar', { method: 'POST', body: { nueva: f.nueva.value, actual: change ? f.actual.value : null } });
          f.reset(); toast('Clave de la base de datos guardada'); showOpen();
        } catch (ex) { err.textContent = ex.message; b.disabled = false; }
      });
    };
    const showAsk = () => {
      body.innerHTML = `
        <form class="wipe__gate" data-db-form autocomplete="off">
          ${lockHead('Clave de la base de datos', 'Escribe la clave que solo tú sabes.')}
          <input class="input" type="password" name="clave" autocomplete="off" placeholder="Clave de la base de datos" required>
          <p class="wipe__err" data-err></p>
          <button class="btn btn--accent btn--block" type="submit">Entrar</button>
          <button type="button" class="linkbtn" data-db-change>Cambiar la clave</button>
        </form>`;
      const f = $('[data-db-form]', body), err = $('[data-err]', f);
      setTimeout(() => f.clave.focus(), 60);
      $('[data-db-change]', f).addEventListener('click', () => showCreate(true));
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); err.textContent = '';
        const b = f.querySelector('[type=submit]'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Verificando…';
        try {
          const ok = await api('rpc/admin_clave_bd_verificar', { method: 'POST', body: { clave: f.clave.value } });
          f.clave.value = '';
          if (ok) showOpen(); else { err.textContent = 'Clave incorrecta.'; b.disabled = false; b.textContent = 'Entrar'; f.clave.focus(); }
        } catch (ex) { err.textContent = ex.message; b.disabled = false; b.textContent = 'Entrar'; }
      });
    };
    existe ? showAsk() : showCreate(false);
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-go-db]')) openDbGate(); });

  /* =========================================================
     COLORES DE LA TIENDA: los admins eligen la combinación (SF.TEMAS en config.js)
     y la tienda la aplica sola a todos los clientes (tabla tienda_ajustes).
     ========================================================= */
  async function openColors() {
    const temas = SF.TEMAS || [];
    const el = document.createElement('div'); el.className = 'sheet';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.remove(); document.body.style.overflow = ''; };
    el.innerHTML = `
    <div class="sheet__panel sheet__panel--wide" role="dialog" aria-modal="true" aria-label="Ajustes de la tienda">
      <div class="sheet__head"><h2>Ajustes de la tienda</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <div class="sheet__body">
        <section class="ajuste" data-ajustes><p class="muted"><span class="spin"></span> Cargando…</p></section>
        <h3 class="ajuste__h">Colores de la tienda</h3>
        <p class="muted" style="margin:0">Elige la combinación que verán los clientes (de día). Todas salen de la paleta del manual de marca. Los cambios se ven en la tienda apenas la abran o recarguen.</p>
        <div class="temas" data-temas><p class="muted"><span class="spin"></span> Cargando…</p></div>
      </div>
    </div>`;
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) close(); });
    let actual = 'vintage', noche = false, pagos = { contraentrega: false, efectivo: false };
    try {
      const rows = Object.fromEntries(((await api('tienda_ajustes?select=clave,valor')) || []).map(r => [r.clave, r.valor || {}]));
      actual = rows.tema?.id || 'vintage'; noche = !!rows.tema?.noche; pagos = { ...pagos, ...(rows.pagos || {}) };
    }
    catch (ex) { $('[data-temas]', el).innerHTML = `<div class="empty">${esc(ex.message)}<br><span class="small">¿Ya se ejecutó <b>db/supabase-tema.sql</b> en Supabase?</span></div>`; return; }
    const card = (t) => `
      <article class="tema ${t.id === actual ? 'is-on' : ''}" data-tema="${t.id}">
        <div class="tema__prev" style="--t-bg:${t.bg};--t-card:${t.surface};--t-acc:${t.accent};--t-soft:${t.inkSoft};--t-bg2:${t.bg2}">
          <div class="tema__bar"><i></i><b>SF URBAN</b></div>
          <div class="tema__hero"><span class="tema__t1">Elegancia</span><span class="tema__t2">en movimiento</span><span class="tema__btn">Ver la colección</span></div>
          <div class="tema__cards"><span></span><span></span><span></span></div>
        </div>
        <div class="tema__info">
          <div class="tema__sw">${[t.bg, t.surface, t.accent, '#141212'].map(c => `<i style="background:${c}"></i>`).join('')}</div>
          <h3>${esc(t.nombre)}</h3>
          <p class="muted small">${esc(t.desc)}</p>
          <div class="tema__btns">
            ${t.id === actual ? '<span class="tema__on">En uso en la tienda</span>' : `<button class="btn btn--accent btn--sm" data-usar="${t.id}">Usar en la tienda</button>`}
            <a class="btn btn--sm btn--ghost" href="index.html?tema=${t.id}" target="_blank" rel="noopener">Vista previa</a>
          </div>
        </div>
      </article>`;
    const guardar = async (clave, valor) => {
      const body = { valor, por: session?.email || null, updated_at: new Date().toISOString() };
      const upd = await api(`tienda_ajustes?clave=eq.${clave}`, { method: 'PATCH', body, prefer: 'return=representation' });
      if (!upd || !upd.length) await api('tienda_ajustes', { method: 'POST', body: { clave, ...body }, prefer: 'return=representation' });
    };
    const sw = (key, on, title, desc, extra = '') => `
      <label class="ajuste__row"><span><b>${title}</b><small>${desc}</small>${extra}</span>
        <input type="checkbox" class="ajuste__sw" data-sw="${key}" ${on ? 'checked' : ''}></label>`;
    const drawAjustes = () => {
      $('[data-ajustes]', el).innerHTML = `
        <h3 class="ajuste__h">Modo noche</h3>
        ${sw('noche', noche, 'Modo noche en la tienda', 'Fondo ónix, letras marfil y acentos arena. La tarjeta SF Club sigue en vino.', '<a class="linkbtn" href="index.html?noche=1" target="_blank" rel="noopener">Vista previa</a>')}
        <h3 class="ajuste__h">Medios de pago</h3>
        <div class="ajuste__row ajuste__row--fixed"><span><b>Pago en línea · Wompi</b><small>Tarjeta débito o crédito, PSE, Nequi, Daviplata y Bancolombia. Siempre activo.</small></span><span class="tema__on">Activo</span></div>
        ${sw('contraentrega', pagos.contraentrega, 'Contra entrega', 'El cliente paga en efectivo cuando recibe el pedido.')}
        ${sw('efectivo', pagos.efectivo, 'Efectivo al entregarlo', `Pagan en efectivo cuando ustedes lo entregan en persona (solo en ${esc(SF.config.legal.direccion)}).`)}
        <p class="muted small" style="margin:0">Si está apagado, el cliente lo ve como "No disponible por ahora" y la base de datos no deja crear pedidos con ese medio.</p>`;
    };
    drawAjustes();
    el.addEventListener('change', async (e) => {
      const s = e.target.closest('[data-sw]'); if (!s) return;
      const k = s.dataset.sw, on = s.checked; s.disabled = true;
      try {
        if (k === 'noche') { await guardar('tema', { id: actual, noche: on }); noche = on; toast(on ? 'Modo noche activado en la tienda' : 'Modo noche desactivado'); }
        else { const nuevo = { ...pagos, [k]: on }; await guardar('pagos', nuevo); pagos = nuevo; toast(`${k === 'contraentrega' ? 'Contra entrega' : 'Efectivo al entregarlo'}: ${on ? 'habilitado' : 'deshabilitado'}`); }
      } catch (ex) { s.checked = !on; toast(/check|constraint/i.test(ex.message) ? 'Falta ejecutar db/supabase-ajustes-pagos.sql en Supabase.' : ex.message, true); }
      s.disabled = false;
    });
    const draw = () => { $('[data-temas]', el).innerHTML = temas.map(card).join(''); };
    draw();
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-usar]'); if (!b) return;
      const t = temas.find(x => x.id === b.dataset.usar); if (!t) return;
      if (!(await ask(`¿Cambiar los colores de la tienda a "${t.nombre}"?\n\nLos clientes lo verán al abrir o recargar la página.`, 'Cambiar colores'))) return;
      b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      try {
        await guardar('tema', { id: t.id, noche });
        actual = t.id; draw();
        toast(`Listo: la tienda ahora usa "${t.nombre}"`);
      } catch (ex) { toast(ex.message, true); b.disabled = false; b.textContent = 'Usar en la tienda'; }
    });
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-open-colors]')) return;
    $('[data-fab]')?.classList.remove('is-open');
    openColors();
  });
  app.addEventListener('click', (e) => { if (e.target.closest('[data-open-buys]')) openBuys(); });

  /* ---------- Compra nueva: el panel avisa al instante (mientras esté abierto) ---------- */
  let watchTimer = null;
  function startOrderWatch() {
    if (watchTimer) return;
    watchTimer = setInterval(checkNewOrders, 40000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNewOrders(); });
  }
  /* Avisos de compra: SOLO compras reales y una sola vez por pedido.
     - Real = pagada (pagado / enviado / entregado) o, si algún día se activan, contra entrega / efectivo.
       Un pedido que se queda "pendiente de pago" (abrió Wompi y no pagó) NO avisa.
     - Cada pedido avisado se recuerda en este dispositivo, así que no se repite al recargar,
       al volver a la pestaña ni después de "Restablecer". */
  const NOTIFIED_KEY = 'sf-admin-avisadas';
  const notified = (() => { try { return new Set(JSON.parse(localStorage.getItem(NOTIFIED_KEY) || '[]')); } catch { return new Set(); } })();
  function markNotified(list) {
    list.forEach(o => notified.add(o.id));
    try { localStorage.setItem(NOTIFIED_KEY, JSON.stringify([...notified].slice(-500))); } catch {}
  }
  const isRealSale = (o) => isPaid(o) || (['contraentrega', 'efectivo'].includes(o.payment_method) && !['cancelled', 'refunded'].includes(o.status));
  let checking = false;
  async function checkNewOrders() {
    if (!session || !st.loaded || checking) return;
    checking = true;
    try {
      // Últimos 3 días: cubre pedidos nuevos y pedidos que acaban de pagarse
      const since = new Date(Date.now() - 3 * 864e5).toISOString();
      let recent = [];
      try { recent = await api(`orders?select=*&created_at=gte.${encodeURIComponent(since)}&order=created_at.asc`); } catch { return; }
      const cut = st.cuts?.pedidos ? new Date(st.cuts.pedidos).getTime() : 0;
      let changed = false;
      for (const o of recent) {
        if (new Date(o.created_at).getTime() <= cut) continue; // oculto por "Restablecer"
        const cur = st.orders.find(x => x.id === o.id);
        if (!cur) { st.orders.unshift(o); changed = true; }
        else if (cur.status !== o.status || JSON.stringify(cur.payment_info) !== JSON.stringify(o.payment_info)) { Object.assign(cur, o); changed = true; }
      }
      const toAnnounce = recent.filter(o => isRealSale(o) && !notified.has(o.id) && new Date(o.created_at).getTime() > cut);
      if (changed || toAnnounce.length) {
        st.orders.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
        try { st.products = await api('products?select=*&order=sort.asc,created_at.asc'); } catch {}
        updateBuyBadge(); render();
      }
      if (!toAnnounce.length) return;
      markNotified(toAnnounce);
      chime();
      if ('Notification' in window && Notification.permission === 'granted') {
        toAnnounce.forEach(o => { try { new Notification('Nueva compra en SF Urban', { body: `${o.customer?.name || 'Cliente'} · ${money(o.total)} · ${PAY_STATE[o.status]?.[1] || ''} · ${payLabel(o.payment_method)}`, icon: LOGO, tag: o.id }); } catch {} });
      }
      newOrderPopup(toAnnounce[toAnnounce.length - 1], toAnnounce.length);
    } finally { checking = false; }
  }
  function newOrderPopup(o, count) {
    $('.newbuy')?.remove();
    const m = document.createElement('div'); m.className = 'ask newbuy';
    m.innerHTML = `<div class="ask__box ask__box--wide" role="alertdialog" aria-modal="true">
      <p class="newbuy__title">${count > 1 ? `${count} compras nuevas` : '¡Nueva compra!'}</p>
      <pre class="newbuy__msg">${esc(adminOrderMessage(o).replace(/\*/g, ''))}</pre>
      <p class="muted small" style="margin:0 0 12px">Envía el aviso a cada administrador (se abre WhatsApp con el mensaje listo):</p>
      <div class="ask__btns">${adminWaButtons(o)}<button class="btn btn--ghost" data-see-buys>Ver en Compras</button><button class="btn btn--ghost" data-no>Cerrar</button></div>
    </div>`;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => {
      if (e.target.closest('[data-see-buys]')) { m.remove(); openBuys(); }
      else if (e.target.closest('[data-no]') || e.target === m) m.remove();
    });
  }
  // Sonido corto de "venta" (sin archivos)
  function chime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ctx = new AC(), t0 = ctx.currentTime + 0.02;
      [880, 1318.5, 1760].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + i * 0.11); g.gain.exponentialRampToValueAtTime(0.25, t0 + i * 0.11 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.11 + 0.5);
        o.connect(g).connect(ctx.destination); o.start(t0 + i * 0.11); o.stop(t0 + i * 0.11 + 0.55);
      });
      setTimeout(() => ctx.close(), 1500);
    } catch {}
  }

  /* ---------- Ayudas para clientes ---------- */
  // Última vez en línea: el inicio de sesión o la actividad más reciente (lo que sea más nuevo)
  function lastSeen(c) {
    const t = [c.last_login_at, ...st.events.filter(e => e.user_id === c.id).slice(0, 1).map(e => e.created_at), ...st.accounts.filter(a => a.user_id === c.id).slice(0, 1).map(a => a.created_at)]
      .filter(Boolean).map(x => new Date(x).getTime());
    return t.length ? new Date(Math.max(...t)) : null;
  }
  function ago(d) {
    const s = (Date.now() - new Date(d).getTime()) / 1000;
    if (s < 90) return 'hace un momento';
    if (s < 3600) return `hace ${Math.round(s / 60)} min`;
    if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
    if (s < 2 * 86400) return 'ayer';
    if (s < 30 * 86400) return `hace ${Math.round(s / 86400)} días`;
    return 'el ' + new Date(d).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const fmtPhone = (p) => {
    const d = String(p || '').replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('57')) return `+57 ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
    if (d.startsWith('49') && d.length >= 12) return `+49 ${d.slice(2, 6)} ${d.slice(6)}`; // Alemania
    return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : p;
  };

  /* ---------- Movimientos de los clientes (ventana aparte, solo si se abre) ---------- */
  function allMovements() {
    const byId = new Map(st.customers.map(c => [c.id, c]));
    const acc = st.accounts.map(a => {
      const c = byId.get(a.user_id);
      const [, label] = ACCOUNT_ACTION[a.action] || ['', a.action];
      return { at: a.created_at, kind: 'cuenta', type: a.action, label, detail: '', c,
        name: c ? displayName(c) : (a.name || (a.email ? a.email.split('@')[0] : 'Cliente eliminado')), email: c?.email || a.email || '', phone: c?.phone || '' };
    });
    const evs = st.events.filter(e => e.user_id).map(e => {
      const c = byId.get(e.user_id);
      return { at: e.created_at, kind: 'tienda', type: e.type, label: EVENT_LABEL[e.type] || e.type, detail: eventText(e).replace(/^[^<]*/, ''), c,
        name: c ? displayName(c) : 'Cliente', email: c?.email || '', phone: c?.phone || '' };
    });
    return [...acc, ...evs];
  }

  function openLog() {
    const el = document.createElement('div'); el.className = 'sheet';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.remove(); document.body.style.overflow = ''; };
    const f = { q: '', from: '', to: '', kind: 'todos', type: 'todos', order: 'new', limit: 150 };
    const all = allMovements();
    const types = [...new Map(all.map(m => [m.type, m.label])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
    el.innerHTML = `
    <div class="sheet__panel sheet__panel--wide" role="dialog" aria-modal="true" aria-label="Movimientos de los clientes">
      <div class="sheet__head"><h2>Movimientos de los clientes</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <div class="sheet__body">
        <div class="logf">
          <input class="input" type="search" placeholder="Nombre, apodo, correo o celular…" data-lf="q">
          <label class="field"><span>Desde</span><input class="input" type="date" data-lf="from"></label>
          <label class="field"><span>Hasta</span><input class="input" type="date" data-lf="to"></label>
          <label class="field"><span>Tipo</span><select class="select" data-lf="kind"><option value="todos">Todo</option><option value="cuenta">Cuenta (registro, ingresos, contraseña)</option><option value="tienda">Actividad en la tienda</option></select></label>
          <label class="field"><span>Movimiento</span><select class="select" data-lf="type"><option value="todos">Todos</option>${types.map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join('')}</select></label>
          <label class="field"><span>Orden</span><select class="select" data-lf="order"><option value="new">Más recientes primero</option><option value="old">Más antiguos primero</option><option value="name">Por cliente (A–Z)</option></select></label>
        </div>
        <div data-log></div>
      </div>
    </div>`;
    const draw = () => {
      const q = f.q.toLowerCase(), qDigits = f.q.replace(/\D/g, '');
      const from = f.from ? new Date(f.from + 'T00:00:00').getTime() : -Infinity, to = f.to ? new Date(f.to + 'T23:59:59').getTime() : Infinity;
      let rows = all.filter(m => {
        const t = new Date(m.at).getTime();
        if (t < from || t > to) return false;
        if (f.kind !== 'todos' && m.kind !== f.kind) return false;
        if (f.type !== 'todos' && m.type !== f.type) return false;
        if (!q) return true;
        const hay = [m.name, m.c?.nickname, m.email].join(' ').toLowerCase().includes(q);
        return hay || (qDigits.length >= 3 && String(m.phone).replace(/\D/g, '').includes(qDigits));
      });
      rows.sort((a, b) => f.order === 'old' ? new Date(a.at) - new Date(b.at) : f.order === 'name' ? a.name.localeCompare(b.name) || new Date(b.at) - new Date(a.at) : new Date(b.at) - new Date(a.at));
      const shown = rows.slice(0, f.limit);
      $('[data-log]', el).innerHTML = `
        <p class="muted small">${rows.length} movimiento${rows.length === 1 ? '' : 's'}${rows.length > shown.length ? ` · mostrando ${shown.length}` : ''}. La actividad en la tienda solo aparece si el cliente aceptó la analítica (últimos 90 días).</p>
        ${shown.length ? `<div class="tbl-wrap"><table class="logt"><thead><tr><th>Fecha y hora</th><th>Cliente</th><th>Movimiento</th><th>Detalle</th></tr></thead><tbody>
          ${shown.map(m => `<tr>
            <td>${date(m.at)}</td>
            <td>${m.c ? `<button class="linkbtn" style="padding:0" data-log-customer="${esc(m.c.id)}">${esc(m.name)}</button>` : esc(m.name)}<br><span class="muted small">${esc([m.phone ? fmtPhone(m.phone) : '', m.email].filter(Boolean).join(' · '))}</span></td>
            <td><span class="chip ${m.kind === 'cuenta' ? 'chip--active' : 'chip--draft'}">${m.kind === 'cuenta' ? 'Cuenta' : 'Tienda'}</span> ${esc(m.label)}</td>
            <td class="muted small">${m.detail || ''}</td></tr>`).join('')}
        </tbody></table></div>
        ${rows.length > shown.length ? '<button class="btn btn--sm btn--ghost" data-log-more style="margin-top:12px">Ver más</button>' : ''}` : '<div class="empty">No hay movimientos con esos filtros.</div>'}`;
    };
    el.addEventListener('input', (e) => { const k = e.target.dataset.lf; if (k) { f[k] = e.target.value; f.limit = 150; draw(); } });
    el.addEventListener('change', (e) => { const k = e.target.dataset.lf; if (k) { f[k] = e.target.value; f.limit = 150; draw(); } });
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-close]')) close();
      if (e.target.closest('[data-log-more]')) { f.limit += 150; draw(); }
      const lc = e.target.closest('[data-log-customer]'); if (lc) openCustomer(lc.dataset.logCustomer);
    });
    draw();
    setTimeout(() => $('[data-lf="q"]', el)?.focus(), 50);
  }
  app.addEventListener('click', (e) => { if (e.target.closest('[data-open-log]')) openLog(); });

  /* ---------- Mensajes por WhatsApp desde la ficha del cliente ----------
     El panel redacta el mensaje con los datos reales del cliente; ustedes lo pueden
     editar y al tocar "Abrir WhatsApp" queda listo para enviar desde su WhatsApp. */
  const SITE = () => location.origin + location.pathname.replace(/[^/]*$/, '');
  // Ley 2300 de 2023: publicidad solo L–V 7 a. m.–7 p. m. y sábados 8 a. m.–3 p. m. (nunca domingos ni festivos)
  function promoHourOk(d = new Date()) {
    const day = d.getDay(), h = d.getHours() + d.getMinutes() / 60;
    if (day === 0) return false;
    if (day === 6) return h >= 8 && h < 15;
    return h >= 7 && h < 19;
  }
  const STATUS_LINE = {
    pending_payment: 'Lo tenemos reservado y te escribimos para coordinar el pago 🙌',
    paid: 'Ya recibimos tu pago ✅ y lo estamos preparando con mucho cariño.',
    shipped: '¡Ya va en camino! 🚚 Pronto lo tienes contigo.',
    delivered: 'Esperamos que lo estés disfrutando 😎 ¿Nos cuentas qué tal te quedó?',
    cancelled: 'Quedó cancelado. Si fue un error o quieres hacerlo de nuevo, aquí estamos.',
    refunded: 'Ya hicimos el reembolso. Cualquier duda, nos escribes.',
  };
  function draftMessage(c, type, opt = {}) {
    const n = nickOf(c) || displayName(c).split(' ')[0];
    const s = customerStats(c);
    if (type === 'fidelidad') {
      const falta = 9 - s.inCard;
      return `¡Hola ${n}! 👋 Te escribimos de SF Urban. Tu tarjeta SF Club va en *${s.inCard}/10* sellos 🔥 ${s.inCard === 9
        ? '¡Tu próxima prenda tiene *60 % de descuento*! Se aplica sola en tu carrito con tu sesión iniciada.'
        : `Te ${falta === 1 ? 'falta 1 prenda' : `faltan ${falta} prendas`} para que la siguiente te salga con *60 % de descuento*.`} Mira lo nuevo aquí 👉 ${SITE()} ¡Gracias por ser parte del club!`;
    }
    if (type === 'compras') {
      const o = s.orders[0];
      if (!o) return `¡Hola ${n}! 👋 Te escribimos de SF Urban. Gracias por crear tu cuenta 🙌 Cuando quieras estrenar algo, mira el catálogo aquí 👉 ${SITE()} Cualquier duda, nos escribes por aquí.`;
      return `¡Hola ${n}! 👋 Te escribimos de SF Urban sobre tu pedido *${o.number}* (${(o.items || []).map(i => `${i.qty} × ${i.name}, talla ${i.size}`).join('; ')}). ${STATUS_LINE[o.status] || ''} Cualquier duda, responde este mensaje. ¡Gracias por tu compra! 🖤`;
    }
    if (type === 'descuento') {
      const val = opt.kind === 'valor' ? money(+opt.amount || 0) : `${+opt.amount || 0} %`;
      return `¡Hola ${n}! 🎁 Tenemos un regalo para ti: *${val} de descuento* ${opt.what || 'en tu próxima compra'}${opt.code ? ` con el código *${opt.code.toUpperCase()}*` : ''}${opt.until ? `, válido hasta el ${new Date(opt.until + 'T12:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}` : ''}. Úsalo aquí 👉 ${SITE()} ¡Corre que vuela! 🔥\n\nSi no quieres recibir más promociones por WhatsApp, respóndenos "NO" y listo.`;
    }
    return `¡Hola ${n}! 👋 Te escribimos de SF Urban. `;
  }

  function composeMessage(c, type) {
    const promo = type === 'fidelidad' || type === 'descuento';
    const titles = { fidelidad: 'Mensaje de fidelidad', compras: 'Mensaje sobre sus compras', descuento: 'Enviar un descuento', libre: 'Mensaje libre' };
    const opt = { kind: 'porcentaje', amount: 10, what: 'en tu próxima compra', code: '', until: '' };
    const m = document.createElement('div'); m.className = 'ask';
    const blocked = promo && !c.whatsapp_optin;
    m.innerHTML = `<div class="ask__box ask__box--wide" role="dialog" aria-modal="true">
      <p><b>${titles[type]}</b> para ${esc(displayName(c))} · ${esc(fmtPhone(c.phone))}</p>
      ${blocked ? `<p class="warnbox">Este cliente <b>no autorizó</b> promociones por WhatsApp. Por ley (Ley 1581 y Ley 2300) no se le pueden enviar descuentos ni publicidad por este medio.</p>` : ''}
      ${type === 'descuento' && !blocked ? `<div class="disc">
        <label class="field"><span>Tipo</span><select class="select" data-o="kind"><option value="porcentaje">Porcentaje (%)</option><option value="valor">Valor en pesos</option></select></label>
        <label class="field"><span>Cuánto</span><input class="input" type="number" min="1" data-o="amount" value="10"></label>
        <label class="field"><span>En qué</span><input class="input" data-o="what" value="en tu próxima compra" maxlength="60"></label>
        <label class="field"><span>Código (opcional)</span><input class="input" data-o="code" maxlength="20" placeholder="Ej. BLACKFRIDAY"></label>
        <label class="field"><span>Válido hasta (opcional)</span><input class="input" type="date" data-o="until"></label>
      </div>
      <p class="muted small" style="margin:0 0 10px">La tienda todavía no aplica códigos sola: el descuento lo aplican ustedes al coordinar el pago del pedido.</p>` : ''}
      ${blocked ? '' : `<label class="field"><span>Mensaje (lo puedes editar)</span><textarea class="textarea" data-msg-text rows="7">${esc(draftMessage(c, type, opt))}</textarea></label>
      ${promo && !promoHourOk() ? '<p class="warnbox">Por la Ley 2300, las promociones solo se envían de lunes a viernes de 7 a. m. a 7 p. m. y sábados de 8 a. m. a 3 p. m. (nunca domingos ni festivos). Mejor envíalo en ese horario.</p>' : ''}`}
      <div class="ask__btns"><button class="btn btn--ghost" data-no>Cerrar</button>${blocked ? '' : '<a class="btn btn--wa" href="#" target="_blank" rel="noopener" data-send>Abrir WhatsApp</a>'}</div>
    </div>`;
    document.body.appendChild(m);
    const ta = m.querySelector('[data-msg-text]');
    let edited = false;
    ta?.addEventListener('input', () => { edited = true; });
    m.addEventListener('input', (e) => {
      const k = e.target.dataset.o; if (!k) return;
      opt[k] = e.target.value;
      if (!edited) ta.value = draftMessage(c, type, opt); // mientras no lo hayan editado a mano, se actualiza solo
    });
    m.addEventListener('change', (e) => { const k = e.target.dataset.o; if (k) { opt[k] = e.target.value; if (!edited) ta.value = draftMessage(c, type, opt); } });
    m.addEventListener('click', (e) => {
      const send = e.target.closest('[data-send]');
      if (send) {
        const text = ta.value.trim();
        if (!text) { e.preventDefault(); toast('Escribe el mensaje', true); return; }
        send.href = `https://api.whatsapp.com/send?phone=${waNumber(c.phone)}&text=${encodeURIComponent(text)}`;
        setTimeout(() => m.remove(), 300);
        toast('WhatsApp abierto con el mensaje listo');
        return;
      }
      if (e.target.closest('[data-no]') || e.target === m) m.remove();
    });
    setTimeout(() => (ta || m.querySelector('[data-no]'))?.focus(), 50);
  }

  /* ---------- Clientes inactivos y eliminación de datos ---------- */
  const INACTIVE_DAYS = 90;
  const daysInactive = (c) => Math.floor((Date.now() - new Date(c.last_login_at || c.created_at).getTime()) / 864e5);

  // Número para wa.me: solo dígitos y con indicativo de Colombia si falta
  const waNumber = (p) => { let d = String(p || '').replace(/\D/g, ''); if (d.length === 10 && d.startsWith('3')) d = '57' + d; return d.length >= 10 ? d : ''; };
  const deletionMessage = (name) => `Hola${name ? ' ' + name.split(' ')[0] : ''} 👋 Te escribimos de SF Urban. Debido a la falta de actividad en tu cuenta, la eliminamos junto con tus datos personales: ya no tienes cuenta ni sesión abierta en sfurban y no conservamos tus datos personales (salvo lo que la ley nos exige guardar). Si quieres volver, crea una cuenta nueva cuando quieras en ${location.origin + location.pathname.replace(/[^/]*$/, '')} ¡Gracias por ser parte de SF Urban!`;

  async function deleteCustomer(c, closeSheet) {
    const name = displayName(c);
    if (!(await ask(`¿Eliminar todos los datos de ${name}?\n\nSe borra su cuenta, perfil, foto y actividad. No se puede deshacer.`, 'Eliminar datos', true))) return;
    try {
      // La foto se borra primero (el archivo vive aparte de la base de datos)
      if (c.avatar_url) {
        const m = c.avatar_url.match(/\/avatars\/(.+)$/);
        if (m) await fetch(`${cfg.url}/storage/v1/object/avatars/${m[1]}`, { method: 'DELETE', headers: { apikey: cfg.anonKey, Authorization: `Bearer ${await token()}` } }).catch(() => {});
      }
      const r = await api('rpc/admin_eliminar_cliente', { method: 'POST', body: { cliente: c.id } });
      st.customers = st.customers.filter(x => x.id !== c.id);
      // Igual que en la base de datos: sus movimientos y pedidos quedan sin datos personales
      st.accounts.forEach(a => { if (a.user_id === c.id) { a.name = null; a.email = null; } });
      st.accounts.unshift({ user_id: c.id, email: null, name: null, action: 'deleted_by_admin', created_at: new Date().toISOString() });
      st.orders.forEach(o => { if (o.user_id === c.id) { o.customer = { name: 'Cliente eliminado' }; o.address = null; o.notes = null; } });
      closeSheet(); render();
      notifyDeletion({ name: r?.name || c.name, phone: r?.phone || c.phone, email: r?.email || c.email });
    } catch (ex) { toast(ex.message, true); }
  }

  /* Aviso por WhatsApp. Hoy no se puede enviar 100 % automático porque la API oficial
     de WhatsApp de Meta está en pausa (requiere RUT). Por eso se abre WhatsApp con el
     mensaje YA ESCRITO al número del cliente: solo hay que tocar "Enviar". */
  function notifyDeletion({ name, phone, email }) {
    const n = waNumber(phone), msg = deletionMessage(name);
    const m = document.createElement('div'); m.className = 'ask';
    m.innerHTML = `<div class="ask__box" role="alertdialog" aria-modal="true">
      <p><b>Datos eliminados</b><br>${n ? `Avísale a ${esc(name || 'la persona')} por WhatsApp. El mensaje ya va escrito:` : `${esc(name || 'Esta persona')} no registró número de celular. Puedes avisarle por correo:`}</p>
      <p class="ask__msg">${esc(msg)}</p>
      <div class="ask__btns">
        <button class="btn btn--ghost" data-no>Cerrar</button>
        ${n ? `<a class="btn btn--wa" href="https://api.whatsapp.com/send?phone=${n}&text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" data-yes>Enviar por WhatsApp</a>`
            : email ? `<a class="btn btn--accent" href="mailto:${esc(email)}?subject=${encodeURIComponent('Tus datos en SF Urban')}&body=${encodeURIComponent(msg)}" data-yes>Enviar por correo</a>` : ''}
      </div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target.closest('[data-no],[data-yes]') || e.target === m) setTimeout(() => m.remove(), 50); });
  }

  async function openCustomer(id) {
    const c = st.customers.find(x => x.id === id); if (!c) return;
    const s = customerStats(c);
    const el = document.createElement('div'); el.className = 'sheet';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.remove(); document.body.style.overflow = ''; };
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-close]')) close();
      if (e.target.closest('[data-del-customer]')) deleteCustomer(c, close);
      const mb = e.target.closest('[data-msg]'); if (mb) composeMessage(c, mb.dataset.msg);
    });
    const cons = st.consents.filter(x => x.email && x.email === c.email);
    const inactiveDays = daysInactive(c), seen = lastSeen(c);
    const stamps = Array.from({ length: 10 }, (_, i) => `<span class="stamp ${i < s.inCard ? 'is-on' : ''} ${i === 9 ? 'is-reward' : ''}">${i === 9 ? '60%' : `<img src="${LOGO}" alt="">`}</span>`).join('');
    const addr = c.address ? [c.address.line1, c.address.line2, c.address.city, c.address.region].filter(Boolean).join(', ') : '';
    el.innerHTML = `
    <div class="sheet__panel" role="dialog" aria-modal="true" aria-label="Cliente">
      <div class="sheet__head"><h2>${esc(displayName(c))}${isAdminEmail(c.email) ? '<span class="tag-admin">Admin</span>' : ''}</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <div class="sheet__body">
        <section class="cust-hero">
          <span class="cust-hero__av">${c.avatar_url ? `<img src="${esc(c.avatar_url)}" alt="Foto de perfil">` : esc(displayName(c).charAt(0).toUpperCase())}</span>
          <div>
            <h3 class="cust-hero__name">${esc(displayName(c))}${nickOf(c) ? ` <span class="crow__nick">“${esc(nickOf(c))}”</span>` : ''}</h3>
            <p class="crow__info">${[c.phone ? esc(fmtPhone(c.phone)) : '', esc(c.email)].filter(Boolean).join(' · ')}</p>
            <p class="crow__info crow__info--muted">Cliente desde ${new Date(c.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}${c.provider && c.provider !== 'email' ? ` · entró con ${c.provider === 'google' ? 'Google' : c.provider === 'facebook' ? 'Facebook' : esc(c.provider)}` : ''}</p>
          </div>
        </section>
        <div class="kpis kpis--3">
          ${kpi('En línea', seen ? ago(seen) : '—', seen ? date(seen) : 'aún no ha ingresado')}
          ${kpi('Veces que ha ingresado', c.login_count || 0, c.last_login_at ? 'último: ' + date(c.last_login_at) : '')}
          ${kpi('Sin actividad', `${inactiveDays} día${inactiveDays === 1 ? '' : 's'}`, inactiveDays >= INACTIVE_DAYS ? 'inactivo' : 'activo', inactiveDays >= INACTIVE_DAYS ? 'kpi--warn' : '')}
        </div>
        ${isAdminEmail(c.email) ? '' : `<section class="group">
          <h3>Enviar mensaje por WhatsApp</h3>
          ${waNumber(c.phone) ? `<div class="msg-actions">
            <button class="btn btn--sm" data-msg="fidelidad">Fidelidad</button>
            <button class="btn btn--sm" data-msg="compras">Compras</button>
            <button class="btn btn--sm" data-msg="descuento">Descuento</button>
            <button class="btn btn--sm" data-msg="libre">Mensaje libre</button>
          </div>
          <p class="muted small" style="margin:0">${c.whatsapp_optin ? 'Autorizó avisos y promociones por WhatsApp.' : 'No autorizó promociones por WhatsApp: puedes escribirle sobre sus compras o responderle, pero no enviarle descuentos ni publicidad.'}</p>`
          : '<p class="muted small" style="margin:0">Este cliente no tiene celular registrado.</p>'}
        </section>`}
        <section class="group">
          <h3>Datos</h3>
          <dl class="dl">
            <dt>Avisos por WhatsApp</dt><dd>${c.whatsapp_optin ? '<span class="yes">Autorizados</span>' : '<span class="muted">No autorizados</span>'}</dd>
            <dt>Publicidad por correo</dt><dd>${c.marketing ? '<span class="yes">Autorizada</span>' : '<span class="muted">No autorizada</span>'}</dd>
            <dt>Dirección</dt><dd>${esc(addr || '—')}</dd>
            <dt>Cuenta creada</dt><dd>${date(c.created_at)}</dd>
          </dl>
        </section>
        <div class="kpis kpis--3">
          ${kpi('Compras pagadas', s.paid.length)}
          ${kpi('Prendas', s.stamps)}
          ${kpi('Total gastado', money(s.spent))}
        </div>
        <section class="group">
          <h3>Tarjeta SF Club</h3>
          <div class="mini-card"><div class="mini-card__head"><img src="${LOGO}" alt=""><span>${esc(displayName(c))}</span><b>${s.inCard}/10</b></div><div class="mini-card__stamps">${stamps}</div></div>
          <p class="muted small" style="margin:0">${s.inCard === 9 ? '¡Su próxima prenda tiene 60 % de descuento!' : `Le faltan ${9 - s.inCard} prenda${9 - s.inCard === 1 ? '' : 's'} para el 60 %.`} Lleva ${Math.floor(s.stamps / 10)} premio${Math.floor(s.stamps / 10) === 1 ? '' : 's'} ganado${Math.floor(s.stamps / 10) === 1 ? '' : 's'}.${s.pending ? ` Tiene ${s.pending} pedido${s.pending === 1 ? '' : 's'} por pagar (aún no suman sellos).` : ''}</p>
        </section>
        <section class="group">
          <h3>Pedidos (${s.orders.length})</h3>
          ${s.orders.length ? `<ul class="list">${s.orders.map(o => `<li><span><b>${esc(o.number)}</b> · ${units(o)} prenda${units(o) === 1 ? '' : 's'} <span class="muted small">${date(o.created_at)}</span>${o.discount ? ' <span class="chip chip--star">SF Club</span>' : ''}</span><span><span class="chip chip--o-${o.status}">${ORDER_STATUS[o.status]}</span> ${money(o.total)}</span></li>`).join('')}</ul>` : '<p class="muted small" style="margin:0">Aún no ha hecho pedidos.</p>'}
        </section>
        <section class="group">
          <h3>Movimientos de la cuenta</h3>
          ${accountList(st.accounts.filter(a => a.user_id === c.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 50), { withWho: false })}
        </section>
        <section class="group">
          <h3>Actividad en la tienda</h3>
          <div data-activity><p class="muted small"><span class="spin"></span> Cargando…</p></div>
          <p class="muted small" style="margin:0">Solo se registra si la persona aceptó la analítica en el aviso de cookies.</p>
        </section>
        <section class="group">
          <h3>Autorizaciones (${cons.length})</h3>
          ${cons.length ? `<ul class="list">${cons.slice(0, 20).map(x => `<li><span>${esc(PURPOSE[x.purpose] || x.purpose)} <span class="muted small">${esc(x.form || '')} · ${esc(x.doc_version)}</span></span><span class="${x.granted ? 'yes' : 'no'}">${x.granted ? 'Aceptó' : 'Retiró'} · <span class="muted small">${date(x.server_ts)}</span></span></li>`).join('')}</ul>` : '<p class="muted small" style="margin:0">Sin registros (puede que el servidor aún no tenga la clave permanente).</p>'}
        </section>
        ${isAdminEmail(c.email) ? '' : `<section class="group group--danger">
          <h3>Eliminar datos del cliente</h3>
          <p class="muted small" style="margin:0">Borra su cuenta, perfil, foto, apodo y actividad, y cierra su sesión en todos sus dispositivos. Sus pedidos quedan en el historial pero sin nombre, correo, celular ni dirección; solo se conservan sus autorizaciones, porque la ley exige guardar esa prueba. Después podrás avisarle por WhatsApp.</p>
          <button class="btn btn--danger" data-del-customer>Eliminar datos de ${esc(displayName(c))}</button>
        </section>`}
      </div>
    </div>`;
    try {
      const evs = await api(`events?select=type,path,data,created_at&user_id=eq.${encodeURIComponent(id)}&order=created_at.desc&limit=150`);
      const box = $('[data-activity]', el); if (!box) return;
      box.innerHTML = evs.length ? `<ul class="timeline">${evs.map(e => `<li><time>${date(e.created_at)}</time><span>${eventText(e)}</span></li>`).join('')}</ul>` : '<p class="muted small" style="margin:0">Sin actividad registrada.</p>';
    } catch (ex) { const box = $('[data-activity]', el); if (box) box.innerHTML = `<p class="muted small">${esc(ex.message)}</p>`; }
  }

  // Navegación y controles de las vistas nuevas
  app.addEventListener('click', (e) => {
    const t = e.target.closest('[data-goto],[data-period],[data-metric],[data-table],[data-customer],[data-ofilter]'); if (!t) return;
    if (t.dataset.goto) $(`[data-tab="${t.dataset.goto}"]`)?.click();
    else if (t.dataset.period) { st.period = t.dataset.period; render(); }
    else if (t.dataset.metric) { st.metric = t.dataset.metric; render(); }
    else if (t.matches('[data-table]')) { st.table = !st.table; render(); }
    else if (t.dataset.customer) openCustomer(t.dataset.customer);
    else if (t.dataset.ofilter) { st.orderFilter = t.dataset.ofilter; render(); }
  });
  app.addEventListener('click', (e) => { if (e.target.closest('[data-inactive]')) { st.onlyInactive = !st.onlyInactive; render(); } });

  /* ---------------- Inventario ---------------- */
  const stockTotal = (p) => Object.values(p.stock || {}).reduce((a, n) => a + (+n || 0), 0);
  function inventory() {
    const q = st.q.toLowerCase();
    const list = st.products.filter(p => !q || [p.name, p.category, p.drop_name, p.status].join(' ').toLowerCase().includes(q));
    return `
    <div class="bar">
      <input class="input" type="search" placeholder="Buscar prenda…" value="${esc(st.q)}" data-q>
      <button class="btn btn--accent" data-new>+ Nueva prenda</button>
    </div>
    <p class="muted small" style="margin:0 0 12px">${st.products.filter(p => p.status === 'active').length} publicadas · ${st.products.length} en total. Los cambios se ven en la tienda al recargarla.</p>
    <div class="plist">
      ${list.map(p => {
        const n = stockTotal(p);
        const sizes = (p.sizes || []).map(s => { const k = +(p.stock?.[s] || 0); return `<span class="${k === 0 ? 'out' : k <= 3 ? 'low' : ''}">${esc(s)}: ${k}</span>`; }).join(' ');
        return `<article class="prow">
          <div class="prow__img" style="${p.images?.[0] ? `background-image:url('${esc(p.images[0])}')` : ''}">${p.images?.[0] ? '' : 'Sin foto'}</div>
          <div>
            <div class="prow__name">${esc(p.name)}</div>
            <div class="prow__meta">
              <span class="chip chip--${p.status}">${STATUS[p.status]}</span>
              ${p.featured ? '<span class="chip chip--star">Destacada</span>' : ''}
              <span>${money(p.price)}</span>
              ${p.status === 'active' ? `<span>${n} uds · ${sizes || 'sin tallas'}</span>` : ''}
            </div>
          </div>
          <button class="btn btn--sm" data-edit="${esc(p.id)}">Editar todo</button>
          <form class="quick" data-quick="${esc(p.id)}">
            <label class="quick__f"><span>Precio</span><input class="input" name="price" type="number" min="0" step="100" inputmode="numeric" value="${p.price ?? ''}"></label>
            ${(p.sizes || []).map(s => `<label class="quick__f quick__f--s"><span>${esc(s)}</span><input class="input" name="s_${esc(s)}" type="number" min="0" inputmode="numeric" value="${+(p.stock?.[s] || 0)}"></label>`).join('')}
            <label class="quick__f"><span>Estado</span><select class="select" name="status">${Object.entries(STATUS).map(([k, l]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${l.replace(/ \(.*\)/, '')}</option>`).join('')}</select></label>
            <button class="btn btn--sm btn--accent quick__save" type="submit" hidden>Guardar</button>
            <button class="btn btn--sm btn--danger quick__del" type="button" data-qdel="${esc(p.id)}">Eliminar</button>
          </form>
        </article>`;
      }).join('') || '<div class="empty">No hay prendas que coincidan.</div>'}
    </div>`;
  }

  // Eliminar desde la lista del inventario
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-qdel]'); if (!b) return;
    e.preventDefault();
    const p = st.products.find(x => x.id === b.dataset.qdel); if (p) deleteProduct(p);
  });

  // Edición rápida: precio, unidades por talla y estado, sin abrir el editor
  app.addEventListener('input', (e) => { const f = e.target.closest('[data-quick]'); if (f) $('.quick__save', f).hidden = false; });
  app.addEventListener('change', (e) => { const f = e.target.closest('[data-quick]'); if (f) $('.quick__save', f).hidden = false; });
  app.addEventListener('submit', async (e) => {
    const f = e.target.closest('[data-quick]'); if (!f) return;
    e.preventDefault();
    const p = st.products.find(x => x.id === f.dataset.quick); if (!p) return;
    const price = f.price.value === '' ? null : Math.max(0, Math.round(+f.price.value));
    const stock = { ...(p.stock || {}) };
    (p.sizes || []).forEach(s => { stock[s] = Math.max(0, Math.round(+f[`s_${s}`].value || 0)); });
    const status = f.status.value;
    if (status === 'active' && (!price || !p.images?.length)) return toast('Para publicarla necesita precio y al menos una foto (usa "Editar todo").', true);
    const b = $('.quick__save', f); b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    try {
      const [saved] = await api(`products?id=eq.${encodeURIComponent(p.id)}`, { method: 'PATCH', body: { price, stock, status }, prefer: 'return=representation' });
      Object.assign(p, saved); toast('Guardado. Ya se ve en la tienda'); render();
    } catch (ex) { toast(ex.message, true); b.disabled = false; b.textContent = 'Guardar'; }
  });

  app.addEventListener('input', (e) => {
    if (e.target.matches('[data-q]')) { st.q = e.target.value; const pos = e.target.selectionStart; render(); const i = $('[data-q]'); i.focus(); i.setSelectionRange(pos, pos); }
  });
  app.addEventListener('click', (e) => {
    const t = e.target.closest('[data-new],[data-edit]'); if (!t) return;
    openEditor(t.matches('[data-new]') ? null : st.products.find(p => p.id === t.dataset.edit));
  });

  /* ---------------- Editor de prenda ---------------- */
  function openEditor(orig) {
    const isNew = !orig;
    // Copia de trabajo (no toca la lista hasta guardar)
    const d = JSON.parse(JSON.stringify(orig || {
      name: '', slug: '', status: 'draft', featured: false, category: st.categories[0]?.id || null, drop_name: '', gender: 'unisex',
      price: null, compare_at: null, description: '', badges: [], colors: [{ name: '', hex: '#0D0D0F' }],
      sizes: ['S', 'M', 'L', 'XL'], stock: { S: 0, M: 0, L: 0, XL: 0 }, images: [], features: [],
    }));
    if (!d.colors?.length) d.colors = [{ name: '', hex: '#0D0D0F' }];
    if (!Array.isArray(d.videos)) d.videos = [];
    const uploadKey = d.id || 'nuevo-' + Date.now().toString(36);
    let slugTouched = !isNew, selFeat = -1, busy = false;

    const el = document.createElement('div');
    el.className = 'sheet';
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    const close = () => { el.remove(); document.body.style.overflow = ''; };

    const stockRows = () => d.sizes.map((s, i) => `
      <div class="row row--stock">
        <input class="input" value="${esc(s)}" data-size="${i}" aria-label="Talla" placeholder="Talla">
        <input class="input" type="number" min="0" inputmode="numeric" value="${+(d.stock[s] || 0)}" data-qty="${i}" aria-label="Unidades">
        <button type="button" class="x" data-rm-size="${i}" aria-label="Quitar talla">×</button>
      </div>`).join('');
    const colorRows = () => d.colors.map((c, i) => `
      <div class="row row--color">
        <input class="input" value="${esc(c.name)}" data-cname="${i}" placeholder="Ej. Burdeos / Negro">
        <input class="input" type="color" value="${esc(c.hex || '#0D0D0F')}" data-chex="${i}" aria-label="Color">
        <button type="button" class="x" data-rm-color="${i}" aria-label="Quitar color" ${d.colors.length < 2 ? 'disabled' : ''}>×</button>
      </div>`).join('');
    const imgs = () => `${d.images.map((u, i) => `
      <div class="img" style="background-image:url('${esc(u)}')">
        ${i === 0 ? '<span class="img__first">Principal</span>' : ''}
        <div class="img__tools">
          <button type="button" data-img-first="${i}" title="Usar como principal" aria-label="Usar como principal" ${i === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg></button>
          <button type="button" data-img-crop="${i}" title="Recortar o ajustar" aria-label="Recortar o ajustar"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg></button>
          <button type="button" data-img-rm="${i}" title="Quitar foto">×</button>
        </div>
      </div>`).join('')}
      <label class="upload"><input type="file" accept="image/*" multiple data-upload><span data-up-lbl>+ Subir fotos</span></label>`;
    const vids = () => `${d.videos.map((u, i) => `
      <div class="img img--video">
        <video src="${esc(u)}#t=0.5" muted playsinline preload="metadata"></video>
        <span class="img__play" aria-hidden="true"></span>
        <div class="img__tools"><button type="button" data-vid-rm="${i}" title="Quitar video">×</button></div>
      </div>`).join('')}
      <label class="upload"><input type="file" accept="video/mp4,video/webm,video/quicktime" multiple data-upload-video><span data-upv-lbl>+ Subir video</span></label>`;
    const feats = () => `${d.features.map((f, i) => `
      <div class="row row--feat ${i === selFeat ? 'is-sel' : ''}" data-feat-row="${i}">
        <div class="feat-fields">
          <input class="input" value="${esc(f.title)}" data-ftitle="${i}" placeholder="Título (ej. Capucha ajustable)">
          <input class="input" value="${esc(f.text)}" data-ftext="${i}" placeholder="Descripción corta">
          <button type="button" class="btn btn--sm btn--ghost" data-fsel="${i}">${i === selFeat ? 'Toca la foto para ubicarlo' : `Ubicar en la foto (${Math.round(f.x)}%, ${Math.round(f.y)}%)`}</button>
        </div>
        <button type="button" class="x" data-rm-feat="${i}" aria-label="Quitar punto">×</button>
      </div>`).join('')}`;
    const pick = () => d.images[0] ? `<div class="pick" data-pick style="background-image:url('${esc(d.images[0])}')">${d.features.map((f, i) => `<span class="pick__dot ${i === selFeat ? 'is-sel' : ''}" style="left:${f.x}%;top:${f.y}%">${i + 1}</span>`).join('')}</div>` : '<p class="muted small">Sube una foto para ubicar los puntos.</p>';

    el.innerHTML = `
    <div class="sheet__panel" role="dialog" aria-modal="true" aria-label="${isNew ? 'Nueva prenda' : 'Editar prenda'}">
      <div class="sheet__head"><h2>${isNew ? 'Nueva prenda' : esc(d.name)}</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <form class="sheet__body" data-form novalidate>
        <section class="group">
          <h3>Lo básico</h3>
          <label class="field"><span>Nombre</span><input class="input" name="name" value="${esc(d.name)}" required placeholder="Ej. Conjunto Track Burdeos"></label>
          <label class="field"><span>Enlace (se crea solo)</span><input class="input" name="slug" value="${esc(d.slug)}" placeholder="conjunto-track-burdeos"></label>
          <div class="grid2">
            <label class="field"><span>Estado en la tienda</span><select class="select" name="status">${Object.entries(STATUS).map(([k, l]) => `<option value="${k}" ${d.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
            <label class="field"><span>Categoría</span><select class="select" name="category">${st.categories.map(c => `<option value="${esc(c.id)}" ${d.category === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label>
            <label class="field"><span>Precio (COP)</span><input class="input" name="price" type="number" min="0" step="100" inputmode="numeric" value="${d.price ?? ''}" placeholder="189900"></label>
            <label class="field"><span>Precio anterior (opcional, sale tachado)</span><input class="input" name="compare_at" type="number" min="0" step="100" inputmode="numeric" value="${d.compare_at ?? ''}"></label>
            <label class="field"><span>Drop / colección</span><input class="input" name="drop_name" value="${esc(d.drop_name)}" placeholder="Drop 01"></label>
            <label class="field"><span>Para</span><select class="select" name="gender">${[['unisex', 'Unisex'], ['mujer', 'Mujer'], ['hombre', 'Hombre']].map(([k, l]) => `<option value="${k}" ${d.gender === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          </div>
          <label class="field"><span>Descripción</span><textarea class="textarea" name="description" placeholder="Tela, corte, cómo queda…">${esc(d.description)}</textarea></label>
          <label class="field"><span>Etiquetas (separadas por coma)</span><input class="input" name="badges" value="${esc((d.badges || []).join(', '))}" placeholder="Nuevo, Edición limitada"></label>
          <label class="check"><input type="checkbox" name="featured" ${d.featured ? 'checked' : ''}> Prenda destacada (sale primera en el catálogo del inicio)</label>
        </section>

        <section class="group">
          <h3>Fotos</h3>
          <p class="muted small" style="margin:0">La primera es la principal. Al subir cada foto puedes recortarla o ajustarla al recuadro de la tienda; con el botón de recorte la vuelves a acomodar cuando quieras.</p>
          <div class="imgs" data-imgs>${imgs()}</div>
        </section>

        <section class="group">
          <h3>Videos <span class="muted small">(opcional)</span></h3>
          <p class="muted small" style="margin:0">MP4, WebM o MOV de hasta ${VIDEO_MAX_MB} MB. Se ven en la página de la prenda, después de las fotos. Ideal: cortos (10 a 30 s) y verticales.</p>
          <div class="imgs" data-vids>${vids()}</div>
        </section>

        <section class="group">
          <h3>Tallas e inventario</h3>
          <div class="rows" data-stock>${stockRows()}</div>
          <button type="button" class="btn btn--sm btn--ghost" data-add-size>+ Agregar talla</button>
        </section>

        <section class="group">
          <h3>Color</h3>
          <div class="rows" data-colors>${colorRows()}</div>
          <button type="button" class="btn btn--sm btn--ghost" data-add-color>+ Agregar color</button>
        </section>

        <section class="group">
          <h3>Qué hay dentro <span class="muted small">(opcional)</span></h3>
          <p class="muted small" style="margin:0">Detalles que se ven en la página de la prenda (sección "Detalles"). Ideal: 6.</p>
          <div data-pick-wrap>${pick()}</div>
          <div class="rows" data-feats>${feats()}</div>
          <button type="button" class="btn btn--sm btn--ghost" data-add-feat>+ Agregar punto</button>
        </section>
      </form>
      <div class="sheet__foot">
        ${isNew ? '<span></span>' : '<button class="btn btn--danger" data-del>Eliminar</button>'}
        <button class="btn btn--accent" data-save>${isNew ? 'Crear prenda' : 'Guardar cambios'}</button>
      </div>
    </div>`;

    const form = $('[data-form]', el);
    const redraw = (sel, html) => { $(sel, el).innerHTML = html; };

    // Pasar lo escrito en el formulario a la copia de trabajo
    function collect() {
      const f = form;
      d.name = f.name.value.trim();
      d.slug = slugify(f.slug.value || d.name);
      d.status = f.status.value; d.category = f.category.value || null;
      d.price = f.price.value === '' ? null : Math.round(+f.price.value);
      d.compare_at = f.compare_at.value === '' ? null : Math.round(+f.compare_at.value);
      d.drop_name = f.drop_name.value.trim(); d.gender = f.gender.value;
      d.description = f.description.value.trim();
      d.badges = f.badges.value.split(',').map(s => s.trim()).filter(Boolean);
      d.featured = f.featured.checked;
      const sizes = [], stock = {};
      $$('[data-size]', el).forEach(inp => {
        const s = inp.value.trim().toUpperCase(); if (!s || sizes.includes(s)) return;
        sizes.push(s); stock[s] = Math.max(0, Math.round(+$(`[data-qty="${inp.dataset.size}"]`, el).value || 0));
      });
      d.sizes = sizes; d.stock = stock;
      d.colors = $$('[data-cname]', el).map(inp => ({ name: inp.value.trim(), hex: $(`[data-chex="${inp.dataset.cname}"]`, el).value })).filter((c, i, a) => c.name || a.length === 1);
      d.features = d.features.map((x, i) => ({ ...x, title: $(`[data-ftitle="${i}"]`, el)?.value.trim() ?? x.title, text: $(`[data-ftext="${i}"]`, el)?.value.trim() ?? x.text }));
    }

    // Foto del formulario al abrir: si al cerrar no cambió nada, se cierra sin preguntar
    collect(); const inicial = JSON.stringify(d);
    const sinCambios = () => { collect(); return JSON.stringify(d) === inicial; };

    form.name.addEventListener('input', () => { if (!slugTouched) form.slug.value = slugify(form.name.value); });
    form.slug.addEventListener('input', () => { slugTouched = true; });

    el.addEventListener('click', async (e) => {
      const t = e.target;
      if (t === el || t.closest('[data-close]')) { if (sinCambios() || await ask('¿Cerrar sin guardar los cambios?', 'Cerrar sin guardar')) close(); return; }
      if (t.closest('[data-add-size]')) { collect(); d.sizes.push(''); redraw('[data-stock]', stockRows()); $$('[data-size]', el).pop().focus(); }
      if (t.closest('[data-rm-size]')) { collect(); const i = +t.closest('[data-rm-size]').dataset.rmSize; const s = d.sizes[i]; d.sizes.splice(i, 1); delete d.stock[s]; redraw('[data-stock]', stockRows()); }
      if (t.closest('[data-add-color]')) { collect(); d.colors.push({ name: '', hex: '#ffffff' }); redraw('[data-colors]', colorRows()); }
      if (t.closest('[data-rm-color]')) { collect(); d.colors.splice(+t.closest('[data-rm-color]').dataset.rmColor, 1); redraw('[data-colors]', colorRows()); }
      if (t.closest('[data-img-rm]')) { if (!(await ask('¿Quitar esta foto de la prenda?', 'Quitar foto', true))) return; d.images.splice(+t.closest('[data-img-rm]').dataset.imgRm, 1); redraw('[data-imgs]', imgs()); redraw('[data-pick-wrap]', pick()); }
      if (t.closest('[data-vid-rm]')) { if (!(await ask('¿Quitar este video de la prenda?', 'Quitar video', true))) return; d.videos.splice(+t.closest('[data-vid-rm]').dataset.vidRm, 1); redraw('[data-vids]', vids()); }
      if (t.closest('[data-img-crop]')) {
        if (busy) return toast('Espera a que termine la subida', true);
        const i = +t.closest('[data-img-crop]').dataset.imgCrop;
        const res = await cropImage(d.images[i], { title: 'Recortar o ajustar', allowOriginal: false });
        if (!(res instanceof Blob)) return;
        busy = true; const lbl = $('[data-up-lbl]', el); lbl.innerHTML = '<span class="spin"></span> Guardando recorte…';
        try { d.images[i] = await uploadImage(res, uploadKey); toast('Foto ajustada. Guarda los cambios para verla en la tienda'); }
        catch (ex) { toast(ex.message, true); }
        busy = false; redraw('[data-imgs]', imgs()); redraw('[data-pick-wrap]', pick());
      }
      if (t.closest('[data-img-first]')) { const i = +t.closest('[data-img-first]').dataset.imgFirst; d.images.unshift(...d.images.splice(i, 1)); redraw('[data-imgs]', imgs()); redraw('[data-pick-wrap]', pick()); }
      if (t.closest('[data-add-feat]')) { collect(); d.features.push({ title: '', text: '', x: 50, y: 50 }); selFeat = d.features.length - 1; redraw('[data-feats]', feats()); redraw('[data-pick-wrap]', pick()); }
      if (t.closest('[data-rm-feat]')) { collect(); d.features.splice(+t.closest('[data-rm-feat]').dataset.rmFeat, 1); selFeat = -1; redraw('[data-feats]', feats()); redraw('[data-pick-wrap]', pick()); }
      if (t.closest('[data-fsel]')) { collect(); const i = +t.closest('[data-fsel]').dataset.fsel; selFeat = selFeat === i ? -1 : i; redraw('[data-feats]', feats()); redraw('[data-pick-wrap]', pick()); $('[data-pick]', el)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      const pk = t.closest('[data-pick]');
      if (pk && selFeat >= 0) {
        collect();
        const r = pk.getBoundingClientRect();
        d.features[selFeat].x = Math.round(((e.clientX - r.left) / r.width) * 100);
        d.features[selFeat].y = Math.round(((e.clientY - r.top) / r.height) * 100);
        redraw('[data-feats]', feats()); redraw('[data-pick-wrap]', pick());
      }
      if (t.closest('[data-save]')) save();
      if (t.closest('[data-del]')) del();
    });

    el.addEventListener('change', async (e) => {
      if (e.target.matches('[data-upload-video]')) {
        const files = [...e.target.files]; if (!files.length) return;
        if (busy) return toast('Espera a que termine la otra subida', true);
        collect();
        const lbl = $('[data-upv-lbl]', el); busy = true; let ok = 0;
        for (let i = 0; i < files.length; i++) {
          try {
            d.videos.push(await uploadVideo(files[i], uploadKey, (p) => { lbl.innerHTML = `<span class="spin"></span> Video ${i + 1} de ${files.length}: ${Math.round(p * 100)} %`; }));
            ok++;
          } catch (ex) { toast(ex.message, true); }
        }
        if (ok) toast(ok === 1 ? 'Video subido. Guarda los cambios para verlo en la tienda' : `${ok} videos subidos. Guarda los cambios`);
        busy = false; redraw('[data-vids]', vids());
        return;
      }
      if (!e.target.matches('[data-upload]')) return;
      const files = [...e.target.files]; if (!files.length) return;
      if (busy) return toast('Espera a que termine la otra subida', true);
      collect();
      const lbl = $('[data-up-lbl]', el); busy = true; let ok = 0;
      try {
        for (let i = 0; i < files.length; i++) {
          // Cada foto pasa por el recorte: llenar el recuadro, prenda completa o tal cual
          const url = URL.createObjectURL(files[i]);
          lbl.innerHTML = `<span class="spin"></span> Ajustando ${i + 1} de ${files.length}…`;
          const res = await cropImage(url, { title: files.length > 1 ? `Ajustar foto ${i + 1} de ${files.length}` : 'Ajustar foto' });
          URL.revokeObjectURL(url);
          if (res === null) continue;
          lbl.innerHTML = `<span class="spin"></span> Subiendo ${i + 1} de ${files.length}…`;
          d.images.push(await uploadImage(res === 'original' ? files[i] : res, uploadKey)); ok++;
        }
        if (ok) toast(ok === 1 ? 'Foto subida' : `${ok} fotos subidas`);
      } catch (ex) { toast(ex.message, true); }
      busy = false;
      redraw('[data-imgs]', imgs()); redraw('[data-pick-wrap]', pick());
    });

    async function save() {
      if (busy) return toast('Espera a que terminen de subir las fotos o videos', true);
      collect();
      if (!d.name) { form.name.focus(); return toast('Ponle un nombre a la prenda', true); }
      if (d.status === 'active') {
        if (!d.price) { form.price.focus(); return toast('Para publicarla necesita precio', true); }
        if (!d.images.length) return toast('Para publicarla necesita al menos una foto', true);
        if (!d.sizes.length) return toast('Para publicarla necesita al menos una talla', true);
      }
      if (d.compare_at && d.price && d.compare_at <= d.price) return toast('El precio anterior debe ser mayor que el precio actual', true);
      const row = {
        name: d.name, slug: d.slug, status: d.status, featured: d.featured, category: d.category, drop_name: d.drop_name, gender: d.gender,
        price: d.price, compare_at: d.compare_at, description: d.description, badges: d.badges, colors: d.colors.filter(c => c.name),
        sizes: d.sizes, stock: d.stock, images: d.images, videos: d.videos, features: d.features.filter(f => f.title),
      };
      const b = $('[data-save]', el); b.disabled = true; b.innerHTML = '<span class="spin"></span> Guardando…';
      try {
        let saved;
        if (isNew) {
          row.sort = Math.max(0, ...st.products.map(p => p.sort || 0)) + 1;
          [saved] = await api('products', { method: 'POST', body: row, prefer: 'return=representation' });
        } else {
          [saved] = await api(`products?id=eq.${encodeURIComponent(d.id)}`, { method: 'PATCH', body: row, prefer: 'return=representation' });
        }
        // Solo una prenda destacada a la vez
        if (row.featured) await api(`products?featured=eq.true&id=neq.${encodeURIComponent(saved.id)}`, { method: 'PATCH', body: { featured: false } });
        toast(isNew ? 'Prenda creada' : 'Cambios guardados. Ya se ven en la tienda');
        close(); await load();
      } catch (ex) { toast(ex.message, true); b.disabled = false; b.textContent = isNew ? 'Crear prenda' : 'Guardar cambios'; }
    }

    async function del() {
      if (await deleteProduct(d)) close();
    }
  }

  /* ---------------- Pedidos ---------------- */
  function orders() {
    if (!st.orders.length) return '<div class="empty">Aún no hay pedidos. Cuando alguien compre en la web, aparecerá aquí.</div>';
    const q = st.q.toLowerCase();
    const count = (k) => st.orders.filter(o => k === 'todos' || o.status === k).length;
    const list = st.orders.filter(o => (st.orderFilter === 'todos' || o.status === st.orderFilter) &&
      (!q || [o.number, o.customer?.name, o.customer?.email, o.customer?.phone].join(' ').toLowerCase().includes(q)));
    return `
    <div class="bar"><input class="input" type="search" placeholder="Buscar por número, nombre o correo…" value="${esc(st.q)}" data-q></div>
    <div class="chips">${[['todos', 'Todos'], ...Object.entries(ORDER_STATUS)].map(([k, l]) => `<button data-ofilter="${k}" class="chipbtn ${st.orderFilter === k ? 'is-on' : ''}">${l} <span>${count(k)}</span></button>`).join('')}</div>
    <p class="muted small">Al marcar un pedido como <b>Pagado</b>, sus prendas se descuentan solas del inventario y suman sellos a la tarjeta del cliente. Si luego lo cancelas o reembolsas, las unidades vuelven al inventario.</p>
    ${list.length ? '' : '<div class="empty">No hay pedidos con ese filtro.</div>'}
    <div class="olist">${list.map(o => {
      const c = o.customer || {}, a = o.address || {};
      return `<article class="order">
        <div class="order__head"><b>${esc(o.number)}</b><span class="muted small">${date(o.created_at)}</span></div>
        <div class="small">
          <strong>${esc(c.name || '')}</strong> · ${esc(c.email || '')} · ${esc(c.phone || '')}
          ${o.user_id && st.customers.some(x => x.id === o.user_id) ? `<button class="linkbtn" data-customer="${esc(o.user_id)}">Ver cliente</button>` : '<span class="muted">(sin cuenta)</span>'}<br>
          <span class="muted">${esc([a.line1, a.line2, a.city, a.region].filter(Boolean).join(', '))}</span>
          ${o.notes ? `<br><span class="muted">Nota: ${esc(o.notes)}</span>` : ''}
        </div>
        <ul class="small">${(o.items || []).map(i => `<li>${esc(i.qty)} × ${esc(i.name)} (talla ${esc(i.size)}) — ${money(i.unitPrice * i.qty)}</li>`).join('')}</ul>
        ${o.discount ? `<div class="loyal-note small"><b>Tarjeta SF Club: −${money(o.discount)}</b> (${esc(o.loyalty?.discountedUnits ?? 1)} prenda${(o.loyalty?.discountedUnits ?? 1) > 1 ? 's' : ''} al ${esc(o.loyalty?.pct ?? 60)} %).
          ${o.loyalty?.verificado ? `Verificado por la base de datos: el cliente tenía <b>${esc(o.loyalty.stampsBefore)}</b> prendas pagadas.` : `Verifica antes de cobrar: el cliente dice tener <b>${esc(o.loyalty?.stampsBefore ?? '?')}</b> prendas.`}</div>` : ''}
        <div class="order__head">
          <span>Total <strong>${money(o.total)}</strong> <span class="muted small">(envío ${money(o.shipping)})</span> · <span class="paymethod">${esc(payLabel(o.payment_method))}</span>${wompiText(o) ? ` <span class="muted small">· ${esc(wompiText(o))}</span>` : ''}</span>
          <select class="select" data-ostatus="${esc(o.id)}" aria-label="Estado del pedido">${Object.entries(ORDER_STATUS).map(([k, l]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </div>
        ${shipBlock(o)}
      </article>`;
    }).join('')}</div>`;
  }
  app.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-ostatus]') || e.target.closest('.sheet')) return;
    await changeOrderStatus(e.target.dataset.ostatus, e.target.value, render);
  });
  app.addEventListener('click', (e) => { if (!e.target.closest('.sheet')) shipClick(e, render); });

  /* ---------------- Consentimientos (prueba para la SIC) ---------------- */
  const PURPOSE = { terminos: 'Términos', privacidad: 'Privacidad', mayoria_edad: 'Mayor de 18', marketing: 'Publicidad por correo', whatsapp: 'Avisos por WhatsApp', cookies_analitica: 'Cookies analítica' };
  function consents() {
    const q = st.q.toLowerCase();
    const list = st.consents.filter(c => !q || [c.email, c.anon_id, c.form, c.purpose].join(' ').toLowerCase().includes(q));
    return `
    <div class="bar">
      <input class="input" type="search" placeholder="Buscar por correo…" value="${esc(st.q)}" data-q>
      <button class="btn btn--sm" data-csv>Descargar CSV</button>
    </div>
    <p class="muted small" style="margin:0 0 12px">Cada fila es una aceptación o un retiro, con la hora del servidor. Nunca se borran: sirven como prueba ante la SIC.</p>
    ${list.length ? `<div class="tbl-wrap"><table>
      <thead><tr><th>Fecha</th><th>Correo</th><th>Qué</th><th>Decisión</th><th>Versión</th><th>Dónde</th><th>IP</th></tr></thead>
      <tbody>${list.map(c => `<tr>
        <td>${date(c.server_ts)}</td><td>${esc(c.email || '— anónimo —')}</td><td>${esc(PURPOSE[c.purpose] || c.purpose)}</td>
        <td class="${c.granted ? 'yes' : 'no'}">${c.granted ? 'Aceptó' : 'No aceptó / retiró'}</td>
        <td>${esc(c.doc_version)}</td><td>${esc(c.form || '')}</td><td>${esc(c.ip || '')}</td>
      </tr>`).join('')}</tbody></table></div>` : '<div class="empty">Aún no hay registros.</div>'}`;
  }
  app.addEventListener('click', (e) => {
    if (!e.target.closest('[data-csv]')) return;
    const cols = ['server_ts', 'email', 'anon_id', 'user_id', 'purpose', 'granted', 'doc_version', 'doc_url', 'text_shown', 'method', 'form', 'page_url', 'ip', 'user_agent', 'id'];
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '﻿' + [cols.join(','), ...st.consents.map(r => cols.map(k => cell(r[k])).join(','))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `consentimientos-sfurban-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  start();
})();
