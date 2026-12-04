/* =========================================================
   Fondo de seda (diseño "portada")
   Tela satinada dibujada en tiempo real con WebGL: pliegues sueltos en
   diagonal (arriba-izquierda → abajo-derecha), brillo satinado en las
   crestas, sombras aterciopeladas en los valles y dos olas de tela que
   suben desde las esquinas inferiores con el borde enrollado.
   Se mueve muy despacio (respira). Si el navegador no tiene WebGL queda
   un degradado del mismo color (clase .seda--plano).

   Uso: const s = SF.seda(canvas, 'portada');  s.set('claro', 900);
   ========================================================= */
(function () {
  // ¿Qué diseño se usa? (config.diseno, o ?diseno=clasico / ?diseno=portada para comparar)
  const pedido = new URLSearchParams(location.search).get('diseno');
  SF.disenoPortada = (pedido || SF.config?.diseno) === 'portada';
  if (SF.disenoPortada) document.documentElement.classList.add('d-portada');

  const hex =(h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  /* Paletas de la tela. base = tela · hi = brillo · sh = sombra de los valles
     w* = olas (tela de las esquinas) · wl/wr = alto y ancho de cada ola (fracción de pantalla) */
  const P = {
    // Portada: seda ónix con olas vino
    portada: { base: '#1c1918', hi: '#8f8580', sh: '#060505', w: '#6B1420', whi: '#A0303C', wsh: '#2A0509', wl: [.6, .27], wr: [.66, .28], glow: .5, flat: .6, grad: .55, amp: 1 },
    // Panel de Ajustes (angosto y alto): ónix con olas vino abajo
    ajustes: { base: '#1c1918', hi: '#8f8580', sh: '#060505', w: '#6B1420', whi: '#A0303C', wsh: '#2A0509', wl: [.24, .62], wr: [.17, .5], glow: .3, flat: .2, grad: .5, amp: .9 },
    // Apartados claros: seda marfil con olas vino suaves (el contenido debe leerse bien)
    claro: { base: '#E9E1D6', hi: '#FFFDF9', sh: '#B9A897', w: '#6B1420', whi: '#A0303C', wsh: '#2A0509', wl: [.34, .2], wr: [.27, .17], glow: .06, flat: .35, grad: .22, amp: .75 },
    // Modo noche: ónix con olas vino más pequeñas
    noche: { base: '#1a1717', hi: '#7a706b', sh: '#060505', w: '#6B1420', whi: '#A0303C', wsh: '#2A0509', wl: [.42, .22], wr: [.33, .19], glow: .25, flat: .45, grad: .45, amp: .85 },
  };
  const toU = (p) => ({ base: hex(p.base), hi: hex(p.hi), sh: hex(p.sh), w: hex(p.w), whi: hex(p.whi), wsh: hex(p.wsh), wl: p.wl, wr: p.wr, misc: [p.glow, p.flat, p.grad, p.amp] });

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 R; uniform float T;
uniform vec3 uBase, uHi, uSh, uW, uWHi, uWSh;
uniform vec2 uWL, uWR; uniform vec4 uM; // glow, flat, grad, amp

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// Ruido simplex (suave en todas direcciones: no deja líneas de cuadrícula en el brillo)
vec3 perm(vec3 x){ return mod(((x * 34.) + 1.) * x, 289.); }
float snoise(vec2 v){
  const vec4 C = vec4(.211324865405187, .366025403784439, -.577350269189626, .024390243902439);
  vec2 i = floor(v + dot(v, C.yy)); vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = x0.x > x0.y ? vec2(1., 0.) : vec2(0., 1.);
  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1; i = mod(i, 289.);
  vec3 p = perm(perm(i.y + vec3(0., i1.y, 1.)) + i.x + vec3(0., i1.x, 1.));
  vec3 m = max(.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.); m = m * m; m = m * m;
  vec3 x = 2. * fract(p * C.www) - 1.; vec3 h = abs(x) - .5; vec3 a0 = x - floor(x + .5);
  m *= 1.79284291400159 - .85373472095314 * (a0 * a0 + h * h);
  vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 65. * dot(m, g);
}
float fbm(vec2 p){ float a = .5, s = 0.; mat2 r = mat2(.8, .6, -.6, .8); for (int i = 0; i < 3; i++) { s += a * snoise(p); p = r * p * 2.02 + 7.3; a *= .5; } return s; }

// Seda principal: pliegues grandes e irregulares en diagonal
float silk(vec2 p){
  float t = T * .03;
  vec2 w = vec2(fbm(p * .9 + vec2(0., t)), fbm(p * .9 + vec2(5.2, 1.3) - t));
  vec2 q = p + w * .16;
  float a = dot(q, vec2(.7071, .7071));   // a lo ancho de los pliegues
  float b = dot(q, vec2(.7071, -.7071));  // a lo largo
  float s1 = sin(a * 10.5 + .8 * sin(b * 2.2 + t * 3.) + 1.1 * w.x);
  float h = (1. - pow(1. - abs(s1), 1.8)) * sign(s1) * .45;         // crestas redondas, valles marcados
  h += sin(a * 18. + b * 2.4 + 2.2 * w.y) * .12 * (.5 + .5 * snoise(q * 1.4 + 4.));
  h += sin(a * 31. - b * 4. + 2.6 * w.x) * .025;                    // arrugas suaves
  return h;
}

// Distancia (con signo) al borde de una ola que sube desde una esquina inferior
float waveD(vec2 s, vec2 hw, float side, float asp){
  float x = side > 0. ? s.x : 1. - s.x;
  float u = clamp(1. - x / hw.y, 0., 1.);
  float f = hw.x * pow(u, 1.35) + .018 * sin(x * 17. + T * .25) * u;
  float df = hw.x * 1.35 / hw.y * pow(max(u, .001), .35) / asp;
  return (s.y - f) / sqrt(1. + df * df);
}

// Alto total de la superficie (la ola va encima de la seda negra)
float H(vec2 s, float asp, out float m, out float dmin){
  vec2 p = vec2(s.x * asp, s.y);
  float c = length((s - vec2(.6, .5)) * vec2(1.3, 1.));
  float amp = uM.w * mix(1. - uM.y, 1., smoothstep(.12, .5, c));     // el centro más tranquilo
  float hs = silk(p) * amp;
  float dl = waveD(s, uWL, 1., asp), dr = waveD(s, uWR, -1., asp);
  dmin = min(dl, dr);
  float px = 1.5 / R.y;
  m = smoothstep(px, -px, dmin);
  float r = .035;                                                       // borde enrollado
  float roll = dmin < 0. ? sqrt(max(0., 1. - pow((dmin + r) / r, 2.))) * 1.1 : 0.;
  float hw = sin(dmin * 40. + 1.4 * snoise(p * 1.6 + 7.)) * .28 + sin(dmin * 17. + s.x * 3.) * .3;
  return mix(hs, .6 + hw * .6 + roll, m);
}

void main(){
  vec2 s = gl_FragCoord.xy / R; float asp = R.x / R.y;
  float e = 1.2 / R.y, m, d, m2, d2;
  float h0 = H(s, asp, m, d);
  float hx = H(s + vec2(e / asp, 0.), asp, m2, d2);
  float hy = H(s + vec2(0., e), asp, m2, d2);
  vec3 N = normalize(vec3(-(hx - h0) / e * .26, -(hy - h0) / e * .26, 1.));
  vec3 L = normalize(vec3(-.55, .62, .62));                    // luz de estudio arriba a la izquierda
  vec3 Hh = normalize(L + vec3(0., 0., 1.));
  float lam = clamp(dot(N, L) * .5 + .5, 0., 1.);
  float nh = max(dot(N, Hh), 0.);
  float sp = pow(nh, 12.) * .25 + pow(nh, 90.) * .45;          // brillo satinado

  // Seda principal
  vec3 cs = mix(uSh, uBase, smoothstep(.12, .62, lam));
  cs = mix(cs, uHi, pow(smoothstep(.62, 1., lam), 2.2) * .55) + uHi * sp * .35;
  // Sombra suave que la ola proyecta sobre la seda
  float shadow = 1. - .6 * exp(-max(d, 0.) / .045);
  cs *= mix(1., shadow, 1. - m);
  // Ola de tela
  vec3 cw = mix(uWSh, uW, smoothstep(.18, .7, lam));
  cw = mix(cw, uWHi, pow(smoothstep(.68, 1., lam), 1.8) * .7) + uWHi * sp * .4;
  vec3 col = mix(cs, cw, m);

  // Resplandor vino detrás del centro, degradado de luz y viñeta
  float c = length((s - vec2(.62, .5)) * vec2(asp * .55, 1.));
  col += uW * uM.x * .55 * exp(-c * c * 5.) * (1. - m);
  col *= mix(1. + uM.z * .35, 1. - uM.z * .45, clamp((s.x + (1. - s.y)) * .5, 0., 1.));
  col *= 1. - uM.z * .25 * smoothstep(.55, 1.2, length((s - .5) * vec2(asp * .6, 1.)));
  col += (hash(gl_FragCoord.xy + fract(T)) - .5) / 255. * 2.;   // evita bandas
  gl_FragColor = vec4(col, 1.);
}`;

  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
  const all = new Set();
  let raf = 0, last = 0;
  const loop = (t) => {
    raf = 0;
    if (document.hidden) return;
    const moving = !reduce();
    if (t - last > 33) { last = t; all.forEach(x => x.draw(t)); }   // ~30 cuadros por segundo bastan
    if (moving && [...all].some(x => x.on)) raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', kick);

  SF.sedaPresets = P;
  SF.seda = (canvas, preset = 'portada') => {
    const box = canvas.parentElement;
    const plano = (p) => { box.classList.add('seda--plano'); box.style.setProperty('--seda-a', P[p].base); box.style.setProperty('--seda-b', P[p].sh); };
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
    let cur = toU(P[preset]), from = cur, to = cur, t0 = 0, dur = 1;
    const api = { on: true, preset, draw() {}, set(p, ms = 900) { if (!P[p]) return; api.preset = p; from = mix(1); to = toU(P[p]); t0 = performance.now(); dur = Math.max(1, ms); if (!gl) plano(p); kick(); setTimeout(kick, 50); },
      start() { api.on = true; kick(); }, stop() { api.on = false; }, resize() {} };
    if (!gl) { plano(preset); return api; }

    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { plano(preset); return api; }
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['R', 'T', 'uBase', 'uHi', 'uSh', 'uW', 'uWHi', 'uWSh', 'uWL', 'uWR', 'uM'].forEach(n => U[n] = gl.getUniformLocation(pr, n));

    const lerp = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
    function mix(k) { const o = {}; for (const key in to) o[key] = lerp(from[key], to[key], k); return o; }
    const ease = (k) => 1 - Math.pow(1 - k, 3);

    // Resolución reducida: la seda es suave, así se ve igual y cuesta mucho menos
    function resize() {
      const r = canvas.getBoundingClientRect();
      const q = Math.min(1, 1100 / Math.max(1, r.width)) * Math.min(devicePixelRatio || 1, 1.5) * .75;
      const w = Math.max(2, Math.round(r.width * q)), h = Math.max(2, Math.round(r.height * q));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    }
    const seed = Math.random() * 100;
    api.draw = (now = performance.now()) => {
      if (!api.on || !canvas.isConnected) return;
      resize();
      const k = Math.min(1, (now - t0) / dur); cur = k >= 1 ? to : mix(ease(k));
      gl.uniform2f(U.R, canvas.width, canvas.height);
      gl.uniform1f(U.T, reduce() ? seed : seed + now / 1000);
      gl.uniform3fv(U.uBase, cur.base); gl.uniform3fv(U.uHi, cur.hi); gl.uniform3fv(U.uSh, cur.sh);
      gl.uniform3fv(U.uW, cur.w); gl.uniform3fv(U.uWHi, cur.whi); gl.uniform3fv(U.uWSh, cur.wsh);
      gl.uniform2fv(U.uWL, cur.wl); gl.uniform2fv(U.uWR, cur.wr); gl.uniform4fv(U.uM, cur.misc);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (k < 1) kick();
    };
    api.resize = () => { api.draw(); };
    all.add(api);
    addEventListener('resize', () => api.draw(), { passive: true });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); all.delete(api); plano(api.preset); });
    requestAnimationFrame(() => { api.draw(); kick(); });
    return api;
  };

  /* Fondo de seda detrás de toda la tienda (marfil; ónix en modo noche) */
  if (!SF.disenoPortada) return;
  // <html data-seda="portada"> fija la tela (el panel de control usa la de la portada)
  const fija = SF.sedaPresets[document.documentElement.dataset.seda] ? document.documentElement.dataset.seda : '';
  const modo = () => fija || (document.documentElement.dataset.modo === 'noche' ? 'noche' : 'claro');
  const montar = () => {
    const box = document.createElement('div');
    box.className = 'fondo-seda'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<canvas></canvas><span class="seda-grano"></span>';
    document.body.prepend(box);
    SF.fondoSeda = SF.seda(box.querySelector('canvas'), modo());
    addEventListener('sf:ajustes', () => { if (SF.fondoSeda.preset !== modo()) SF.fondoSeda.set(modo(), 1200); });
  };
  document.body ? montar() : document.addEventListener('DOMContentLoaded', montar);

  /* ---------- Todo va apareciendo al hacer scroll ----------
     Cada bloque de la página (prendas, títulos, paneles, pie…) entra suave cuando llega a la
     pantalla, en cascada. Funciona solo: vigila lo que se pinta en <main> y en el pie.
     Mientras la portada tapa la página no se revela nada (SF.aparecer.revisar() al subirla). */
  const PIEZAS = '.view-head, .searchbox, .filters, .sec__head, .cat-tabs, .cat-grupo__head, .cat-grupo__vacio, .pcard, .club, .panel, .methods .method, .trust > div, .me, .me__stats, .seg, .empty, .notice, .loyalty, .pay-layout > *, .cart-layout > *, .pdp > *, .site-footer > *'
    + ', .kpi, .card, .prow, .crow, .buy, .order, .tema, .wrap > .bar, .wrap > .chips, .tbl-wrap';   // panel de control
  const pendientes = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => {
    if (document.documentElement.classList.contains('portada-lock')) return;
    const vis = ents.filter(e => e.isIntersecting).map(e => e.target)
      .sort((a, b) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); });
    vis.forEach((el, i) => {
      io.unobserve(el); pendientes.delete(el);
      el.style.setProperty('--ap-d', Math.min(i, 8) * 75 + 'ms');
      el.classList.add('is-vis');
      const fin = () => { el.classList.remove('ap', 'is-vis'); el.style.removeProperty('--ap-d'); };
      el.addEventListener('transitionend', function te(e) { if (e.target === el && e.propertyName === 'opacity') { el.removeEventListener('transitionend', te); fin(); } });
      setTimeout(fin, 1900);
    });
  }, { threshold: .08, rootMargin: '0px 0px -6% 0px' }) : null;
  const marcar = (root) => {
    if (!io || reduce() || marcar.quieto) return;   // quieto: se repinta lo mismo (p. ej. al escribir en el buscador)
    const els = [...(root.matches?.(PIEZAS) ? [root] : []), ...root.querySelectorAll(PIEZAS)];
    els.forEach(el => { if (el.classList.contains('ap') || el.parentElement?.closest('.ap')) return; el.classList.add('ap'); pendientes.add(el); io.observe(el); });
  };
  SF.aparecer = marcar;
  SF.aparecer.revisar = () => pendientes.forEach(el => { if (el.isConnected) { io.unobserve(el); io.observe(el); } else pendientes.delete(el); });
  const vigilar = () => {
    document.querySelectorAll('main, .site-footer').forEach(m => {
      marcar(m);
      new MutationObserver((ms) => ms.forEach(r => r.addedNodes.forEach(n => n.nodeType === 1 && marcar(n)))).observe(m, { childList: true, subtree: true });
    });
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', vigilar) : vigilar();

  /* ---------- Botones de la tienda: destello al tocarlos ---------- */
  const BRILLAN = '.btn, .chip, .method, .seg button, .social-btn, .size, .qty button, .pcard__wish, .cat-tab, .pay-strip, .pay-opt, .pdp__nav, .pdp__thumbs button, .icon-btn, .set-row--link, .mailpick__opt'
    + ', .chipbtn, .glass-btn, .drawer__item, .drawer__danger, .crow, .fab__btn, .top__buys, .x, .ajuste__row';   // panel de control
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest(BRILLAN); if (!b || b.closest('.portada')) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--bx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    b.style.setProperty('--by', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    b.classList.remove('brilla'); void b.offsetWidth; b.classList.add('brilla');
    clearTimeout(b._brilla); b._brilla = setTimeout(() => b.classList.remove('brilla'), 800);
  }, { passive: true });
})();
