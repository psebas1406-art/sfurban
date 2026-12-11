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
    reservas: svg('<path d="M7 4h10v16l-5-3.6L7 20z"/>'),
    compras: svg('<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    tienda: svg('<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    base: svg('<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13"/><path d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>'),
    reload: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>'),
    borrar: svg('<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/><path d="M10 11v5M14 11v5"/>'),
    salir: svg('<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4"/><path d="M6 12h10"/>'),
    restablecer: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5v4.6h4.6"/><path d="M12 8v4.2l2.8 1.8"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'),
    campana: svg('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'),
    avisos: svg('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'),
    persona: svg('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M18.5 5.5v4M16.5 7.5h4"/>'),
    mas: svg('<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>'),
    tel: svg('<path d="M5 4h3.5l1.6 4.2-2.2 1.4a11 11 0 0 0 6.5 6.5l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>'),
    correo: svg('<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>'),
    chat: svg('<path d="M4.5 19.5l1.2-3.6A7.5 7.5 0 1 1 9 19z"/>'),
    mapa: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
    copiar: svg('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>'),
    camion: svg('<path d="M3.5 6.5h10v9h-10z"/><path d="M13.5 9.5h4l3 3v3h-7z"/><circle cx="7.5" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>'),
    flecha: svg('<path d="M9 6l6 6-6 6"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    buscar: svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    descarga: svg('<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>'),
    carrusel: svg('<rect x="3.5" y="5" width="7.5" height="14" rx="1.5"/><rect x="13" y="5" width="7.5" height="14" rx="1.5"/><path d="M6 9.5h2.5M15.5 9.5h2.5"/>'),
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
  // La sesión vive solo mientras la pestaña del panel esté abierta (sessionStorage):
  // cada vez que alguien entra de nuevo al panel, se piden usuario y contraseña.
  // Se borra la sesión vieja que antes quedaba guardada para siempre en el navegador.
  let session = null;
  try { localStorage.removeItem(SESSION); } catch {}
  try { session = JSON.parse(sessionStorage.getItem(SESSION)); } catch {}
  const saveSession = (s) => { session = s; try { s ? sessionStorage.setItem(SESSION, JSON.stringify(s)) : sessionStorage.removeItem(SESSION); } catch {} };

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
    // Con "return=minimal" Supabase responde 201 SIN contenido: leerlo como JSON fallaba
    // ("The string did not match the expected pattern" en iPhone, "Unexpected end of JSON" en Android)
    const txt = r.status === 204 ? '' : await r.text();
    if (!txt) return null;
    try { return JSON.parse(txt); } catch { return null; }
  }

  /* ---------------- Fotos (Supabase Storage) ---------------- */
  // Lienzo → foto comprimida. WebP donde se puede; el iPhone (Safari) no crea WebP y entregaría
  // un PNG pesadísimo, así que ahí se usa JPEG.
  const IMG_EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/heic': 'heic', 'image/heif': 'heif', 'image/avif': 'avif' };
  async function canvasBlob(c, q = 0.88) {
    const webp = await new Promise(res => { try { c.toBlob(res, 'image/webp', q); } catch { res(null); } });
    if (webp && webp.type === 'image/webp') return webp;
    return new Promise(res => { try { c.toBlob(res, 'image/jpeg', q); } catch { res(null); } });
  }
  // Reduce la foto antes de subirla (máx. 1600 px): carga más rápido y gasta menos espacio.
  async function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await canvasBlob(c, 0.86);
      return blob && blob.size < file.size ? blob : file;
    } catch { return file; }
  }
  async function uploadImage(file, productKey) {
    const data = await shrink(file);
    // Las fotos recortadas no tienen nombre de archivo: la extensión sale del tipo
    const ext = IMG_EXT[data.type] || String(file.name || '').split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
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
            const blob = await canvasBlob(c, 0.88);
            if (!blob) throw new Error('vacío');
            done(blob);
          } catch { toast('No se pudo recortar esta foto (el navegador la bloqueó). Prueba subiéndola de nuevo.', true); }
        }
      });
    });
  }

  /* ---------------- Encuadre (sin recortar ni volver a subir) ----------------
     El recuadro de la tienda es siempre el mismo (4:5, esquinas suaves). Aquí solo se
     mueve y acerca la foto dentro de él, con vista previa de la ficha y del catálogo.
     Devuelve la URL con su encuadre (SF.foto.con) o null si se cancela. */
  function encuadrar(url) {
    return new Promise((resolve) => {
      const e = SF.foto.parse(url), src = SF.foto.limpia(url);
      const el = document.createElement('div'); el.className = 'crop enc';
      el.innerHTML = `
      <div class="crop__panel enc__panel" role="dialog" aria-modal="true" aria-label="Ajustar encuadre">
        <div class="crop__head"><h2>Encuadre</h2><button class="btn btn--sm btn--ghost" data-enc-cancel>Cancelar</button></div>
        <div class="enc__previews">
          <figure class="enc__main"><div class="enc__frame enc__frame--ficha" data-enc-frame><img alt="" draggable="false" src="${esc(src)}"></div><figcaption>Ficha de la prenda</figcaption></figure>
          <figure class="enc__side"><div class="enc__frame enc__frame--card"><img alt="" draggable="false" src="${esc(src)}"></div><figcaption>Catálogo</figcaption>
            <div class="enc__frame enc__frame--mini"><img alt="" draggable="false" src="${esc(src)}"></div><figcaption>Miniatura</figcaption></figure>
        </div>
        <p class="crop__hint">Arrastra la foto para elegir qué parte se ve. El recuadro no cambia: la foto siempre lo llena.</p>
        <label class="crop__zoom"><span>Zoom</span><input type="range" min="100" max="250" step="1" value="${Math.round(e.z * 100)}" data-enc-zoom aria-label="Zoom"></label>
        <div class="crop__btns">
          <button type="button" class="btn btn--sm btn--ghost" data-enc-reset>Centrar</button>
          <button type="button" class="btn btn--sm btn--accent" data-enc-ok>Aplicar encuadre</button>
        </div>
      </div>`;
      document.body.appendChild(el);
      const frame = $('[data-enc-frame]', el), zoom = $('[data-enc-zoom]', el), imgs = $$('.enc__frame img', el);
      const pinta = () => imgs.forEach(i => { i.style.setProperty('--fx', e.x + '%'); i.style.setProperty('--fy', e.y + '%'); i.style.setProperty('--fz', e.z); });
      pinta();
      // Cuánto se puede mover la foto (px) en cada eje: lo que sobra del "cover" + lo que agrega el zoom
      const rango = () => {
        const r = frame.getBoundingClientRect(), im = imgs[0], nw = im.naturalWidth || r.width, nh = im.naturalHeight || r.height;
        const c = Math.max(r.width / nw, r.height / nh);
        return { x: (nw * c - r.width) * e.z + r.width * (e.z - 1), y: (nh * c - r.height) * e.z + r.height * (e.z - 1) };
      };
      let last = null;
      frame.addEventListener('pointerdown', (ev) => { frame.setPointerCapture(ev.pointerId); last = { x: ev.clientX, y: ev.clientY }; });
      frame.addEventListener('pointermove', (ev) => {
        if (!last) return; const R = rango();
        if (R.x > 1) e.x = Math.min(100, Math.max(0, e.x - (ev.clientX - last.x) / R.x * 100));
        if (R.y > 1) e.y = Math.min(100, Math.max(0, e.y - (ev.clientY - last.y) / R.y * 100));
        last = { x: ev.clientX, y: ev.clientY }; pinta();
      });
      const up = () => { last = null; };
      frame.addEventListener('pointerup', up); frame.addEventListener('pointercancel', up);
      frame.addEventListener('wheel', (ev) => { ev.preventDefault(); e.z = Math.min(2.5, Math.max(1, e.z + (ev.deltaY < 0 ? .05 : -.05))); zoom.value = Math.round(e.z * 100); pinta(); }, { passive: false });
      zoom.addEventListener('input', () => { e.z = +zoom.value / 100; pinta(); });
      const onKey = (ev) => { if (ev.key === 'Escape') done(null); };
      addEventListener('keydown', onKey);
      const done = (v) => { removeEventListener('keydown', onKey); el.remove(); resolve(v); };
      el.addEventListener('click', (ev) => {
        if (ev.target === el || ev.target.closest('[data-enc-cancel]')) return done(null);
        if (ev.target.closest('[data-enc-reset]')) { Object.assign(e, SF.foto.BASE); zoom.value = 100; pinta(); return; }
        if (ev.target.closest('[data-enc-ok]')) done(SF.foto.con(src, e));
      });
      setTimeout(() => zoom.focus(), 50);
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
  const TABS = [['resumen', 'Resumen'], ['compras', 'Compras'], ['reservas', 'Reservas'], ['avisos', 'Notificaciones'], ['ventas', 'Ventas'], ['inventario', 'Inventario'], ['clientes', 'Clientes'], ['consentimientos', 'Consentimientos']];
  // Pestañas de la barra de abajo en el celular (el resto queda en "Más")
  const DOCK = ['resumen', 'compras', 'reservas', 'inventario'];
  // #compras/ID-del-pedido abre esa compra (así llegan los avisos del celular)
  const fromHash = () => {
    const [t, id] = decodeURIComponent(location.hash.slice(1)).split('/');
    const tab = t === 'pedidos' ? 'compras' : t;
    return { tab: TABS.some(x => x[0] === tab) ? tab : '', id: id || '' };
  };
  const st = {
    tab: fromHash().tab || 'resumen',
    products: [], categories: [], orders: [], consents: [], customers: [], admins: [], events: [], accounts: [], avisos: [], reservas: [],
    q: '', loaded: false, period: 'dia', metric: 'dinero', table: false,
    cf: { estado: 'todas', q: '', from: '', to: '', method: 'todos' }, // filtros del historial de compras
    rf: { estado: 'activas', q: '' }, // filtros de las reservas (prendas apartadas)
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

  /* ---------- Estructura: menú lateral (computador), barra de abajo (celular), campana y botón + ---------- */
  const tabLabel = () => (TABS.find(t => t[0] === st.tab) || [, ''])[1];
  const navBadge = (k) => k === 'compras' ? '<b class="nav-badge" data-buy-badge hidden></b>' : k === 'reservas' ? '<b class="nav-badge" data-res-badge hidden></b>' : k === 'avisos' ? '<b class="nav-badge" data-aviso-badge hidden></b>' : '';
  function shell() {
    const saludo = (() => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; })();
    app.innerHTML = `
    <aside class="side" aria-label="Menú del panel">
      <div class="side__brand">${BAG}<div><span class="top__kicker">Panel</span><b>SF URBAN</b></div></div>
      <nav class="side__nav">
        ${TABS.map(([k, l]) => `<button class="side__item ${st.tab === k ? 'is-on' : ''}" data-tab="${k}">${IC[k] || ''}<span>${l}</span>${navBadge(k)}</button>`).join('')}
      </nav>
      <div class="side__foot">
        <button class="side__item" data-open-carrusel>${IC.carrusel}<span>Carrusel de portada</span></button>
        <button class="side__item" data-open-colors>${IC.colores}<span>Ajustes de la tienda</span></button>
        <button class="side__item" data-go-store>${IC.tienda}<span>Ver la tienda</span></button>
        <button class="side__item" data-go-db>${IC.base}<span>Base de datos</span></button>
        <button class="side__item side__item--reset" data-open-wipe>${IC.restablecer}<span>Restablecer</span></button>
        <div class="side__who"><span class="side__av">${esc((session?.email || '?').charAt(0).toUpperCase())}</span><span>${esc(session?.email || '')}</span><button class="side__out" data-logout aria-label="Salir" title="Salir">${IC.salir}</button></div>
      </div>
    </aside>

    <header class="top">
      <button class="glass-btn top__menu" data-menu-open aria-label="Abrir menú" aria-expanded="false" aria-controls="adminMenu">${IC.menu}</button>
      <div class="top__brand">${BAG}<div><span class="top__kicker">${saludo} · <span class="live" data-live title="El panel revisa las compras nuevas cada pocos segundos"><i></i>En vivo</span></span><h1 data-top-title>${esc(tabLabel())}</h1></div></div>
      <div class="top__end">
        <button class="top__icon" data-reload aria-label="Actualizar datos" title="Actualizar datos">${IC.reload}</button>
        <button class="top__icon top__bell" data-open-avisos aria-label="Avisos recientes" aria-haspopup="dialog">${IC.campana}<b class="buy-badge" data-aviso-badge hidden></b></button>
      </div>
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
          ${TABS.map(([k, l], i) => `<button class="drawer__item ${st.tab === k ? 'is-on' : ''}" data-tab="${k}" style="--i:${i}">${IC[k] || ''}<span>${l}</span>${navBadge(k)}</button>`).join('')}
        </div>
        <div class="drawer__foot">
          <button class="drawer__item drawer__item--tool" data-open-carrusel>${IC.carrusel}<span>Carrusel de portada</span></button>
          <button class="drawer__item drawer__item--tool" data-open-colors>${IC.colores}<span>Ajustes de la tienda</span></button>
          <button class="drawer__item drawer__item--tool" data-go-store>${IC.tienda}<span>Ver la tienda</span></button>
          <button class="drawer__item drawer__item--tool" data-go-db>${IC.base}<span>Base de datos</span></button>
          <p class="drawer__who">${esc(session?.email || '')}</p>
          <div class="drawer__row"><button class="drawer__danger drawer__reset" data-open-wipe>${IC.restablecer}<span>Restablecer</span></button><button class="drawer__danger" data-logout>${IC.salir}<span>Salir</span></button></div>
        </div>
      </nav>
    </div>

    <div class="wrap" data-view><div class="skel" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b><b></b></div><p class="sr-only">Cargando…</p></div>

    <nav class="dock" aria-label="Secciones">
      ${DOCK.map(k => `<button class="dock__item ${st.tab === k ? 'is-on' : ''}" data-tab="${k}">${IC[k]}<span>${(TABS.find(t => t[0] === k) || [])[1]}</span>${navBadge(k)}</button>`).join('')}
      <button class="dock__item ${DOCK.includes(st.tab) ? '' : 'is-on'}" data-menu-open aria-label="Más secciones">${IC.mas}<span>Más</span></button>
    </nav>
    <button class="lado-avisos ${st.tab === 'avisos' ? 'is-on' : ''}" data-tab="avisos" aria-label="Todas las notificaciones" title="Todas las notificaciones">${IC.campana}<span>Notificaciones</span><b class="buy-badge" data-aviso-badge hidden></b></button>
    <div class="pings" data-pings aria-live="polite"></div>`;

    // Menú lateral del celular (≡ y "Más")
    const drawer = $('[data-drawer]');
    let menuSeda = null;
    const sedaMenu = (on) => {
      const c = $('.drawer__seda canvas', drawer); if (!c) return;
      if (on) { menuSeda = menuSeda || SF.seda(c, 'ajustes'); menuSeda.start(); }
      else setTimeout(() => { if (!drawer.classList.contains('is-open')) menuSeda?.stop(); }, 600);
    };
    const openMenu = () => { drawer.hidden = false; sedaMenu(true); requestAnimationFrame(() => drawer.classList.add('is-open')); $$('[data-menu-open]').forEach(b => b.setAttribute('aria-expanded', 'true')); setTimeout(() => $('.drawer__item.is-on', drawer)?.focus(), 80); };
    closeMenu = () => { if (drawer.hidden) return; drawer.classList.remove('is-open'); sedaMenu(false); $$('[data-menu-open]').forEach(b => b.setAttribute('aria-expanded', 'false')); setTimeout(() => { if (!drawer.classList.contains('is-open')) drawer.hidden = true; }, 380); };
    $$('[data-menu-open]').forEach(b => { b.onclick = openMenu; });

    // Un solo escucha para toda la navegación (menú lateral, barra de abajo y "Más")
    app.addEventListener('click', (e) => {
      if (e.target.closest('[data-menu-close]')) closeMenu();
      const t = e.target.closest('[data-tab]');
      if (t) { goTab(t.dataset.tab); return; }
      if (e.target.closest('[data-open-wipe], [data-open-colors], [data-open-carrusel], [data-go-db]')) closeMenu();
      if (e.target.closest('[data-reload]')) { closeMenu(); load(true); }
      else if (e.target.closest('[data-go-store]')) { closeMenu(); window.open('index.html', '_blank', 'noopener'); }
      else if (e.target.closest('[data-logout]')) logout();
      else if (e.target.closest('[data-open-avisos]')) openAvisos();
      else if (e.target.closest('[data-open-buys]')) goTab('compras');
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  }
  let closeMenu = () => {};
  // Cambiar de sección (desde cualquier menú, enlace o aviso)
  function goTab(k, { id = '' } = {}) {
    if (!TABS.some(t => t[0] === k)) return;
    const cambia = st.tab !== k;
    st.tab = k; if (cambia) st.q = '';
    history.replaceState(null, '', '#' + k + (id ? '/' + id : ''));
    $$('[data-tab]').forEach(x => x.classList.toggle('is-on', x.dataset.tab === k));
    $$('.dock [data-menu-open]').forEach(x => x.classList.toggle('is-on', !DOCK.includes(k)));
    const tt = $('[data-top-title]'); if (tt) tt.textContent = tabLabel();
    closeMenu();
    render();
    if (cambia) scrollTo({ top: 0 });
    if (id) abrirDetalle(k, id);
  }
  // Ficha que abre cada sección cuando llega un id (#compras/ID, #reservas/ID, #clientes/ID)
  function abrirDetalle(k, id) { (k === 'reservas' ? openReserva : k === 'clientes' ? openCustomer : openOrder)(id); }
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
      // Categorías que la tienda necesita y aún no están en la base (p. ej. Vestidos): se crean solas una vez
      const FALTAN = [{ id: 'vestidos', label: 'Vestidos' }].filter(c => !st.categories.some(x => x.id === c.id));
      for (const c of FALTAN) {
        try {
          const sort = Math.max(0, ...st.categories.map(x => x.sort || 0)) + 1;
          const [n] = await api('categories', { method: 'POST', body: { ...c, sort }, prefer: 'return=representation,resolution=ignore-duplicates' });
          st.categories.push(n || { ...c, sort });
        } catch {}
      }
      // "Restablecer" del panel: solo se muestra lo creado después de cada fecha de corte
      st.cuts = {};
      try { (await api('panel_cortes?select=categoria,desde')).forEach(c => { st.cuts[c.categoria] = c.desde; }); } catch {}
      applyCuts();
      await loadReservas();
      await loadAvisos();
      // Lo que ya existe al abrir el panel NO se anuncia como compra nueva
      if (!st.loaded) markAnnounced(st.avisos);
      const primera = !st.loaded;
      st.loaded = true;
      updateBuyBadge(); startOrderWatch();
      render();
      if (force) toast('Datos actualizados');
      if (primera && fromHash().id) abrirDetalle(fromHash().tab, fromHash().id);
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
    const views = { resumen, ventas, inventario: inventory, compras, reservas: reservasView, avisos: avisosView, clientes, consentimientos: consents };
    // Las piezas entran animadas al llegar a un apartado; si solo se repinta el mismo (buscador, filtros) no
    const nueva = st._apTab !== st.tab;
    if (SF.aparecer) { SF.aparecer.quieto = !nueva; setTimeout(() => { SF.aparecer.quieto = false; }); }
    st._apTab = st.tab;
    if (st.tab === 'compras' && nueva) { st._seenBefore = seenAt(); markSeen(); }
    // El buscador conserva el foco y el cursor aunque la lista se vuelva a pintar
    const foco = document.activeElement?.matches?.('[data-q], [data-cf]') ? { sel: document.activeElement.matches('[data-q]') ? '[data-q]' : `[data-cf="${document.activeElement.dataset.cf}"]`, pos: document.activeElement.selectionStart } : null;
    v.innerHTML = `<div class="view ${nueva ? 'view--in' : ''}">${views[st.tab]()}</div>`;
    bindCharts(v);
    if (nueva) contar(v);
    if (foco) { const i = $(foco.sel, v); if (i) { i.focus(); try { i.setSelectionRange(foco.pos, foco.pos); } catch {} } }
  }
  // Los números grandes "cuentan" hasta su valor al llegar a una sección
  function contar(root) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $$('.kpi__value', root).forEach(el => {
      const txt = el.textContent.trim(); const m = /^(\D*?)([\d.]+)(\D*)$/.exec(txt); if (!m) return;
      const fin = +m[2].replace(/\./g, ''); if (!fin || fin < 4) return;
      const fmt = (n) => m[1] + Math.round(n).toLocaleString('es-CO') + m[3];
      const t0 = performance.now(), dur = 900;
      const paso = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = fmt(fin * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(paso); else el.textContent = txt; };
      requestAnimationFrame(paso);
    });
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
    // Mismo tramo del mes pasado (del 1 al día de hoy) para comparar
    const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1), prevEnd = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate(), now.getHours(), now.getMinutes());
    const paid = st.orders.filter(isPaid);
    const month = paid.filter(o => new Date(o.created_at) >= monthStart);
    const prev = paid.filter(o => { const t = new Date(o.created_at); return t >= prevStart && t <= prevEnd; });
    const sumT = (a) => a.reduce((s, o) => s + o.total, 0);
    const trend = (cur, old) => { if (!old) return cur ? '<span class="trend trend--up">Nuevo este mes</span>' : ''; const p = Math.round((cur - old) / old * 100); return `<span class="trend trend--${p >= 0 ? 'up' : 'down'}">${p >= 0 ? '▲' : '▼'} ${Math.abs(p)} % vs. mes pasado</span>`; };
    const pend = st.orders.filter(o => o.status === 'pending_payment');
    const enviar = st.orders.filter(o => o.status === 'paid' && !trackingOf(o));
    const hoy = st.orders.filter(o => new Date(o.created_at) >= day(now) && !['cancelled', 'refunded'].includes(o.status));
    const cust = realCustomers();
    const newWeek = cust.filter(c => new Date(c.created_at) >= weekAgo).length;
    const active30 = cust.filter(c => c.last_login_at && new Date(c.last_login_at) >= d30).length;
    const low = [];
    st.products.filter(p => p.status === 'active').forEach(p => (p.sizes || []).forEach(s => { const k = +(p.stock?.[s] || 0); if (k <= 3) low.push({ p, s, k }); }));
    const visitors7 = new Set(st.events.filter(e => new Date(e.created_at) >= weekAgo).map(e => e.user_id || e.anon_id)).size;
    const top = topProducts(5);
    const sinLeer = st.avisos.filter(a => !isRead(a)).length;
    return `
    <section class="hero-day">
      <div class="hero-day__main">
        <span class="hero-day__k">${esc(now.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }))}</span>
        <h2 class="hero-day__t">${hoy.length ? `Hoy van <em>${hoy.length} compra${hoy.length === 1 ? '' : 's'}</em> por ${money(sumT(hoy))}` : 'Hoy todavía no hay compras'}</h2>
        <p class="hero-day__s">${[pend.length ? `${pend.length} por cobrar` : '', enviar.length ? `${enviar.length} por enviar` : '', sinLeer ? `${sinLeer} aviso${sinLeer === 1 ? '' : 's'} sin leer` : ''].filter(Boolean).join(' · ') || 'Todo al día. Te avisamos apenas entre una compra.'}</p>
      </div>
      <div class="hero-day__acts">
        <button class="btn btn--accent" data-goto="compras">${IC.compras} Ver compras</button>
        <button class="btn" data-open-avisos>${IC.campana} Avisos</button>
        <button class="btn" data-new-product>${IC.plus} Nueva prenda</button>
      </div>
    </section>
    <div class="kpis">
      ${kpi('Ventas este mes', money(sumT(month)), `${month.length} pedido${month.length === 1 ? '' : 's'} pagado${month.length === 1 ? '' : 's'} ${trend(sumT(month), sumT(prev))}`)}
      ${kpi('Por cobrar', money(sumT(pend)), `${pend.length} pedido${pend.length === 1 ? '' : 's'} reservado${pend.length === 1 ? '' : 's'}`, pend.length ? 'kpi--warn' : '')}
      ${kpi('Por enviar', enviar.length, enviar.length ? 'pagados sin guía de envío' : 'todo enviado', enviar.length ? 'kpi--warn' : '')}
      ${kpi('Clientes con cuenta', cust.length, `${newWeek} nuevo${newWeek === 1 ? '' : 's'} esta semana · ${active30} activo${active30 === 1 ? '' : 's'} (30 días)`)}
      ${kpi('Prendas vendidas', paid.reduce((a, o) => a + units(o), 0), 'en total')}
      ${kpi('Visitantes (7 días)', visitors7, 'solo quienes aceptaron analítica')}
    </div>
    <div class="grid-2 grid-2--wide">
      <section class="card">
        <div class="card__head"><h2>Ventas de los últimos 30 días</h2><button class="btn btn--sm btn--ghost" data-goto="ventas">Ver más</button></div>
        ${barChart(series('dia', 'dinero'), { fmt: compact })}
      </section>
      <section class="card card--feed">
        <div class="card__head"><h2>Actividad <span class="live live--dark"><i></i>en vivo</span></h2><button class="btn btn--sm btn--ghost" data-goto="compras">Historial</button></div>
        ${st.orders.length ? `<ul class="feed">${st.orders.slice(0, 7).map(o => `<li><button data-order-open="${esc(o.id)}">
          <span class="feed__dot feed__dot--${o.status}"></span>
          <span class="feed__txt"><b>${esc(o.customer?.name || 'Cliente')}</b><span>${esc(o.number)} · ${units(o)} prenda${units(o) === 1 ? '' : 's'} · ${esc(ago(o.created_at))}</span></span>
          <span class="feed__amt">${money(o.total)}${stateChip(o)}</span></button></li>`).join('')}</ul>` : '<p class="muted small">Aún no hay compras.</p>'}
      </section>
    </div>
    <div class="grid-2">
      <section class="card">
        <div class="card__head"><h2>Más vendidos</h2><button class="btn btn--sm btn--ghost" data-goto="ventas">Ver todos</button></div>
        ${top.length ? hbars(top, r => r.units, r => `${r.units} u.`) : '<p class="muted small">Aún no hay ventas pagadas.</p>'}
      </section>
      <section class="card">
        <div class="card__head"><h2>Tallas por agotarse</h2><button class="btn btn--sm btn--ghost" data-goto="inventario">Inventario</button></div>
        ${low.length ? `<ul class="list">${low.slice(0, 8).map(x => `<li><span>${esc(x.p.name)} · talla <b>${esc(x.s)}</b></span><span class="${x.k === 0 ? 'out' : 'low'}">${x.k === 0 ? 'Agotada' : x.k + ' u.'}</span></li>`).join('')}</ul>` : '<p class="muted small">Todo con buen stock.</p>'}
      </section>
    </div>`;
  }
  app.addEventListener('click', (e) => {
    if (e.target.closest('.sheet')) return;
    const oo = e.target.closest('[data-order-open]'); if (oo) openOrder(oo.dataset.orderOpen);
    if (e.target.closest('[data-new-product]')) openEditor(null);
  });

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
    const lines = (o.items || []).map(i => `• ${i.qty} × ${i.name} (talla ${i.size}${i.color ? `, color ${i.color}` : ''}) — ${money(i.unitPrice * i.qty)}`).join('\n');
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
    return `¡Hola${n ? ' ' + n : ''}! 👋 Te escribimos de SF Urban sobre tu pedido *${o.number}* (${(o.items || []).map(i => `${i.qty} × ${i.name}, talla ${i.size}${i.color ? `, color ${i.color}` : ''}`).join('; ')}) por *${money(o.total)}*. ${STATUS_LINE[o.status] || ''}${pm && o.status === 'pending_payment' ? ` Elegiste pagar con *${pm.label}*.` : ''} Cualquier duda, responde este mensaje. ¡Gracias por tu compra! 🖤`;
  }
  const adminWaButtons = (o) => ADMIN_WA.map((n, i) => `<a class="btn btn--sm btn--wa" href="https://api.whatsapp.com/send?phone=${n}&text=${encodeURIComponent(adminOrderMessage(o))}" target="_blank" rel="noopener">${ADMIN_WA.length > 1 ? `Avisar a admin ${i + 1}` : 'Avisar por WhatsApp'} · ${esc(fmtPhone(n))}</a>`).join('');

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
  const emailNote = (j, what) => !j ? '' : j.sent ? ` · correo de ${what} enviado a ${j.to}` : j.already ? '' : ` · correo no enviado: ${j.reason || 'el servidor no respondió'}`;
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

  function downloadOrdersCsv(list) {
    const cols = [['Pedido', o => o.number], ['Fecha', o => date(o.created_at)], ['Cliente', o => o.customer?.name], ['Celular', o => o.customer?.phone], ['Correo', o => o.customer?.email], ['Dirección', o => addrText(o.address)], ['Prendas', o => (o.items || []).map(i => `${i.qty}x ${i.name} (${i.size}${i.color ? ' / ' + i.color : ''})`).join(' | ')], ['Subtotal', o => o.subtotal], ['Descuento', o => o.discount || 0], ['Envío', o => o.shipping], ['Total', o => o.total], ['Método de pago', o => payLabel(o.payment_method)], ['Estado', o => ORDER_STATUS[o.status]], ['Pago en línea', o => wompiText(o)], ['Nota', o => o.notes]];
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
    let actual = 'vintage', noche = false, pagos = { contraentrega: false, efectivo: false }, compras = false;
    let envio = (() => { const t = SF.envio.tabla(); return { base: t.base, gratisDesde: t.gratisDesde, deptos: { ...t.deptos }, ciudades: { ...t.ciudades } }; })();
    try {
      const rows = Object.fromEntries(((await api('tienda_ajustes?select=clave,valor')) || []).map(r => [r.clave, r.valor || {}]));
      actual = rows.tema?.id || 'vintage'; noche = !!rows.tema?.noche; pagos = { ...pagos, ...(rows.pagos || {}) }; compras = rows.compras?.activas === true;
      if (rows.envio && Number.isFinite(+rows.envio.base)) envio = { base: +rows.envio.base, gratisDesde: +rows.envio.gratisDesde || 0, deptos: rows.envio.deptos || {}, ciudades: rows.envio.ciudades || {} };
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
        <h3 class="ajuste__h">Compras en la tienda</h3>
        ${sw('compras', compras, 'Botón de comprar', compras ? 'Activo: los clientes pueden agregar al carrito y pagar.' : 'Apagado: el botón sale como <b>Próximamente</b> y los clientes solo pueden <b>reservar</b> las prendas.')}
        <p class="muted small" style="margin:0">Con las compras apagadas, la base de datos tampoco deja crear pedidos. Las reservas siempre funcionan.</p>
        <h3 class="ajuste__h">Modo noche</h3>
        ${sw('noche', noche, 'Modo noche en la tienda', 'Fondo ónix, letras marfil y acentos arena. La tarjeta SF Club sigue en vino.', '<a class="linkbtn" href="index.html?noche=1" target="_blank" rel="noopener">Vista previa</a>')}
        <h3 class="ajuste__h">Medios de pago</h3>
        <div class="ajuste__row ajuste__row--fixed"><span><b>Pago en línea · Wompi</b><small>Tarjeta débito o crédito, PSE, Nequi, Daviplata y Bancolombia. Siempre activo.</small></span><span class="tema__on">Activo</span></div>
        ${sw('contraentrega', pagos.contraentrega, 'Contra entrega', 'El cliente paga en efectivo cuando recibe el pedido.')}
        ${sw('efectivo', pagos.efectivo, 'Efectivo al entregarlo', `Pagan en efectivo cuando ustedes lo entregan en persona (solo en ${esc(SF.config.legal.direccion)}).`)}
        <p class="muted small" style="margin:0">Si está apagado, el cliente lo ve como "No disponible por ahora" y la base de datos no deja crear pedidos con ese medio.</p>
        <h3 class="ajuste__h">Costos de envío</h3>
        <div class="envz" data-envio></div>`;
      drawEnvio();
    };

    /* ---------- Costos de envío por departamento y ciudad (tienda_ajustes, clave 'envio') ----------
       Orden: precio de la ciudad → precio del departamento → precio base. La tienda lo muestra al
       instante y la base de datos lo cobra igual (private.costo_envio). Al reservar o pedir, al
       cliente le llega solo un mensaje con el costo de su envío. */
    const DEPTOS = Object.keys(SF.COLOMBIA || {}).sort((a, b) => a.localeCompare(b, 'es'));
    const entero = (v) => { const n = Math.round(Number(String(v ?? '').replace(/[^\d]/g, ''))); return String(v ?? '').trim() === '' || !Number.isFinite(n) ? null : n; };
    const drawEnvio = () => {
      const box = $('[data-envio]', el); if (!box) return;
      const ciudades = Object.entries(envio.ciudades).sort((a, b) => a[0].localeCompare(b[0], 'es'));
      const conPrecio = Object.keys(envio.deptos).length;
      box.innerHTML = `
        <p class="muted small" style="margin:0">El cliente ve el costo apenas elige su departamento y ciudad, y le llega un mensaje automático con el valor al tocar <b>Reservar y pagar</b> o <b>Ir a pagar</b>. La base de datos cobra exactamente estos valores.</p>
        <div class="envz__grid">
          <label class="envz__f"><span>Precio base <small>(todo el país)</small></span><input inputmode="numeric" data-env-base value="${envio.base}"></label>
          <label class="envz__f"><span>Envío gratis desde <small>(0 = nunca)</small></span><input inputmode="numeric" data-env-gratis value="${envio.gratisDesde}"></label>
        </div>
        <details class="envz__det"${conPrecio ? ' open' : ''}><summary>Precio por departamento <small>${conPrecio ? `${conPrecio} con precio propio` : 'todos usan el precio base'}</small></summary>
          <p class="muted small">Déjalo vacío para usar el precio base.</p>
          <div class="envz__deps">${DEPTOS.map(d => `<label class="envz__dep"><span>${esc(d)}</span><input inputmode="numeric" placeholder="${envio.base}" data-env-dep="${esc(d)}" value="${envio.deptos[d] ?? ''}"></label>`).join('')}</div>
        </details>
        <details class="envz__det"${ciudades.length ? ' open' : ''}><summary>Precio por ciudad <small>${ciudades.length ? `${ciudades.length} ciudad${ciudades.length === 1 ? '' : 'es'}` : 'opcional: manda sobre el del departamento'}</small></summary>
          <div class="envz__add">
            <select data-env-cdep><option value="">Departamento…</option>${DEPTOS.map(d => `<option>${esc(d)}</option>`).join('')}</select>
            <select data-env-cmun disabled><option value="">Ciudad…</option></select>
            <input inputmode="numeric" placeholder="Precio" data-env-cval>
            <button type="button" class="btn btn--sm" data-env-cadd>Agregar</button>
          </div>
          ${ciudades.length ? `<ul class="envz__ciu">${ciudades.map(([k, v]) => `<li><span>${esc(k.split('|')[1])} <small>${esc(k.split('|')[0])}</small></span><b>${money(v)}</b><button type="button" class="linkbtn" data-env-cdel="${esc(k)}">Quitar</button></li>`).join('')}</ul>` : ''}
        </details>
        <div class="envz__foot"><span class="muted small" data-env-msg></span><button type="button" class="btn btn--accent btn--sm" data-env-save>Guardar costos de envío</button></div>`;
    };
    const leerEnvio = () => {
      const base = entero($('[data-env-base]', el)?.value), gratis = entero($('[data-env-gratis]', el)?.value);
      const deptos = {};
      $$('[data-env-dep]', el).forEach(i => { const v = entero(i.value); if (v != null) deptos[i.dataset.envDep] = v; });
      return { base, gratisDesde: gratis, deptos, ciudades: { ...envio.ciudades } };
    };
    el.addEventListener('change', (e) => {
      const dep = e.target.closest('[data-env-cdep]'); if (!dep) return;
      const mun = $('[data-env-cmun]', el), ms = (SF.COLOMBIA || {})[dep.value] || [];
      mun.innerHTML = `<option value="">Ciudad…</option>${ms.map(m => `<option>${esc(m)}</option>`).join('')}`; mun.disabled = !ms.length;
    });
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-env-cadd]')) {
        const d = $('[data-env-cdep]', el).value, m = $('[data-env-cmun]', el).value, v = entero($('[data-env-cval]', el).value);
        if (!d || !m) return toast('Elige el departamento y la ciudad.', true);
        if (v == null || v > 1000000) return toast('Escribe el precio del envío a esa ciudad.', true);
        envio = { ...leerEnvio(), ciudades: { ...envio.ciudades, [`${d}|${m}`]: v } }; drawEnvio();
        $('[data-env-msg]', el).textContent = 'Sin guardar: toca "Guardar costos de envío".';
        return;
      }
      const del = e.target.closest('[data-env-cdel]');
      if (del) { const c = { ...envio.ciudades }; delete c[del.dataset.envCdel]; envio = { ...leerEnvio(), ciudades: c }; drawEnvio(); $('[data-env-msg]', el).textContent = 'Sin guardar: toca "Guardar costos de envío".'; return; }
      const save = e.target.closest('[data-env-save]'); if (!save) return;
      const nuevo = leerEnvio();
      if (nuevo.base == null || nuevo.base > 1000000) return toast('Escribe el precio base del envío.', true);
      if (nuevo.gratisDesde == null) nuevo.gratisDesde = 0;
      if (Object.values(nuevo.deptos).some(v => v > 1000000)) return toast('Hay un precio de departamento demasiado alto.', true);
      const resumen = `Precio base: ${money(nuevo.base)}\nEnvío gratis: ${nuevo.gratisDesde ? 'desde ' + money(nuevo.gratisDesde) : 'nunca'}\nDepartamentos con precio propio: ${Object.keys(nuevo.deptos).length}\nCiudades con precio propio: ${Object.keys(nuevo.ciudades).length}`;
      if (!(await ask(`¿Guardar los costos de envío?\n\n${resumen}\n\nLa tienda los usa apenas los clientes abran o recarguen la página.`, 'Guardar costos'))) return;
      save.disabled = true;
      try { await guardar('envio', nuevo); envio = nuevo; drawEnvio(); toast('Costos de envío guardados'); }
      catch (ex) { toast(/check|constraint/i.test(ex.message) ? 'Falta ejecutar db/supabase-envios-zona.sql en Supabase.' : ex.message, true); save.disabled = false; }
    });
    drawAjustes();
    el.addEventListener('change', async (e) => {
      const s = e.target.closest('[data-sw]'); if (!s) return;
      const k = s.dataset.sw, on = s.checked; s.disabled = true;
      try {
        if (k === 'noche') { await guardar('tema', { id: actual, noche: on }); noche = on; toast(on ? 'Modo noche activado en la tienda' : 'Modo noche desactivado'); }
        else if (k === 'compras') {
          if (!(await ask(on ? '¿Habilitar las compras en la tienda?\n\nLos clientes podrán agregar al carrito y pagar.' : '¿Apagar las compras?\n\nEl botón de comprar saldrá como "Próximamente" y los clientes solo podrán reservar.', on ? 'Habilitar compras' : 'Apagar compras'))) { s.checked = !on; s.disabled = false; return; }
          await guardar('compras', { activas: on }); compras = on; drawAjustes(); toast(on ? 'Compras habilitadas en la tienda' : 'Compras apagadas: la tienda muestra Próximamente');
        }
        else { const nuevo = { ...pagos, [k]: on }; await guardar('pagos', nuevo); pagos = nuevo; toast(`${k === 'contraentrega' ? 'Contra entrega' : 'Efectivo al entregarlo'}: ${on ? 'habilitado' : 'deshabilitado'}`); }
      } catch (ex) { s.checked = !on; toast(/check|constraint/i.test(ex.message) ? (k === 'compras' ? 'Falta ejecutar db/supabase-compras-avisos.sql en Supabase.' : 'Falta ejecutar db/supabase-ajustes-pagos.sql en Supabase.') : ex.message, true); }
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

  /* =========================================================
     CARRUSEL DE LA PORTADA
     Fotos que pasan en la portada (grande a la derecha en computador, al fondo en celular).
     Se puede subir fotos nuevas o tomar las de una prenda, y ponerles texto, una etiqueta
     de descuento, tipo de letra, colores y posición. Se guarda en tienda_ajustes ('carrusel').
     Sin fotos guardadas, la tienda usa sola las fotos de las prendas activas.
     ========================================================= */
  async function openCarrusel() {
    const C = SF.carrusel, F = C.FUENTES;
    const el = document.createElement('div'); el.className = 'sheet';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    let cambios = false;
    const close = async () => {
      if (cambios && !(await ask('Tienes cambios sin guardar en el carrusel. ¿Salir sin guardar?', 'Salir sin guardar', true))) return;
      el.remove(); document.body.style.overflow = '';
    };
    el.innerHTML = `
    <div class="sheet__panel sheet__panel--wide" role="dialog" aria-modal="true" aria-label="Carrusel de la portada">
      <div class="sheet__head"><h2>Carrusel de la portada</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <div class="sheet__body" data-carr><p class="muted"><span class="spin"></span> Cargando…</p></div>
    </div>`;
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) close(); });

    let prods = [], fotos = [], auto = true;
    try {
      const [rows, ps] = await Promise.all([api('tienda_ajustes?select=clave,valor&clave=eq.carrusel'), api('products?select=id,name,images,status&order=sort.asc,created_at.asc')]);
      prods = ps || [];
      fotos = ((rows?.[0]?.valor?.fotos) || []).map(C.limpia).filter(Boolean);
      auto = !fotos.length;
    } catch (ex) { $('[data-carr]', el).innerHTML = `<div class="empty">${esc(ex.message)}</div>`; return; }
    // Automático: se muestran las mismas fotos que la tienda usa sola, listas para editarlas
    const deProductos = () => prods.filter(p => p.status === 'active').flatMap(p => (p.images || []).slice(0, 3).map(src => C.limpia({ src, p: p.id }))).filter(Boolean).slice(0, 12);
    if (auto) fotos = deProductos();

    const opts = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(typeof v === 'string' ? v : v.n)}</option>`).join('');
    const prev = (x) => `
      <div class="carr__prev">
        <img src="${esc(x.src)}" alt="" style="${SF.foto?.estilo ? SF.foto.estilo(x.src) : ''}">
        ${x.t || x.s || x.b ? `<span class="carr__txt carr__txt--${x.pos}" style="color:${x.c};font-family:${F[x.f].css}">${x.b ? `<b style="background:${x.bc}">${esc(x.b)}</b>` : ''}${x.t ? `<strong>${esc(x.t)}</strong>` : ''}${x.s ? `<small>${esc(x.s)}</small>` : ''}</span>` : ''}
      </div>`;
    const fila = (x, i) => `
      <article class="carr__item" data-i="${i}">
        ${prev(x)}
        <div class="carr__campos">
          <div class="carr__orden"><b>Foto ${i + 1}</b>
            <span><button type="button" class="btn btn--sm btn--ghost" data-mover="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir">↑</button><button type="button" class="btn btn--sm btn--ghost" data-mover="1" ${i === fotos.length - 1 ? 'disabled' : ''} aria-label="Bajar">↓</button><button type="button" class="btn btn--sm btn--danger" data-quitar>Quitar</button></span></div>
          <label>Texto grande <input data-k="t" maxlength="60" value="${esc(x.t)}" placeholder="Ej. Nueva colección"></label>
          <label>Texto pequeño <input data-k="s" maxlength="90" value="${esc(x.s)}" placeholder="Ej. Solo este fin de semana"></label>
          <label>Etiqueta de descuento <input data-k="b" maxlength="24" value="${esc(x.b)}" placeholder="Ej. -20%"></label>
          <div class="carr__dos">
            <label>Tipo de letra <select data-k="f">${opts(F, x.f)}</select></label>
            <label>Posición del texto <select data-k="pos">${opts(C.POS, x.pos)}</select></label>
          </div>
          <div class="carr__dos">
            <label>Color del texto <input type="color" data-k="c" value="${x.c}"></label>
            <label>Color de la etiqueta <input type="color" data-k="bc" value="${x.bc}"></label>
          </div>
          <label>Al tocarla abre <select data-k="p"><option value="">Nada (solo la foto)</option>${prods.map(p => `<option value="${esc(p.id)}" ${p.id === x.p ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
        </div>
      </article>`;
    const draw = () => {
      $('[data-carr]', el).innerHTML = `
        <p class="muted" style="margin:0">Estas fotos pasan en la portada: grandes a la derecha en computador y al fondo, detrás del texto, en celular. Puedes ponerles texto y una etiqueta de descuento.</p>
        <div class="carr__estado ${auto ? '' : 'is-man'}">${auto
          ? '<b>Ahora: automático.</b> La tienda muestra sola las fotos de las prendas activas (las de abajo). Si cambias algo y guardas, quedará tu versión.'
          : `<b>Ahora: tu versión</b> (${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}).`}</div>
        <div class="carr__acciones">
          <label class="btn btn--accent btn--sm">Subir fotos<input type="file" accept="image/*" multiple data-carr-subir hidden></label>
          <label class="carr__de">Agregar fotos de una prenda <select data-carr-prenda><option value="">Elegir prenda…</option>${prods.map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${(p.images || []).length})</option>`).join('')}</select></label>
          ${auto ? '' : '<button type="button" class="btn btn--sm btn--ghost" data-carr-auto>Volver a automático</button>'}
        </div>
        <p class="small muted" data-carr-lbl></p>
        <div class="carr__lista">${fotos.length ? fotos.map(fila).join('') : '<div class="empty">No hay fotos. Sube una o agrega las de una prenda.</div>'}</div>
        <div class="carr__pie"><span class="small muted">${fotos.length}/${C.MAX} fotos · Los clientes lo ven al abrir o recargar la tienda.</span><button type="button" class="btn btn--accent" data-carr-guardar>Guardar carrusel</button></div>`;
    };
    draw();
    const marca = () => { cambios = true; };
    const lbl = () => $('[data-carr-lbl]', el);

    // Escribir en los campos: se actualiza la vista previa de esa foto sin redibujar todo
    el.addEventListener('input', (e) => {
      const k = e.target.dataset.k; if (!k) return;
      const it = e.target.closest('[data-i]'); const i = +it.dataset.i;
      fotos[i] = C.limpia({ ...fotos[i], [k]: e.target.value }) || fotos[i]; marca();
      it.querySelector('.carr__prev').outerHTML = prev(fotos[i]);
    });
    el.addEventListener('change', async (e) => {
      if (e.target.matches('[data-carr-prenda]')) {
        const p = prods.find(x => x.id === e.target.value); e.target.value = ''; if (!p) return;
        const nuevas = (p.images || []).map(src => C.limpia({ src, p: p.id })).filter(Boolean);
        const libres = C.MAX - fotos.length;
        if (!nuevas.length) return toast('Esa prenda no tiene fotos', true);
        if (libres <= 0) return toast(`Máximo ${C.MAX} fotos`, true);
        fotos.push(...nuevas.slice(0, libres)); auto = false; marca(); draw();
        toast(`${Math.min(nuevas.length, libres)} ${nuevas.length === 1 ? 'foto agregada' : 'fotos agregadas'}`);
        return;
      }
      if (e.target.matches('[data-carr-subir]')) {
        const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
        let ok = 0;
        for (let i = 0; i < files.length; i++) {
          if (fotos.length >= C.MAX) { toast(`Máximo ${C.MAX} fotos`, true); break; }
          const url = URL.createObjectURL(files[i]);
          lbl().innerHTML = `<span class="spin"></span> Ajustando ${i + 1} de ${files.length}…`;
          const res = await cropImage(url, { title: files.length > 1 ? `Ajustar foto ${i + 1} de ${files.length}` : 'Ajustar foto del carrusel' });
          URL.revokeObjectURL(url);
          if (res === null) continue;
          try {
            lbl().innerHTML = `<span class="spin"></span> Subiendo ${i + 1} de ${files.length}…`;
            const src = await uploadImage(res === 'original' ? files[i] : res, 'carrusel');
            const x = C.limpia({ src }); if (x) { fotos.push(x); ok++; }
          } catch (ex) { toast(ex.message, true); }
        }
        if (ok) { auto = false; marca(); draw(); toast(ok === 1 ? 'Foto subida' : `${ok} fotos subidas`); } else lbl().textContent = '';
      }
    });
    el.addEventListener('click', async (e) => {
      const it = e.target.closest('[data-i]'); const i = it ? +it.dataset.i : -1;
      if (e.target.closest('[data-mover]') && it) {
        const j = i + +e.target.closest('[data-mover]').dataset.mover; if (j < 0 || j >= fotos.length) return;
        [fotos[i], fotos[j]] = [fotos[j], fotos[i]]; auto = false; marca(); draw(); return;
      }
      if (e.target.closest('[data-quitar]') && it) { fotos.splice(i, 1); auto = false; marca(); draw(); return; }
      if (e.target.closest('[data-carr-auto]')) {
        if (!(await ask('¿Volver a automático?\n\nLa portada mostrará sola las fotos de las prendas activas y se borran los textos que pusiste en el carrusel.', 'Volver a automático'))) return;
        try { await guardarCarrusel([]); fotos = deProductos(); auto = true; cambios = false; draw(); toast('Listo: el carrusel vuelve a ser automático'); } catch (ex) { toast(ex.message, true); }
        return;
      }
      const g = e.target.closest('[data-carr-guardar]'); if (!g) return;
      if (!fotos.length) return toast('Agrega al menos una foto, o usa "Volver a automático"', true);
      g.disabled = true; g.innerHTML = '<span class="spin"></span> Guardando…';
      try { await guardarCarrusel(fotos); auto = false; cambios = false; draw(); toast('Carrusel guardado: ya se ve en la tienda'); }
      catch (ex) { toast(/check|constraint/i.test(ex.message) ? 'Falta ejecutar db/supabase-carrusel.sql en Supabase.' : ex.message, true); g.disabled = false; g.textContent = 'Guardar carrusel'; }
    });
    async function guardarCarrusel(lista) {
      const body = { valor: { fotos: lista }, por: session?.email || null, updated_at: new Date().toISOString() };
      const upd = await api('tienda_ajustes?clave=eq.carrusel', { method: 'PATCH', body, prefer: 'return=representation' });
      if (!upd || !upd.length) await api('tienda_ajustes', { method: 'POST', body: { clave: 'carrusel', ...body }, prefer: 'return=representation' });
    }
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-open-carrusel]')) return;
    $('[data-fab]')?.classList.remove('is-open');
    openCarrusel();
  });

  /* =========================================================
     AVISOS DE COMPRA
     · La base de datos anota cada compra en admin_avisos (db/supabase-avisos.sql) y el
       servidor la manda a los celulares con avisos activados, aunque el panel esté cerrado.
     · Con el panel abierto: la campana, un sonido corto y una tarjeta que lleva a la compra.
     · Si aún no se instaló el SQL, el panel arma los avisos con los pedidos (solo mientras
       esté abierto) para que nada se pierda.
     ========================================================= */
  const ANNOUNCED_KEY = 'sf-admin-avisadas', READ_KEY = 'sf-admin-avisos-leidos', SOUND_KEY = 'sf-admin-sonido';
  const lsSet = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k) || '[]')); } catch { return new Set(); } };
  const lsSave = (k, set) => { try { localStorage.setItem(k, JSON.stringify([...set].slice(-600))); } catch {} };
  const announced = lsSet(ANNOUNCED_KEY), readLocal = lsSet(READ_KEY);
  const avisoKey = (a) => String(a.id);
  const markAnnounced = (list) => { list.forEach(a => announced.add(avisoKey(a))); lsSave(ANNOUNCED_KEY, announced); };
  const soundOn = () => { try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch { return true; } };
  const isRead = (a) => st.avisosOk ? a.leido : readLocal.has(avisoKey(a));

  // Qué cuenta como aviso: pedido reservado (no Wompi) apenas llega, o pago en línea aprobado
  function synthAvisos() {
    const out = [];
    for (const o of st.orders.slice(0, 80)) {
      const c = o.customer || {}, n = units(o);
      const cuerpo = `${c.name || 'Cliente'} · ${money(o.total)} · ${n} prenda${n === 1 ? '' : 's'} · ${payLabel(o.payment_method)}${o.address?.city ? ' · ' + o.address.city : ''}`;
      if (o.payment_method !== 'wompi') out.push({ id: 'o:' + o.id, created_at: o.created_at, tipo: 'pedido_nuevo', order_id: o.id, numero: o.number, titulo: 'Nuevo pedido ' + o.number, cuerpo, total: o.total });
      else if (isPaid(o)) out.push({ id: 'p:' + o.id, created_at: o.payment_info?.at || o.created_at, tipo: 'pago_recibido', order_id: o.id, numero: o.number, titulo: 'Pago recibido · ' + o.number, cuerpo, total: o.total });
    }
    return out.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }
  async function loadAvisos() {
    try { st.avisos = await api('admin_avisos?select=*&order=id.desc&limit=400'); st.avisosOk = true; }
    catch { st.avisosOk = false; st.avisos = synthAvisos(); }
    updateAvisoBadge();
  }
  function updateAvisoBadge() {
    const n = st.avisos.filter(a => !isRead(a)).length;
    $$('[data-aviso-badge]').forEach(b => { b.textContent = n > 99 ? '99+' : n; b.hidden = !n; });
    $('[data-open-avisos]')?.classList.toggle('has-new', !!n);
    if ('setAppBadge' in navigator) { try { n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch {} }
  }
  async function markRead(list) {
    const pend = list.filter(a => !isRead(a)); if (!pend.length) return;
    if (st.avisosOk) {
      pend.forEach(a => { a.leido = true; });
      const ids = pend.map(a => a.id).filter(Number.isFinite);
      if (ids.length) api(`admin_avisos?id=in.(${ids.join(',')})`, { method: 'PATCH', body: { leido: true, leido_at: new Date().toISOString() } }).catch(() => {});
    } else { pend.forEach(a => readLocal.add(avisoKey(a))); lsSave(READ_KEY, readLocal); }
    updateAvisoBadge();
    const box = $('[data-avisos-list]'); if (box) box.innerHTML = avisosList();
  }

  /* ---------- Revisión periódica (cada 15 s con el panel a la vista, 60 s en segundo plano) ---------- */
  let watchTimer = null, checking = false;
  function startOrderWatch() {
    if (watchTimer) return;
    const plan = () => { clearTimeout(watchTimer); watchTimer = setTimeout(async () => { await checkNew(); plan(); }, document.hidden ? 60000 : 15000); };
    plan();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkNew(); plan(); } });
    // El aviso llegó al celular / computador: actualizar ya
    navigator.serviceWorker?.addEventListener('message', (e) => {
      if (e.data?.tipo === 'sf-aviso') checkNew();
      if (e.data?.tipo === 'sf-abrir') { try { const u = new URL(e.data.url); history.replaceState(null, '', u.hash); const h = fromHash(); goTab(h.tab || 'compras', { id: h.id }); } catch {} }
    });
  }
  async function checkNew() {
    if (!session || !st.loaded || checking) return;
    checking = true; $('[data-live]')?.classList.add('is-busy');
    try {
      // Pedidos de los últimos 3 días: nuevos y cambios de estado (p. ej. un pago que se aprobó)
      const since = new Date(Date.now() - 3 * 864e5).toISOString();
      let recent;
      try { recent = await api(`orders?select=*&created_at=gte.${encodeURIComponent(since)}&order=created_at.asc`); } catch { return; }
      const cut = st.cuts?.pedidos ? new Date(st.cuts.pedidos).getTime() : 0;
      let changed = false;
      for (const o of recent) {
        if (new Date(o.created_at).getTime() <= cut) continue; // oculto por "Restablecer"
        const cur = st.orders.find(x => x.id === o.id);
        if (!cur) { st.orders.unshift(o); changed = true; }
        else if (cur.status !== o.status || JSON.stringify(cur.payment_info) !== JSON.stringify(o.payment_info) || JSON.stringify(cur.shipping_info) !== JSON.stringify(o.shipping_info)) { Object.assign(cur, o); changed = true; }
      }
      if (changed) { st.orders.sort((a, b) => (a.created_at < b.created_at ? 1 : -1)); try { st.products = await api('products?select=*&order=sort.asc,created_at.asc'); } catch {} }
      // Avisos nuevos
      let nuevos = [];
      if (st.avisosOk) {
        const max = Math.max(0, ...st.avisos.map(a => +a.id || 0));
        try { nuevos = await api(`admin_avisos?select=*&id=gt.${max}&order=id.asc`); } catch { nuevos = []; }
        if (nuevos.length) st.avisos = [...nuevos.reverse(), ...st.avisos].slice(0, 400);
        if (nuevos.some(a => a.tipo === 'reserva_nueva')) { await loadReservas(); changed = true; }
        if (nuevos.some(a => a.tipo === 'cliente_nuevo')) { try { st.customers = await api('customers?select=*&order=created_at.desc&limit=2000'); applyCuts(); } catch {} changed = true; }
      } else st.avisos = synthAvisos();
      const toAnnounce = st.avisos.filter(a => !announced.has(avisoKey(a)) && new Date(a.created_at).getTime() > cut);
      if (changed || toAnnounce.length) { updateBuyBadge(); updateAvisoBadge(); if (!document.querySelector('.sheet')) render(); }
      if (!toAnnounce.length) return;
      markAnnounced(toAnnounce);
      announce(toAnnounce);
    } finally { checking = false; setTimeout(() => $('[data-live]')?.classList.remove('is-busy'), 600); }
  }
  async function announce(list) {
    if (soundOn()) chime();
    if (navigator.vibrate && navigator.userActivation?.hasBeenActive) try { navigator.vibrate([90, 50, 90]); } catch {}
    list.slice(-3).forEach(a => ping(a));
    if (list.length > 3) ping({ titulo: `${list.length} notificaciones nuevas`, cuerpo: 'Míralas todas en Notificaciones.', tipo: 'varios' });
    // Aviso del sistema si el panel está en segundo plano y este dispositivo no recibe los avisos del servidor
    const sub = await pushSub().catch(() => null);
    if (document.hidden && !sub && 'Notification' in window && Notification.permission === 'granted') {
      const reg = await navigator.serviceWorker?.getRegistration('admin.html').catch(() => null);
      list.slice(-3).forEach(a => {
        const d = avisoDestino(a);
        const opt = { body: a.cuerpo || '', tag: d.tag, icon: ICON_URL, data: { url: `admin.html#${d.tab}${d.id ? '/' + d.id : ''}` } };
        try { reg ? reg.showNotification(a.titulo, opt) : new Notification(a.titulo, opt); } catch {}
      });
    }
  }
  // Tarjeta flotante dentro del panel
  function ping(a) {
    const box = $('[data-pings]'); if (!box) return;
    const el = document.createElement('div');
    const d = avisoDestino(a);
    el.className = 'ping ping--' + d.cls;
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="ping__ic">${d.icon}</span>
      <span class="ping__txt"><b>${esc(a.titulo)}</b><span>${esc(a.cuerpo || '')}</span></span>
      ${a.tipo === 'varios' ? '<button class="ping__go" data-ping-all>Ver todas</button>' : d.id || d.tab === 'reservas' ? `<button class="ping__go" data-aviso-go="${d.tab}" data-aviso-id="${esc(d.id)}">${d.ver}</button>` : ''}
      <button class="ping__x" data-ping-x aria-label="Cerrar">${IC.close}</button><i class="ping__bar"></i>`;
    box.prepend(el);
    while (box.children.length > 3) box.lastElementChild.remove();
    const quitar = () => { el.classList.add('is-out'); setTimeout(() => el.remove(), 320); };
    let t = setTimeout(quitar, 12000);
    el.addEventListener('pointerenter', () => { clearTimeout(t); el.classList.add('is-held'); });
    el.addEventListener('pointerleave', () => { el.classList.remove('is-held'); t = setTimeout(quitar, 5000); });
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-ping-all]')) { quitar(); goTab('avisos'); return; }
      const go = e.target.closest('[data-aviso-go]');
      if (go) { quitar(); irAviso(go); }
      else if (e.target.closest('[data-ping-x]')) quitar();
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

  /* ---------- Activar avisos en este dispositivo (Web Push) ---------- */
  const ICON_URL = 'icono-panel-192.png';
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const deviceName = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || isIOS ? 'iPad' : /Android/.test(u) ? 'Celular Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Computador Windows' : 'Este dispositivo'; };
  async function pushSub() {
    if (!pushSupported()) return null;
    const reg = await navigator.serviceWorker.getRegistration('admin.html');
    return reg ? reg.pushManager.getSubscription() : null;
  }
  const b64u = (s) => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const conTiempo = (ms, p) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('El servidor tardó demasiado (puede estar despertando). Intenta de nuevo en un minuto.')), ms))]);
  async function activarPush(onStep = () => {}) {
    if (!pushSupported()) throw new Error(isIOS && !isStandalone ? 'En iPhone primero agrega el panel a tu pantalla de inicio (abajo te explicamos cómo) y ábrelo desde ahí.' : 'Este navegador no permite avisos. Prueba con Chrome, Edge, Safari o Firefox actualizados.');
    onStep('Pidiendo permiso…');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error(perm === 'denied' ? 'Los avisos están bloqueados para esta página. Actívalos en los ajustes del navegador (ícono del candado junto a la dirección) y vuelve a intentar.' : 'No se activaron los avisos.');
    if (!SF.config.agentUrl) throw new Error('Falta la dirección del servidor (agentUrl en config.js).');
    onStep('Conectando con el servidor…');
    const reg = await navigator.serviceWorker.register('sw-admin.js', { scope: 'admin.html' });
    // El servidor gratuito se duerme: la primera respuesta puede llegar vacía mientras despierta.
    // Se reintenta varias veces antes de dar error.
    let j = {}, ultimo = '';
    for (let intento = 1; intento <= 5 && !j.clave; intento++) {
      if (intento > 1) { onStep(`Despertando el servidor… (intento ${intento} de 5)`); await new Promise(res => setTimeout(res, 6000)); }
      try {
        const r = await conTiempo(75000, fetch(`${SF.config.agentUrl}/avisos/clave`, { cache: 'no-store' }));
        const t = await r.text(); try { j = JSON.parse(t) || {}; } catch { j = {}; }
        if (!j.clave) ultimo = j.error || `respuesta ${r.status}`;
      } catch (e) { ultimo = e.message; }
    }
    if (!/^[A-Za-z0-9_-]{80,}$/.test(j.clave || '')) throw new Error(`No pudimos conectar con el servidor de avisos (${ultimo || 'sin respuesta'}). Espera un minuto y vuelve a tocar "Activar avisos".`);
    onStep('Registrando este dispositivo…');
    const key = b64u(j.clave);
    // Safari (iPhone) exige que el servicio de avisos ya esté ACTIVO antes de suscribirse
    if (!reg.active) {
      await new Promise((ok) => {
        const sw = reg.installing || reg.waiting; if (!sw) return ok();
        const t = setTimeout(ok, 10000);
        sw.addEventListener('statechange', () => { if (sw.state === 'activated') { clearTimeout(t); ok(); } });
      });
    }
    let sub = await reg.pushManager.getSubscription();
    // Si la suscripción vieja se hizo con otra llave, se cambia
    if (sub && sub.options?.applicationServerKey && new Uint8Array(sub.options.applicationServerKey).join() !== key.join()) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const s = sub.toJSON();
    await api('admin_push?on_conflict=endpoint', { method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal', body: { endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth, email: String(session.email || '').toLowerCase(), dispositivo: deviceName() } });
    return sub;
  }
  async function desactivarPush() {
    const sub = await pushSub(); if (!sub) return;
    try { await api(`admin_push?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, { method: 'DELETE', prefer: 'return=minimal' }); } catch {}
    await sub.unsubscribe();
  }
  async function probarPush() {
    const r = await conTiempo(75000, fetch(`${SF.config.agentUrl}/avisos/prueba`, { method: 'POST', headers: { Authorization: `Bearer ${await token()}` } }));
    const j = await r.json().catch(() => ({}));
    if (!j.sent) throw new Error(j.reason || 'No se pudo enviar la prueba.');
    return j;
  }

  /* ---------- Centro de avisos (campana) ---------- */
  const avisoFecha = (d) => { const t = new Date(d), hoy = day(new Date()); const k = Math.round((hoy - day(t)) / 864e5); return (k === 0 ? 'Hoy' : k === 1 ? 'Ayer' : fmtDay(t)) + ' · ' + t.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }); };
  /* A dónde lleva cada tipo de aviso (lo usan la campana, las tarjetas flotantes,
     la sección Notificaciones y los avisos del sistema) */
  function avisoDestino(a) {
    if (a.tipo === 'reserva_nueva') return { tab: 'reservas', id: a.reserva_id || '', cls: 'reserva', grupo: 'reservas', ver: 'Ver reserva', tag: 'reserva-' + (a.reserva_id || a.id), icon: IC.reservas };
    if (a.tipo === 'cliente_nuevo') return { tab: 'clientes', id: a.cliente_id || '', cls: 'cliente', grupo: 'clientes', ver: 'Ver cliente', tag: 'cliente-' + (a.cliente_id || a.id), icon: IC.persona };
    if (a.tipo === 'varios') return { tab: 'avisos', id: '', cls: 'pedido', grupo: 'todas', ver: 'Ver todas', tag: 'varios', icon: IC.campana };
    return { tab: 'compras', id: a.order_id || '', cls: a.tipo === 'pago_recibido' ? 'pago' : 'pedido', grupo: 'compras', ver: 'Ver compra', tag: 'pedido-' + (a.order_id || a.id), icon: a.tipo === 'pago_recibido' ? (IC.check || IC.compras) : IC.compras };
  }
  // Abrir lo que anuncia un aviso y marcar como leídos los avisos de eso mismo
  function irAviso(b) {
    const tab = b.dataset.avisoGo, id = b.dataset.avisoId || '';
    markRead(st.avisos.filter(a => { const d = avisoDestino(a); return d.tab === tab && (id ? d.id === id : String(a.id) === b.dataset.avisoN); }));
    if (tab === 'clientes' && id && !st.customers.some(c => c.id === id)) toast('Ese cliente ya no aparece en la lista (puede que haya borrado su cuenta).', true);
    goTab(tab, id ? { id } : {});
  }
  function avisosList(list = st.avisos.slice(0, 60), vacio = 'Todavía no hay avisos. Cuando alguien compre, reserve o se registre, aparecerá aquí al instante.') {
    if (!list.length) return `<p class="noti__empty">${vacio}</p>`;
    return `<ul class="noti__list">${list.map(a => { const d = avisoDestino(a); return `<li><button class="noti__item ${isRead(a) ? '' : 'is-new'} noti__item--${d.cls}" data-aviso-go="${d.tab}" data-aviso-id="${esc(d.id)}" data-aviso-n="${esc(String(a.id))}">
      <span class="noti__dot" aria-hidden="true"></span>
      <span class="noti__ic" aria-hidden="true">${d.icon}</span>
      <span class="noti__txt"><b>${esc(a.titulo)}</b><span>${esc(a.cuerpo || '')}</span><time>${avisoFecha(a.created_at)}</time></span>
      ${IC.flecha}
    </button></li>`; }).join('')}</ul>`;
  }

  /* ---------- Sección "Notificaciones": TODOS los avisos, con filtros ---------- */
  const NF = [['todas', 'Todas'], ['sinleer', 'Sin leer'], ['compras', 'Compras'], ['reservas', 'Reservas'], ['clientes', 'Clientes nuevos']];
  st.nf = 'todas';
  function avisosView() {
    const cuenta = (k) => k === 'todas' ? st.avisos.length : k === 'sinleer' ? st.avisos.filter(a => !isRead(a)).length : st.avisos.filter(a => avisoDestino(a).grupo === k).length;
    const lista = st.avisos.filter(a => st.nf === 'todas' ? true : st.nf === 'sinleer' ? !isRead(a) : avisoDestino(a).grupo === st.nf)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    // Agrupadas por día (más recientes primero)
    const dias = []; let cur = null;
    for (const a of lista) { const k = day(a.created_at).getTime(); if (!cur || cur.k !== k) dias.push(cur = { k, d: new Date(a.created_at), items: [] }); cur.items.push(a); }
    const hoy = day(new Date());
    const tituloDia = (g) => { const n = Math.round((hoy - g.k) / 864e5); return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : g.d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }); };
    return `
      <section class="avs">
        <div class="avs__head">
          <div><h2 class="avs__t">Todas las notificaciones</h2><p class="muted small">Compras, pagos en línea, prendas reservadas y clientes que se registran. Toca una para abrirla.</p></div>
          <div class="avs__acts"><button class="btn btn--sm btn--ghost" data-nf-read ${cuenta('sinleer') ? '' : 'disabled'}>Marcar todo como leído</button><button class="btn btn--sm" data-open-avisos>${IC.campana} Activar en este celular</button></div>
        </div>
        <div class="hc-chips avs__chips" role="tablist" aria-label="Filtrar notificaciones">${NF.map(([k, l]) => `<button class="chipbtn ${st.nf === k ? 'is-on' : ''}" data-nf="${k}" role="tab" aria-selected="${st.nf === k}">${l} <b>${cuenta(k)}</b></button>`).join('')}</div>
        ${st.avisosOk ? '' : '<p class="noti__warn">No se pudieron leer los avisos guardados en Supabase. Toca ↻ para reintentar; mientras tanto se muestran las compras recientes.</p>'}
        ${dias.length ? dias.map(g => `<section class="hc-day"><h3 class="hc-day__t"><span>${esc(tituloDia(g))}</span><small>${g.items.length} notificaci${g.items.length === 1 ? 'ón' : 'ones'}</small></h3>${avisosList(g.items)}</section>`).join('') : avisosList([], st.nf === 'sinleer' ? 'Estás al día: no hay notificaciones sin leer.' : 'No hay notificaciones de este tipo todavía.')}
      </section>`;
  }
  document.addEventListener('click', (e) => {
    if (st.tab !== 'avisos' || !e.target.closest('.avs')) return;
    const f = e.target.closest('[data-nf]'); if (f) { st.nf = f.dataset.nf; render(); return; }
    if (e.target.closest('[data-nf-read]')) { markRead(st.avisos); render(); return; }
    const it = e.target.closest('[data-aviso-go]'); if (it) irAviso(it);
  });
  async function deviceBox() {
    const sub = await pushSub().catch(() => null);
    const perm = 'Notification' in window ? Notification.permission : 'unsupported';
    const iosHint = isIOS && !isStandalone ? `<div class="noti__ios"><b>En iPhone o iPad</b><ol><li>Abre el panel en <b>Safari</b>.</li><li>Toca <b>Compartir</b> (el cuadro con la flecha) → <b>Agregar a inicio</b>.</li><li>Abre el panel desde el ícono nuevo y toca <b>Activar avisos</b>.</li></ol></div>` : '';
    const estado = sub ? `<span class="noti__state is-on"><i></i>Activados en este ${esc(deviceName().toLowerCase().startsWith('celular') ? 'celular' : 'dispositivo')}</span>`
      : perm === 'denied' ? '<span class="noti__state is-off"><i></i>Bloqueados en este navegador</span>'
      : '<span class="noti__state"><i></i>Apagados en este dispositivo</span>';
    return `<div class="noti__device">
      <div class="noti__devhead">${estado}<p>${sub ? 'Te llega un aviso con sonido apenas alguien compre, reserve una prenda o se registre, aunque el panel esté cerrado.' : perm === 'denied' ? 'Este navegador tiene bloqueados los avisos del panel. Para permitirlos toca el candado junto a la dirección de la página → <b>Notificaciones</b> → <b>Permitir</b>, y recarga el panel.' : 'Actívalos para que te llegue un aviso en el celular o computador apenas alguien compre, reserve una prenda o se registre, aunque el panel esté cerrado.'}</p></div>
      <div class="noti__btns">
        ${sub ? '<button class="btn btn--sm" data-push-test>Enviar prueba</button><button class="btn btn--sm btn--ghost" data-push-off>Desactivar</button>' : `<button class="btn btn--accent" data-push-on ${perm === 'denied' ? 'disabled' : ''}>${IC.campana} Activar avisos</button>`}
        <label class="noti__sound"><input type="checkbox" data-sound ${soundOn() ? 'checked' : ''}><span>Sonido en el panel</span></label>
      </div>
      <p class="noti__msg" data-push-msg aria-live="polite"></p>
      ${sub ? '' : iosHint}
      ${st.avisosOk ? '' : '<p class="noti__warn">Para que los avisos lleguen con el panel cerrado falta ejecutar <b>db/supabase-avisos.sql</b> en Supabase. Mientras tanto, el panel avisa cuando está abierto.</p>'}
    </div>`;
  }
  async function openAvisos() {
    if ($('.noti')) return;
    // Despierta el servidor mientras se lee la ventana (plan gratis de Render)
    if (SF.config.agentUrl) fetch(`${SF.config.agentUrl}/ping`).catch(() => {});
    const el = document.createElement('div'); el.className = 'noti';
    el.innerHTML = `<div class="noti__scrim" data-noti-close></div>
      <section class="noti__panel" role="dialog" aria-modal="true" aria-label="Notificaciones">
        <header class="noti__head"><h2>Notificaciones</h2><div><button class="linkbtn" data-read-all>Marcar todo como leído</button><button class="noti__close" data-noti-close aria-label="Cerrar">${IC.close}</button></div></header>
        <div data-device><div class="noti__device"><span class="spin"></span></div></div>
        <h3 class="noti__sub">Recientes</h3>
        <div data-avisos-list>${avisosList(st.avisos.slice(0, 25))}</div>
        <button class="btn btn--block noti__todas" data-ver-todas>${IC.campana} Ver todas las notificaciones</button>
      </section>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-open'));
    const close = () => { el.classList.remove('is-open'); removeEventListener('keydown', onKey); setTimeout(() => el.remove(), 300); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', onKey);
    const drawDevice = async () => { $('[data-device]', el).innerHTML = await deviceBox(); };
    drawDevice();
    el.addEventListener('change', (e) => { if (e.target.matches('[data-sound]')) { try { localStorage.setItem(SOUND_KEY, e.target.checked ? '1' : '0'); } catch {} if (e.target.checked) chime(); } });
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-noti-close]')) return close();
      if (e.target.closest('[data-read-all]')) return markRead(st.avisos);
      if (e.target.closest('[data-ver-todas]')) { close(); goTab('avisos'); return; }
      const it = e.target.closest('[data-aviso-go]');
      if (it) { close(); irAviso(it); return; }
      const msg = $('[data-push-msg]', el), b = e.target.closest('[data-push-on], [data-push-off], [data-push-test]');
      if (!b) return;
      b.disabled = true; msg.classList.remove('is-err');
      try {
        if (b.matches('[data-push-on]')) { await activarPush((t) => { msg.textContent = t; }); await drawDevice(); $('[data-push-msg]', el).textContent = 'Listo. Toca "Enviar prueba" para ver cómo llega.'; toast('Avisos activados en este dispositivo'); }
        else if (b.matches('[data-push-off]')) { await desactivarPush(); await drawDevice(); toast('Avisos desactivados en este dispositivo'); }
        else { msg.textContent = 'Enviando prueba…'; const j = await probarPush(); msg.textContent = `Prueba enviada a ${j.sent} dispositivo${j.sent === 1 ? '' : 's'}. Debe llegarte en unos segundos.`; }
      } catch (ex) { const m = $('[data-push-msg]', el); if (m) { m.textContent = ex.message; m.classList.add('is-err'); } b.disabled = false; }
    });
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
    <div class="sheet__panel sheet__panel--wide sheet__panel--log" role="dialog" aria-modal="true" aria-label="Movimientos de los clientes">
      <div class="sheet__head"><h2>Movimientos de los clientes</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
      <div class="sheet__body">
        <div class="logf">
          <input class="input logf__q" type="search" placeholder="Nombre, apodo, correo o celular…" data-lf="q">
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
        ${shown.length ? `<ol class="logc" aria-label="Movimientos">${shown.map((m, k) => {
          const dia = new Date(m.at).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
          const prev = k ? new Date(shown[k - 1].at).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
          return `${f.order !== 'name' && dia !== prev ? `<li class="logc__day">${esc(dia)}</li>` : ''}
          <li class="logc__item">
            <div class="logc__top">
              ${m.c ? `<button class="logc__name" data-log-customer="${esc(m.c.id)}">${esc(m.name)}</button>` : `<span class="logc__name">${esc(m.name)}</span>`}
              <time class="logc__time">${f.order === 'name' ? date(m.at) : new Date(m.at).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}</time>
            </div>
            <div class="logc__what"><span class="chip ${m.kind === 'cuenta' ? 'chip--active' : 'chip--draft'}">${m.kind === 'cuenta' ? 'Cuenta' : 'Tienda'}</span><span>${esc(m.label)}</span></div>
            ${m.detail ? `<div class="logc__detail">${m.detail}</div>` : ''}
            ${m.phone || m.email ? `<div class="logc__contact">${esc([m.phone ? fmtPhone(m.phone) : '', m.email].filter(Boolean).join(' · '))}</div>` : ''}
          </li>`; }).join('')}</ol>
        <div class="tbl-wrap logt-wrap"><table class="logt"><thead><tr><th>Fecha y hora</th><th>Cliente</th><th>Movimiento</th><th>Detalle</th></tr></thead><tbody>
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
    // En el celular no se abre el teclado solo (movía toda la ventana)
    if (matchMedia('(pointer: fine)').matches) setTimeout(() => $('[data-lf="q"]', el)?.focus(), 50);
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
      return `¡Hola ${n}! 👋 Te escribimos de SF Urban sobre tu pedido *${o.number}* (${(o.items || []).map(i => `${i.qty} × ${i.name}, talla ${i.size}${i.color ? `, color ${i.color}` : ''}`).join('; ')}). ${STATUS_LINE[o.status] || ''} Cualquier duda, responde este mensaje. ¡Gracias por tu compra! 🖤`;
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
      const oo = e.target.closest('[data-order-open]'); if (oo) { close(); openOrder(oo.dataset.orderOpen); }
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
          ${s.orders.length ? `<ul class="list list--click">${s.orders.map(o => `<li data-order-open="${esc(o.id)}" tabindex="0" role="button"><span><b>${esc(o.number)}</b> · ${units(o)} prenda${units(o) === 1 ? '' : 's'} <span class="muted small">${date(o.created_at)}</span>${o.discount ? ' <span class="chip chip--star">SF Club</span>' : ''}</span><span><span class="chip chip--o-${o.status}">${ORDER_STATUS[o.status]}</span> ${money(o.total)}</span></li>`).join('')}</ul>` : '<p class="muted small" style="margin:0">Aún no ha hecho pedidos.</p>'}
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
    if (t.dataset.goto) goTab(t.dataset.goto);
    else if (t.dataset.period) { st.period = t.dataset.period; render(); }
    else if (t.dataset.metric) { st.metric = t.dataset.metric; render(); }
    else if (t.matches('[data-table]')) { st.table = !st.table; render(); }
    else if (t.dataset.customer) openCustomer(t.dataset.customer);
    else if (t.dataset.ofilter) { st.orderFilter = t.dataset.ofilter; render(); }
  });
  app.addEventListener('click', (e) => { if (e.target.closest('[data-inactive]')) { st.onlyInactive = !st.onlyInactive; render(); } });

  /* ---------------- Inventario ---------------- */
  const stockTotal = (p) => Object.values(p.stock || {}).reduce((a, n) => a + (+n || 0), 0);
  const IC_LINK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';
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
          <div class="prow__acts">
            <button class="btn btn--sm btn--ghost" type="button" data-link="${esc(p.id)}" aria-label="Copiar enlace de ${esc(p.name)}" title="${esc(enlacePrenda(p))}">${IC_LINK} Copiar enlace</button>
            <button class="btn btn--sm" data-edit="${esc(p.id)}">Editar todo</button>
          </div>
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

  /* Enlace para compartir cada prenda: abre la tienda directo en su ficha
     (fotos, descripción, colores, tallas, Reservar y Añadir al carrito).
     Usa el código de la prenda (p-0005), que nunca cambia aunque le cambien el nombre. */
  function enlacePrenda(p) {
    const local = /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.pathname.includes('/herramientas/');
    const base = local ? 'https://sfurban.vercel.app/' : new URL('./', location.href).href;
    return `${base}producto.html?id=${encodeURIComponent(p.id)}`;
  }
  async function copiarEnlace(p, btn) {
    const url = enlacePrenda(p);
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch {
      // Respaldo para navegadores que no dejan usar el portapapeles
      const t = document.createElement('textarea'); t.value = url; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch {} t.remove();
    }
    if (!ok) { prompt('Copia este enlace:', url); return; }
    if (btn) { const html = btn.innerHTML; btn.innerHTML = `${IC_LINK} ¡Copiado!`; btn.classList.add('is-ok'); setTimeout(() => { btn.innerHTML = html; btn.classList.remove('is-ok'); }, 1800); }
    toast(p.status === 'active' ? 'Enlace copiado. Pégalo en WhatsApp, Instagram o donde quieras' : 'Enlace copiado, pero la prenda no está publicada: el cliente verá "Esta prenda aún no llega" hasta que la publiques', p.status !== 'active');
  }
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-link]'); if (!b) return;
    e.preventDefault();
    const p = st.products.find(x => x.id === b.dataset.link); if (p) copiarEnlace(p, b);
  });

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
      <div class="img img--enc">
        <img class="img__foto" src="${esc(SF.foto.limpia(u))}" alt="" loading="lazy" style="${SF.foto.estilo(u)}">
        ${i === 0 ? '<span class="img__first">Principal</span>' : ''}
        ${SF.foto.con(u, SF.foto.parse(u)) !== SF.foto.limpia(u) ? '<span class="img__enc" title="Tiene encuadre ajustado">Encuadre</span>' : ''}
        <div class="img__tools">
          <button type="button" data-img-first="${i}" title="Usar como principal" aria-label="Usar como principal" ${i === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg></button>
          <button type="button" data-img-enc="${i}" title="Ajustar encuadre (vista previa)" aria-label="Ajustar encuadre"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/></svg></button>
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
          <label class="field"><span>Nombre corto (se crea solo)</span><input class="input" name="slug" value="${esc(d.slug)}" placeholder="conjunto-track-burdeos"></label>
          <div class="field compartir">
            <span>Enlace para compartir</span>
            ${isNew
              ? '<p class="muted small" style="margin:0">Se crea solo al guardar la prenda. Luego lo copias desde aquí o con «Copiar enlace» en el inventario.</p>'
              : `<div class="compartir__fila"><input class="input" value="${esc(enlacePrenda(d))}" readonly data-link-input aria-label="Enlace de la prenda"><button type="button" class="btn btn--sm btn--accent" data-link="${esc(d.id)}">${IC_LINK} Copiar</button><a class="btn btn--sm btn--ghost" href="${esc(enlacePrenda(d))}" target="_blank" rel="noopener">Abrir</a></div>
                 <p class="muted small" style="margin:4px 0 0">Abre la tienda directo en esta prenda: fotos, descripción, colores, tallas, Reservar y Añadir al carrito.</p>`}
          </div>
          <div class="grid2">
            <label class="field"><span>Estado en la tienda</span><select class="select" name="status">${Object.entries(STATUS).map(([k, l]) => `<option value="${k}" ${d.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
            <label class="field"><span>Categoría</span><select class="select" name="category">${st.categories.map(c => `<option value="${esc(c.id)}" ${d.category === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label>
            <label class="field"><span>Precio (COP)</span><input class="input" name="price" type="number" min="0" step="100" inputmode="numeric" value="${d.price ?? ''}" placeholder="189900"></label>
            <label class="field"><span>Precio anterior (opcional, sale tachado)</span><input class="input" name="compare_at" type="number" min="0" step="100" inputmode="numeric" value="${d.compare_at ?? ''}"></label>
            <label class="field"><span>Drop / colección</span><input class="input" name="drop_name" value="${esc(d.drop_name)}" placeholder="Drop 01"></label>
            <label class="field"><span>Para</span><select class="select" name="gender">${[['unisex', 'Unisex'], ['mujer', 'Mujer'], ['hombre', 'Hombre']].map(([k, l]) => `<option value="${k}" ${d.gender === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          </div>
          <label class="field"><span>Descripción</span><textarea class="textarea" name="description" placeholder="Tela, corte, cómo queda…">${esc(d.description)}</textarea></label>
          <label class="field"><span>Material y cuidado <span class="muted small">(opcional · vacío = no se muestra en la tienda)</span></span><textarea class="textarea" name="cuidado" maxlength="1000" placeholder="Ej. 95 % algodón, 5 % elastano. Lavar a mano en agua fría, no usar secadora.">${esc(d.cuidado || '')}</textarea></label>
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
      d.cuidado = f.cuidado.value.trim();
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
      if (t.closest('[data-img-enc]')) {
        const i = +t.closest('[data-img-enc]').dataset.imgEnc;
        const res = await encuadrar(d.images[i]);
        if (res && res !== d.images[i]) { d.images[i] = res; redraw('[data-imgs]', imgs()); toast('Encuadre listo. Guarda los cambios para verlo en la tienda'); }
        return;
      }
      if (t.closest('[data-img-crop]')) {
        if (busy) return toast('Espera a que termine la subida', true);
        const i = +t.closest('[data-img-crop]').dataset.imgCrop;
        const res = await cropImage(SF.foto.limpia(d.images[i]), { title: 'Recortar o ajustar', allowOriginal: false });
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
      if (t.closest('[data-link]') && orig) { e.preventDefault(); copiarEnlace(orig, t.closest('[data-link]')); }
      if (t.closest('[data-link-input]')) t.closest('[data-link-input]').select();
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
        price: d.price, compare_at: d.compare_at, description: d.description, cuidado: d.cuidado || '', badges: d.badges, colors: d.colors.filter(c => c.name),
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

  /* =========================================================
     HISTORIAL DE COMPRAS: cada compra con toda la información del cliente
     ========================================================= */
  const CF_ESTADOS = [
    ['todas', 'Todas', () => true],
    ['por_cobrar', 'Por cobrar', (o) => o.status === 'pending_payment'],
    ['por_enviar', 'Por enviar', (o) => o.status === 'paid' && !trackingOf(o)],
    ['enviadas', 'Enviadas', (o) => o.status === 'shipped'],
    ['entregadas', 'Entregadas', (o) => o.status === 'delivered'],
    ['canceladas', 'Canceladas', (o) => ['cancelled', 'refunded'].includes(o.status)],
  ];
  const STEPS = [['pending_payment', 'Reservado'], ['paid', 'Pagado'], ['shipped', 'Enviado'], ['delivered', 'Entregado']];
  const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join('') || '?';
  const prodImg = (id) => st.products.find(p => p.id === id)?.images?.[0] || '';
  const hora = (d) => new Date(d).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  const diaLargo = (d) => { const t = day(d), k = Math.round((day(new Date()) - t) / 864e5); return k === 0 ? 'Hoy' : k === 1 ? 'Ayer' : new Date(d).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }); };
  const stateChip = (o) => { const [, txt, tone] = PAY_STATE[o.status] || ['', o.status, '']; const env = o.status === 'paid' && !trackingOf(o); return `<span class="paystate paystate--${tone}">${esc(env ? 'Pagado · por enviar' : txt)}</span>`; };
  const ordersOf = (o) => {
    const c = o.customer || {}, tel = String(c.phone || '').replace(/\D/g, '').slice(-10);
    return st.orders.filter(x => x.id !== o.id && ((o.user_id && x.user_id === o.user_id) || (c.email && x.customer?.email === c.email) || (tel.length === 10 && String(x.customer?.phone || '').replace(/\D/g, '').endsWith(tel))));
  };

  function filteredOrders() {
    const f = st.cf, q = f.q.trim().toLowerCase(), qd = f.q.replace(/\D/g, '');
    const est = (CF_ESTADOS.find(e => e[0] === f.estado) || CF_ESTADOS[0])[2];
    const from = f.from ? new Date(f.from + 'T00:00:00') : null, to = f.to ? new Date(f.to + 'T23:59:59') : null;
    return st.orders.filter(o => {
      const t = new Date(o.created_at);
      if ((from && t < from) || (to && t > to) || !est(o)) return false;
      if (f.method !== 'todos' && (f.method === 'ninguno' ? o.payment_method : o.payment_method !== f.method)) return false;
      if (!q) return true;
      const c = o.customer || {};
      return [o.number, c.name, c.email, o.address?.city, o.address?.region, ...(o.items || []).map(i => i.name)].join(' ').toLowerCase().includes(q) || (qd.length >= 3 && String(c.phone || '').replace(/\D/g, '').includes(qd));
    });
  }

  function compras() {
    if (!st.orders.length) return `<div class="empty">Aún no hay compras. Cuando alguien compre en la tienda, aparecerá aquí al instante${st.avisosOk ? ' y te llegará un aviso' : ''}.</div>`;
    const hoy = day(new Date()), semana = Date.now() - 7 * 864e5;
    const deHoy = st.orders.filter(o => new Date(o.created_at) >= hoy && !['cancelled', 'refunded'].includes(o.status));
    const sem = st.orders.filter(o => new Date(o.created_at) >= semana && !['cancelled', 'refunded'].includes(o.status));
    const cobrar = st.orders.filter(o => o.status === 'pending_payment'), enviar = st.orders.filter(o => o.status === 'paid' && !trackingOf(o));
    const sum = (a) => a.reduce((s, o) => s + (+o.total || 0), 0);
    const list = filteredOrders(), seen = st._seenBefore;
    // Agrupadas por día
    const grupos = [];
    list.forEach(o => { const k = day(o.created_at).getTime(); const g = grupos[grupos.length - 1]; if (g && g.k === k) g.o.push(o); else grupos.push({ k, o: [o] }); });
    return `
    <div class="kpis kpis--4">
      ${kpi('Hoy', money(sum(deHoy)), `${deHoy.length} compra${deHoy.length === 1 ? '' : 's'}`)}
      ${kpi('Últimos 7 días', money(sum(sem)), `${sem.length} compra${sem.length === 1 ? '' : 's'}`)}
      ${kpi('Por cobrar', money(sum(cobrar)), `${cobrar.length} reservado${cobrar.length === 1 ? '' : 's'}`, cobrar.length ? 'kpi--warn' : '')}
      ${kpi('Por enviar', enviar.length, enviar.length ? 'pagados sin guía' : 'todo enviado', enviar.length ? 'kpi--warn' : '')}
    </div>
    <div class="hc-tools">
      <div class="hc-search">${IC.buscar}<input class="input" type="search" data-cf="q" value="${esc(st.cf.q)}" placeholder="Buscar por nombre, celular, correo, ciudad, prenda o número…" aria-label="Buscar compras"></div>
      <div class="hc-chips" role="tablist" aria-label="Filtrar por estado">${CF_ESTADOS.map(([k, l, fn]) => `<button class="chipbtn ${st.cf.estado === k ? 'is-on' : ''}" data-cfe="${k}" role="tab" aria-selected="${st.cf.estado === k}">${l} <span>${st.orders.filter(fn).length}</span></button>`).join('')}</div>
      <details class="hc-more" ${st.cf.from || st.cf.to || st.cf.method !== 'todos' ? 'open' : ''}>
        <summary>Más filtros</summary>
        <div class="hc-more__grid">
          <label class="field"><span>Desde</span><input class="input" type="date" data-cf="from" value="${esc(st.cf.from)}"></label>
          <label class="field"><span>Hasta</span><input class="input" type="date" data-cf="to" value="${esc(st.cf.to)}"></label>
          <label class="field"><span>Método de pago</span><select class="select" data-cf="method"><option value="todos">Todos</option>${(SF.PAY_METHODS || []).map(m => `<option value="${m.id}" ${st.cf.method === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}<option value="ninguno" ${st.cf.method === 'ninguno' ? 'selected' : ''}>Sin elegir</option></select></label>
          <div class="field"><span>&nbsp;</span><button class="btn btn--sm" data-buy-csv>${IC.descarga} Descargar CSV (${list.length})</button></div>
        </div>
      </details>
    </div>
    ${list.length ? `<div class="hc-list">${grupos.map(g => `
      <section class="hc-day">
        <h3 class="hc-day__t"><span>${esc(diaLargo(g.k))}</span><small>${g.o.length} compra${g.o.length === 1 ? '' : 's'} · ${money(sum(g.o.filter(o => !['cancelled', 'refunded'].includes(o.status))))}</small></h3>
        ${g.o.map(o => {
          const c = o.customer || {}, n = units(o), nueva = seen && isNewSince(o, seen), img = prodImg(o.items?.[0]?.productId);
          return `<button class="hc-row ${nueva ? 'is-new' : ''} hc-row--${o.status}" data-order="${esc(o.id)}">
            <span class="hc-av">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : esc(initials(c.name))}${n > 1 ? `<i>${n}</i>` : ''}</span>
            <span class="hc-main"><b>${esc(c.name || 'Cliente')}${nueva ? '<em class="hc-new">Nueva</em>' : ''}</b>
              <span>${esc(o.number)} · ${(o.items || []).map(i => esc(i.name) + ' (' + esc(i.size) + (i.color ? ' · ' + esc(i.color) : '') + ')').join(', ')}</span>
              <span class="hc-meta">${esc(payLabel(o.payment_method))}${o.address?.city ? ' · ' + esc(o.address.city) : ''}${o.user_id ? '' : ' · sin cuenta'}</span></span>
            <span class="hc-side"><b>${money(o.total)}</b>${stateChip(o)}<time>${hora(o.created_at)}</time></span>
          </button>`;
        }).join('')}
      </section>`).join('')}</div>` : '<div class="empty">No hay compras con esos filtros.</div>'}`;
  }
  app.addEventListener('input', (e) => {
    const k = e.target.dataset?.cf; if (!k || e.target.closest('.sheet')) return;
    st.cf[k] = e.target.value; render();
  });
  app.addEventListener('click', (e) => {
    if (e.target.closest('.sheet')) return;
    const ch = e.target.closest('[data-cfe]'); if (ch) { st.cf.estado = ch.dataset.cfe; render(); return; }
    const row = e.target.closest('[data-order]'); if (row) { openOrder(row.dataset.order); return; }
    if (e.target.closest('[data-buy-csv]')) downloadOrdersCsv(filteredOrders());
  });

  /* =========================================================
     RESERVAS ("Apartar prenda" en la tienda)
     Las prendas se hacen sobre pedido: cada reserva dice qué encargar al proveedor
     (prenda, talla, color, cantidad y detalles) y a quién escribirle.
     Tabla `reservas` (db/supabase-reservas.sql).
     ========================================================= */
  // La reserva se completa con el PAGO del cliente: solo después se encarga al proveedor
  // El cliente PAGA al reservar (Wompi). 'nueva' = intentó reservar pero no completó el pago: no es una reserva.
  const RES_ESTADOS = [['nueva', 'Sin pagar'], ['pagada', 'Pagada'], ['encargada', 'Encargada al proveedor'], ['lista', 'Lista para entregar'], ['entregada', 'Entregada']];
  const RES_LABEL = { nueva: 'Sin pagar', pagada: 'Pagada', encargada: 'Encargada', lista: 'Lista', entregada: 'Entregada', cancelada: 'Cancelada' };
  const RES_TONE = { nueva: 'muted', pagada: 'ok', encargada: 'info', lista: 'ok', entregada: 'ok', cancelada: 'muted' };
  const RF_ESTADOS = [
    ['activas', 'Pendientes', (r) => ['pagada', 'encargada', 'lista'].includes(r.estado)],
    ['pagada', 'Por encargar', (r) => r.estado === 'pagada'],
    ['encargada', 'Encargadas', (r) => r.estado === 'encargada'],
    ['lista', 'Listas', (r) => r.estado === 'lista'],
    ['entregada', 'Entregadas', (r) => r.estado === 'entregada'],
    ['cancelada', 'Canceladas', (r) => r.estado === 'cancelada'],
    ['nueva', 'Sin pagar', (r) => r.estado === 'nueva'],
    ['todas', 'Todas', () => true],
  ];
  const resTotal = (r) => r.total || (r.precio || 0) * (r.cantidad || 1);
  async function loadReservas() {
    try { st.reservas = await api('reservas?select=*&order=created_at.desc&limit=1000'); st.reservasOk = true; }
    catch { st.reservas = []; st.reservasOk = false; }
    updateResBadge();
  }
  function updateResBadge() {
    // Lo que requiere acción: encargar al proveedor las reservas PAGADAS
    const n = st.reservas.filter(r => r.estado === 'pagada').length;
    $$('[data-res-badge]').forEach(b => { b.textContent = n > 99 ? '99+' : n; b.hidden = !n; });
  }
  const resChip = (r) => `<span class="paystate paystate--${RES_TONE[r.estado] || ''}">${esc(RES_LABEL[r.estado] || r.estado)}</span>`;
  const resDetalle = (r) => [r.talla && 'Talla ' + r.talla, r.color && 'Color ' + r.color, r.cantidad > 1 && r.cantidad + ' unidades'].filter(Boolean).join(' · ');
  const resFoto = (r) => r.foto || prodImg(r.product_id);
  // Mensaje para el cliente por WhatsApp (lo pueden editar antes de enviarlo)
  const resMensaje = (r) => {
    const n = (r.nombre || '').split(' ')[0];
    const det = [r.talla && `talla ${r.talla}`, r.color && `color ${r.color}`, r.cantidad > 1 && `${r.cantidad} unidades`].filter(Boolean).join(', ');
    const base = `Hola${n ? ' ' + n : ''} 👋 Te escribimos de SF Urban por tu reserva ${r.numero}: *${r.producto}*${det ? ` (${det})` : ''}.`;
    return {
      nueva: `${base} Vimos que el pago en línea no se completó, así que la prenda todavía no está reservada. Si la quieres, puedes pagarla desde tu perfil en la tienda (Reservas → Pagar ahora)${resTotal(r) ? `: *${money(resTotal(r))}*` : ''}. ¿Te ayudamos con algo?`,
      pagada: `${base} ¡Recibimos tu pago, gracias! Tu reserva quedó confirmada y ya la estamos encargando. Llega en 6 a 7 días hábiles.`,
      encargada: `${base} Ya la encargamos al proveedor. Te avisamos apenas salga hacia ti.`,
      lista: `${base} ¡Ya está lista! Coordinemos la entrega.`,
      entregada: `${base} ¡Gracias por tu compra! Esperamos que la disfrutes.`,
      cancelada: `${base}`,
    }[r.estado] || base;
  };
  function filteredReservas() {
    const q = st.rf.q.trim().toLowerCase(), qd = st.rf.q.replace(/\D/g, '');
    const est = (RF_ESTADOS.find(e => e[0] === st.rf.estado) || RF_ESTADOS[0])[2];
    return st.reservas.filter(r => est(r) && (!q || [r.numero, r.nombre, r.email, r.producto, r.talla, r.color, r.nota].join(' ').toLowerCase().includes(q) || (qd.length >= 3 && String(r.telefono || '').includes(qd))));
  }
  function reservasView() {
    if (!st.reservasOk) return `<div class="empty">Falta activar las reservas: ejecuta <code>db/supabase-reservas.sql</code> en Supabase.</div>`;
    if (!st.reservas.length) return `<div class="empty">Aún no hay reservas. Cuando un cliente toque <b>Reservar</b> en la tienda, aparecerá aquí con la talla, el color y sus datos${st.avisosOk ? ', y te llegará un aviso' : ''}.</div>`;
    const cuenta = (e) => st.reservas.filter(r => r.estado === e).length;
    const unidades = (e) => st.reservas.filter(r => r.estado === e).reduce((s, r) => s + (+r.cantidad || 1), 0);
    const list = filteredReservas();
    const grupos = [];
    list.forEach(r => { const k = day(r.created_at).getTime(); const g = grupos[grupos.length - 1]; if (g && g.k === k) g.r.push(r); else grupos.push({ k, r: [r] }); });
    return `
    <div class="kpis kpis--4">
      ${kpi('Por encargar', cuenta('pagada'), `${unidades('pagada')} prenda${unidades('pagada') === 1 ? '' : 's'} ya pagada${unidades('pagada') === 1 ? '' : 's'}`, cuenta('pagada') ? 'kpi--warn' : '')}
      ${kpi('Encargadas', cuenta('encargada'), 'esperando al proveedor')}
      ${kpi('Listas', cuenta('lista'), 'por entregar')}
      ${kpi('Sin pagar', cuenta('nueva'), 'no quedaron reservadas')}
    </div>
    <div class="hc-tools">
      <div class="hc-search">${IC.buscar}<input class="input" type="search" data-rf="q" value="${esc(st.rf.q)}" placeholder="Buscar por nombre, celular, prenda, color, talla o número…" aria-label="Buscar reservas"></div>
      <div class="hc-chips" role="tablist" aria-label="Filtrar reservas">${RF_ESTADOS.map(([k, l, fn]) => `<button class="chipbtn ${st.rf.estado === k ? 'is-on' : ''}" data-rfe="${k}" role="tab" aria-selected="${st.rf.estado === k}">${l} <span>${st.reservas.filter(fn).length}</span></button>`).join('')}</div>
    </div>
    ${list.length ? `<div class="hc-list">${grupos.map(g => `
      <section class="hc-day">
        <h3 class="hc-day__t"><span>${esc(diaLargo(g.k))}</span><small>${g.r.length} reserva${g.r.length === 1 ? '' : 's'}</small></h3>
        ${g.r.map(r => { const img = resFoto(r); return `<button class="hc-row ${r.estado === 'pagada' ? 'is-new' : ''} ${r.estado === 'nueva' ? 'res-row--off' : ''} res-row" data-res="${esc(r.id)}">
            <span class="hc-av">${img ? `<img src="${esc(SF.foto?.limpia ? SF.foto.limpia(img) : img)}" alt="" loading="lazy">` : esc(initials(r.nombre))}${r.cantidad > 1 ? `<i>${r.cantidad}</i>` : ''}</span>
            <span class="hc-main"><b>${esc(r.producto)}${r.estado === 'nueva' ? '<em class="hc-new">No pagó</em>' : r.estado === 'pagada' ? '<em class="hc-new hc-new--ok">Por encargar</em>' : ''}</b>
              <span class="res-tags">${r.talla ? `<span class="res-tag">Talla <b>${esc(r.talla)}</b></span>` : ''}${r.color ? `<span class="od-color">Color: <b>${esc(r.color)}</b></span>` : ''}${r.cantidad > 1 ? `<span class="res-tag"><b>${r.cantidad}</b> unidades</span>` : ''}</span>
              <span class="hc-meta">${esc(r.nombre || 'Cliente')} · ${esc(fmtPhone(r.telefono))} · ${esc(r.numero)}${r.nota ? ' · “' + esc(r.nota.length > 60 ? r.nota.slice(0, 60) + '…' : r.nota) + '”' : ''}</span></span>
            <span class="hc-side"><b>${resTotal(r) ? money(resTotal(r)) : ''}</b>${resChip(r)}<time>${hora(r.created_at)}</time></span>
          </button>`; }).join('')}
      </section>`).join('')}</div>` : '<div class="empty">No hay reservas con esos filtros.</div>'}`;
  }
  app.addEventListener('input', (e) => {
    const k = e.target.dataset?.rf; if (!k || e.target.closest('.sheet')) return;
    st.rf[k] = e.target.value; render();
  });
  app.addEventListener('click', (e) => {
    if (e.target.closest('.sheet')) return;
    const ch = e.target.closest('[data-rfe]'); if (ch) { st.rf.estado = ch.dataset.rfe; render(); return; }
    const row = e.target.closest('[data-res]'); if (row) openReserva(row.dataset.res);
  });

  async function openReserva(id) {
    let r = st.reservas.find(x => x.id === id);
    if (!r) { try { [r] = await api(`reservas?select=*&id=eq.${encodeURIComponent(id)}`); } catch {} if (!r) return toast('No encontramos esa reserva.', true); st.reservas.unshift(r); }
    $('.sheet--order')?.remove();
    markRead(st.avisos.filter(a => a.reserva_id === r.id));
    const el = document.createElement('div'); el.className = 'sheet sheet--order';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape' && !$('.ask')) close(); };
    const close = () => { el.classList.add('is-out'); setTimeout(() => { el.remove(); if (!$('.sheet')) document.body.style.overflow = ''; }, 260); removeEventListener('keydown', onKey); if (fromHash().id) history.replaceState(null, '', '#' + st.tab); };
    addEventListener('keydown', onKey);
    history.replaceState(null, '', '#reservas/' + r.id);
    const guardar = async (patch, msg) => {
      try {
        const [n] = await api(`reservas?id=eq.${encodeURIComponent(r.id)}`, { method: 'PATCH', body: { ...patch, updated_at: new Date().toISOString() }, prefer: 'return=representation' });
        Object.assign(r, n || patch); updateResBadge(); draw(); render(); toast(msg);
      } catch (ex) { toast(ex.message, true); }
    };
    const draw = () => {
      const wa = waNumber(r.telefono), img = resFoto(r), cu = r.user_id ? st.customers.find(x => x.id === r.user_id) : null;
      const idx = RES_ESTADOS.findIndex(x => x[0] === r.estado), cancelada = r.estado === 'cancelada';
      const encargo = `${r.producto}\n${resDetalle(r) || '—'}${r.nota ? `\nDetalles del cliente: ${r.nota}` : ''}`;
      el.innerHTML = `
      <div class="sheet__panel sheet__panel--wide" role="dialog" aria-modal="true" aria-label="Reserva ${esc(r.numero)}">
        <div class="sheet__head"><h2>Reserva ${esc(r.numero)}</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
        <div class="sheet__body od">
          <section class="od-hero">
            <div><span class="od-hero__k">${esc(date(r.created_at))}</span><b class="od-hero__total">${resTotal(r) ? money(resTotal(r)) : esc(r.producto)}</b>
              <div class="od-hero__chips">${resChip(r)}<span class="paymethod">Sobre pedido</span></div></div>
            <div class="od-hero__acts">
              ${wa ? `<a class="btn btn--wa" href="https://api.whatsapp.com/send?phone=${wa}&text=${encodeURIComponent(resMensaje(r))}" target="_blank" rel="noopener">${IC.chat} Escribir al cliente</a>` : ''}
              <button class="btn btn--ghost" data-res-copy>${IC.copiar} Copiar encargo</button>
            </div>
          </section>

          ${cancelada ? `<p class="od-anulada">Esta reserva está <b>cancelada</b>. <button class="linkbtn" data-res-set="nueva">Volver a "Sin pagar"</button></p>` : `
          <ol class="od-steps" aria-label="Estado de la reserva">
            ${RES_ESTADOS.map(([k, l], i) => `<li class="${i < idx ? 'is-done' : i === idx ? 'is-now' : ''}"><button data-res-set="${k}" ${i === idx ? 'aria-current="step" disabled' : ''}><i>${i < idx ? '✓' : i + 1}</i><span>${l}</span></button></li>`).join('')}
          </ol>
          <p class="muted small od-hint">Toca un paso para cambiar el estado: al cliente le llega un aviso y lo ve en su perfil. <b>Encargada</b>: ya la pediste al proveedor (3 a 4 días hábiles). <b>Lista</b>: ya la tienes para enviar o entregar.</p>
          ${r.estado === 'nueva' ? `<p class="od-pago"><b>El cliente no completó el pago</b>${r.payment_info?.status && r.payment_info.status !== 'STARTED' ? ` (Wompi: ${esc(r.payment_info.status)})` : ''}, así que <b>la prenda no quedó reservada</b>. No hay que encargarla. Si te pagó por otro medio, toca <b>Pagada</b>.</p>` : r.pagada_at ? `<p class="od-pago od-pago--ok"><b>Pagada</b> el ${esc(date(r.pagada_at))}${r.payment_info?.provider === 'wompi' && r.payment_info?.status === 'APPROVED' ? ` con Wompi${r.payment_info.method_type ? ' (' + esc(r.payment_info.method_type) + ')' : ''}` : ''}.</p>` : ''}
          ${(() => { const v = Object.entries(r.avisos_cliente || {}); if (!v.length) return ''; const txt = (m) => [m.correo === 'enviado' && 'correo', m.whatsapp === 'enviado' && 'WhatsApp'].filter(Boolean).join(' y ') || 'solo en su perfil'; return `<p class="muted small" style="margin:0">Avisos al cliente: ${v.map(([k, m]) => `${esc(RES_LABEL[k] || k)} → ${txt(m)}`).join(' · ')}</p>`; })()}`}

          <section class="group od-items">
            <h3>Qué encargar</h3>
            <ul><li>
              <span class="od-thumb">${img ? `<img src="${esc(SF.foto?.limpia ? SF.foto.limpia(img) : img)}" alt="" loading="lazy">` : ''}</span>
              <span class="od-item"><b>${esc(r.producto)}</b><small>${r.talla ? 'Talla ' + esc(r.talla) + ' · ' : ''}${esc(r.cantidad || 1)} × ${r.precio ? money(r.precio) : '—'}</small>${r.color ? `<span class="od-color">Color: <b>${esc(r.color)}</b></span>` : ''}</span>
              <b>${r.precio ? money(r.precio * (r.cantidad || 1)) : ''}</b></li></ul>
            ${r.total ? `<p class="muted small" style="margin:0">Envío: ${r.envio ? money(r.envio) : 'gratis'} · Total pagado: <b>${money(r.total)}</b></p>` : ''}
            ${r.direccion?.line1 || r.direccion?.city ? `<p class="od-note"><b>Entregar en:</b> ${esc([r.direccion.line1, r.direccion.line2, r.direccion.city, r.direccion.region].filter(Boolean).join(', '))}</p>` : ''}
            ${r.nota ? `<p class="od-note"><b>Detalles del cliente:</b> ${esc(r.nota)}</p>` : '<p class="muted small" style="margin:0">El cliente no escribió detalles.</p>'}
          </section>

          <div class="od-grid">
            <section class="group od-client">
              <h3>Cliente</h3>
              <div class="od-person">
                <span class="od-person__av">${cu?.avatar_url ? `<img src="${esc(cu.avatar_url)}" alt="">` : esc(initials(r.nombre))}</span>
                <div><b>${esc(r.nombre || 'Cliente')}</b><span class="muted small">${cu ? `Cliente desde ${new Date(cu.created_at).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}` : 'Con cuenta en la tienda'}</span></div>
              </div>
              <ul class="od-contact">
                <li>${IC.tel}<a href="tel:+${esc(r.telefono)}">${esc(fmtPhone(r.telefono))}</a></li>
                <li>${IC.correo}${r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : '<span class="muted">Sin correo</span>'}</li>
              </ul>
              ${cu ? `<button class="btn btn--sm" data-customer-open="${esc(cu.id)}">Ver ficha completa del cliente ${IC.flecha}</button>` : ''}
            </section>
            <section class="group">
              <h3>Notas internas</h3>
              <textarea class="textarea" data-res-nota maxlength="500" placeholder="Ej. Pedida al proveedor el 12/12, llega el 16/12. Pagó por Nequi.">${esc(r.nota_admin || '')}</textarea>
              <div class="od-row"><button class="btn btn--sm" data-res-nota-save>Guardar nota</button>${cancelada ? '' : '<button class="btn btn--sm btn--ghost" data-res-set="cancelada">Cancelar reserva</button>'}</div>
              <p class="muted small" style="margin:0">Solo la ven ustedes en el panel.</p>
            </section>
          </div>
        </div>
      </div>`;
      $('[data-res-copy]', el).onclick = () => { navigator.clipboard?.writeText(`${encargo}\nCliente: ${r.nombre || ''} · ${fmtPhone(r.telefono)}\nReserva ${r.numero}`).then(() => toast('Encargo copiado'), () => toast('No se pudo copiar', true)); };
    };
    draw();
    requestAnimationFrame(() => el.classList.add('is-in'));   // sin esto la ficha queda invisible
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-close]') || e.target === el) return close();
      const s = e.target.closest('[data-res-set]');
      if (s) {
        const k = s.dataset.resSet;
        if (k === 'cancelada' && !confirm('¿Cancelar esta reserva? Puedes volver a activarla después.')) return;
        if (k === 'pagada' && r.estado === 'nueva' && !(await ask(`El pago en línea no se completó.\n\n¿${r.nombre || 'El cliente'} te pagó ${resTotal(r) ? money(resTotal(r)) + ' ' : ''}por otro medio? La reserva quedará pagada y se le avisa.`, 'Sí, ya pagó'))) return;
        if (['encargada', 'lista', 'entregada'].includes(k) && r.estado === 'nueva' && !(await ask('Esta reserva NO está pagada: la prenda no quedó reservada.\n\n¿Seguir de todas formas?', 'Seguir'))) return;
        await guardar({ estado: k }, k === 'cancelada' ? 'Reserva cancelada' : `Reserva: ${RES_LABEL[k]} · le avisamos al cliente`);
        // El aviso automático sale por correo (y por WhatsApp cuando Meta lo habilite).
        // Mientras tanto, un toque abre WhatsApp con el mensaje del nuevo estado ya escrito.
        const wa = waNumber(r.telefono);
        if (wa && r.estado === k && k !== 'nueva' && await ask(`¿Enviarle también el mensaje por WhatsApp?\n\n"${resMensaje(r).slice(0, 220)}${resMensaje(r).length > 220 ? '…' : ''}"`, 'Abrir WhatsApp'))
          window.open(`https://api.whatsapp.com/send?phone=${wa}&text=${encodeURIComponent(resMensaje(r))}`, '_blank', 'noopener');
        return;
      }
      if (e.target.closest('[data-res-nota-save]')) return guardar({ nota_admin: $('[data-res-nota]', el).value.trim() || null }, 'Nota guardada');
      const cu = e.target.closest('[data-customer-open]'); if (cu && typeof openCustomer === 'function') { close(); openCustomer(cu.dataset.customerOpen); }
    });
  }

  /* ---------- Ficha de una compra ---------- */
  async function openOrder(id) {
    let o = st.orders.find(x => x.id === id);
    if (!o) { try { [o] = await api(`orders?select=*&id=eq.${encodeURIComponent(id)}`); } catch {} if (!o) return toast('No encontramos esa compra (puede estar oculta por "Restablecer").', true); }
    $('.sheet--order')?.remove();
    markRead(st.avisos.filter(a => a.order_id === o.id));
    const el = document.createElement('div'); el.className = 'sheet sheet--order';
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.classList.add('is-out'); setTimeout(() => { el.remove(); if (!$('.sheet')) document.body.style.overflow = ''; }, 260); removeEventListener('keydown', onKey); if (fromHash().id) history.replaceState(null, '', '#' + st.tab); };
    const onKey = (e) => { if (e.key === 'Escape' && !$('.sheet:not(.sheet--order)') && !$('.ask')) close(); };
    addEventListener('keydown', onKey);
    history.replaceState(null, '', '#compras/' + o.id);
    let hist = null;
    const draw = () => {
      const c = o.customer || {}, a = o.address || {}, wa = waNumber(c.phone);
      const cu = o.user_id ? st.customers.find(x => x.id === o.user_id) : null;
      const s = cu ? customerStats(cu) : null, otras = ordersOf(o);
      const idx = STEPS.findIndex(x => x[0] === o.status), anulada = ['cancelled', 'refunded'].includes(o.status);
      const dir = [a.line1, a.line2].filter(Boolean).join(', '), lugar = [a.city, a.region].filter(Boolean).join(', ');
      const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([a.line1, a.city, a.region, 'Colombia'].filter(Boolean).join(', '))}`;
      el.innerHTML = `
      <div class="sheet__panel sheet__panel--wide" role="dialog" aria-modal="true" aria-label="Compra ${esc(o.number)}">
        <div class="sheet__head"><h2>Compra ${esc(o.number)}</h2><button class="btn btn--sm btn--ghost" data-close>Cerrar</button></div>
        <div class="sheet__body od">
          <section class="od-hero">
            <div><span class="od-hero__k">${esc(date(o.created_at))}</span><b class="od-hero__total">${money(o.total)}</b>
              <div class="od-hero__chips">${stateChip(o)}<span class="paymethod">${esc(payLabel(o.payment_method))}</span>${o.discount ? '<span class="chip chip--star">SF Club</span>' : ''}</div></div>
            <div class="od-hero__acts">
              ${wa ? `<a class="btn btn--wa" href="https://api.whatsapp.com/send?phone=${wa}&text=${encodeURIComponent(orderClientMessage(o))}" target="_blank" rel="noopener">${IC.chat} Escribir al cliente</a>` : ''}
              <button class="btn btn--ghost" data-copy-buy>${IC.copiar} Copiar datos</button>
            </div>
          </section>

          ${anulada ? `<p class="od-anulada">Esta compra está <b>${esc(ORDER_STATUS[o.status])}</b>. <button class="linkbtn" data-set="pending_payment">Volver a "Reservado"</button></p>` : `
          <ol class="od-steps" aria-label="Estado de la compra">
            ${STEPS.map(([k, l], i) => `<li class="${i < idx ? 'is-done' : i === idx ? 'is-now' : ''}"><button data-set="${k}" ${i === idx ? 'aria-current="step" disabled' : ''}><i>${i < idx ? '✓' : i + 1}</i><span>${l}</span></button></li>`).join('')}
          </ol>
          <p class="muted small od-hint">Toca un paso para cambiar el estado. Al marcar <b>Pagado</b> las prendas se descuentan del inventario y suman sellos a la tarjeta SF Club; al marcar <b>Enviado</b> se pide la guía.</p>`}

          <div class="od-grid">
            <section class="group od-client">
              <h3>Cliente</h3>
              <div class="od-person">
                <span class="od-person__av">${cu?.avatar_url ? `<img src="${esc(cu.avatar_url)}" alt="">` : esc(initials(c.name))}</span>
                <div><b>${esc(c.name || 'Cliente')}</b>${cu && nickOf(cu) ? ` <span class="crow__nick">“${esc(nickOf(cu))}”</span>` : ''}
                  <span class="muted small">${cu ? `Cliente desde ${new Date(cu.created_at).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}` : 'Compró sin cuenta'}</span></div>
              </div>
              <ul class="od-contact">
                <li>${IC.tel}${c.phone ? `<a href="tel:${esc(String(c.phone).replace(/[^\d+]/g, ''))}">${esc(fmtPhone(c.phone))}</a>` : '<span class="muted">Sin celular</span>'}</li>
                <li>${IC.correo}${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '<span class="muted">Sin correo</span>'}</li>
              </ul>
              <div class="od-stats">
                <span><b>${s ? s.paid.length : otras.filter(isPaid).length + (isPaid(o) ? 1 : 0)}</b><small>compras pagadas</small></span>
                <span><b>${money(s ? s.spent : [...otras, o].filter(isPaid).reduce((x, y) => x + y.total, 0))}</b><small>total gastado</small></span>
                <span><b>${s ? s.inCard : '—'}<small>/10</small></b><small>tarjeta SF Club</small></span>
              </div>
              ${cu ? `<p class="small muted" style="margin:0">${cu.whatsapp_optin ? 'Autorizó avisos por WhatsApp' : 'No autorizó promociones por WhatsApp'} · ${cu.marketing ? 'acepta publicidad por correo' : 'sin publicidad por correo'}</p>
              <button class="btn btn--sm" data-customer-open="${esc(cu.id)}">Ver ficha completa del cliente ${IC.flecha}</button>` : ''}
            </section>

            <section class="group od-ship">
              <h3>Entrega</h3>
              <p class="od-addr"><b>${esc(dir || 'Sin dirección')}</b>${lugar ? `<span>${esc(lugar)}</span>` : ''}</p>
              ${o.notes ? `<p class="od-note">${esc(o.notes)}</p>` : ''}
              <div class="od-row">${dir ? `<a class="btn btn--sm" href="${maps}" target="_blank" rel="noopener">${IC.mapa} Ver en el mapa</a><button class="btn btn--sm btn--ghost" data-copy-addr>${IC.copiar} Copiar dirección</button>` : ''}</div>
              ${shipBlock(o)}
            </section>
          </div>

          <section class="group od-items">
            <h3>Prendas (${units(o)})</h3>
            <ul>${(o.items || []).map(i => { const img = prodImg(i.productId); return `<li>
              <span class="od-thumb">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ''}</span>
              <span class="od-item"><b>${esc(i.name)}</b><small>Talla ${esc(i.size)} · ${esc(i.qty)} × ${money(i.unitPrice)}</small>${i.color ? `<span class="od-color">Color: <b>${esc(i.color)}</b></span>` : ''}</span>
              <b>${money(i.unitPrice * i.qty)}</b></li>`; }).join('')}</ul>
            <dl class="od-tot">
              <dt>Subtotal</dt><dd>${money(o.subtotal)}</dd>
              ${o.discount ? `<dt class="loyal-txt">Tarjeta SF Club</dt><dd class="loyal-txt">−${money(o.discount)}</dd>` : ''}
              <dt>Envío</dt><dd>${o.shipping ? money(o.shipping) : 'Gratis'}</dd>
              <dt class="od-tot__t">Total</dt><dd class="od-tot__t">${money(o.total)}</dd>
            </dl>
            ${o.discount ? `<div class="loyal-note small">${o.loyalty?.verificado ? `Descuento verificado: el cliente tenía <b>${esc(o.loyalty.stampsBefore)}</b> prendas pagadas.` : `Verifica antes de cobrar: el cliente dice tener <b>${esc(o.loyalty?.stampsBefore ?? '?')}</b> prendas.`}</div>` : ''}
          </section>

          <div class="od-grid">
            <section class="group">
              <h3>Pago</h3>
              <p class="small" style="margin:0"><b>${esc(payLabel(o.payment_method))}</b> · ${esc(PAY_STATE[o.status]?.[1] || o.status)}</p>
              ${wompiBlock(o) || '<p class="muted small" style="margin:0">Sin pago en línea: se coordina con el cliente.</p>'}
            </section>
            <section class="group">
              <h3>Historial de esta compra</h3>
              <div data-od-hist>${histHtml(hist)}</div>
            </section>
          </div>

          ${otras.length ? `<section class="group">
            <h3>Otras compras de ${esc((c.name || 'este cliente').split(' ')[0])} (${otras.length})</h3>
            <div class="od-others">${otras.slice(0, 8).map(x => `<button class="od-other" data-order-open="${esc(x.id)}"><b>${esc(x.number)}</b><span>${esc(new Date(x.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }))}</span>${stateChip(x)}<b>${money(x.total)}</b></button>`).join('')}</div>
          </section>` : ''}

          <section class="group">
            <h3>Avisar al equipo</h3>
            <div class="od-row">${adminWaButtons(o) || '<span class="muted small">No hay números de administradores en config.js.</span>'}</div>
          </section>

          <details class="group od-danger">
            <summary>Cancelar o reembolsar</summary>
            <p class="muted small" style="margin:0">Si cancelas o reembolsas una compra pagada, sus prendas vuelven al inventario.</p>
            <div class="od-row"><button class="btn btn--sm btn--danger" data-set="cancelled" ${o.status === 'cancelled' ? 'disabled' : ''}>Cancelar compra</button><button class="btn btn--sm btn--danger" data-set="refunded" ${o.status === 'refunded' ? 'disabled' : ''}>Marcar como reembolsada</button></div>
          </details>
        </div>
      </div>`;
    };
    const histHtml = (h) => {
      if (!h) return '<p class="muted small" style="margin:0"><span class="spin"></span> Cargando…</p>';
      if (!h.length) return '<p class="muted small" style="margin:0">Sin movimientos registrados.</p>';
      return `<ul class="timeline">${h.map(x => `<li><time>${date(x.created_at)}</time><span><b>${esc(x.accion)}</b>${x.detalle ? ` <span class="muted">${esc(x.detalle)}</span>` : ''}</span></li>`).join('')}</ul>`;
    };
    const redraw = () => { draw(); render(); };
    draw();
    requestAnimationFrame(() => el.classList.add('is-in'));
    // Historial del pedido (registro inmutable de la base de datos); si no existe, se arma con lo que se sabe
    api(`cliente_historial?select=created_at,accion,detalle&pedido=eq.${encodeURIComponent(o.number)}&order=created_at.asc`)
      .catch(() => null)
      .then(h => {
        hist = h || [
          { created_at: o.created_at, accion: 'Hizo el pedido', detalle: payLabel(o.payment_method) },
          ...(o.payment_info?.at ? [{ created_at: o.payment_info.at, accion: 'Pago en línea', detalle: WOMPI_STATE[o.payment_info.status] || o.payment_info.status }] : []),
          ...(trackingOf(o)?.at ? [{ created_at: trackingOf(o).at, accion: 'Guía de envío', detalle: `${trackingOf(o).carrier} · ${trackingOf(o).guia}` }] : []),
        ];
        const box = $('[data-od-hist]', el); if (box) box.innerHTML = histHtml(hist);
      });
    el.addEventListener('click', async (e) => {
      if (e.target === el || e.target.closest('[data-close]')) return close();
      if (await shipClick(e, redraw)) return;
      const set = e.target.closest('[data-set]');
      if (set) {
        const v = set.dataset.set, l = ORDER_STATUS[v];
        const danger = ['cancelled', 'refunded'].includes(v);
        if (!(await ask(`¿Marcar la compra ${o.number} como "${l}"?${v === 'paid' ? '\n\nSus prendas se descontarán del inventario y el cliente recibirá el correo de confirmación.' : ''}${danger ? '\n\nSi estaba pagada, las prendas vuelven al inventario.' : ''}`, `Sí, ${l.toLowerCase()}`, danger))) return;
        set.disabled = true;
        await changeOrderStatus(o.id, v, () => { o = st.orders.find(x => x.id === o.id) || o; redraw(); });
        return;
      }
      const co = e.target.closest('[data-customer-open]'); if (co) return openCustomer(co.dataset.customerOpen);
      const oo = e.target.closest('[data-order-open]'); if (oo) return openOrder(oo.dataset.orderOpen);
      if (e.target.closest('[data-copy-buy]')) { try { await navigator.clipboard.writeText(adminOrderMessage(o).replace(/\*/g, '')); toast('Datos de la compra copiados'); } catch { toast('No se pudo copiar', true); } }
      if (e.target.closest('[data-copy-addr]')) { const a = o.address || {}; try { await navigator.clipboard.writeText([o.customer?.name, a.line1, a.line2, [a.city, a.region].filter(Boolean).join(', '), o.customer?.phone ? 'Cel. ' + o.customer.phone : ''].filter(Boolean).join('\n')); toast('Dirección copiada'); } catch { toast('No se pudo copiar', true); } }
    });
  }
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
