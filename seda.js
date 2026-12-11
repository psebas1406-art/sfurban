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
  const diseno = pedido || SF.config?.diseno;
  // 'maison' es la portada de casa de moda: usa la misma mecánica que 'portada' con otra piel (maison.css)
  SF.disenoMaison = diseno === 'maison';
  SF.disenoPortada = diseno === 'portada' || SF.disenoMaison;
  if (SF.disenoPortada) document.documentElement.classList.add('d-portada');
  if (SF.disenoMaison) document.documentElement.classList.add('d-maison');

  const hex =(h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  /* Paletas de la tela. base = tela · hi = brillo · sh = sombra de los valles
     w* = olas (tela de las esquinas) · wl/wr = alto y ancho de cada ola (fracción de pantalla) */
  /* spec = fuerza del brillo satinado (vetas de luz a lo largo de los pliegues) */
  const P = {
    // Portada: seda crema con pliegues hondos; sube una tela vino por la izquierda y una ónix por la derecha
    portada: { base: '#FFF0D6', hi: '#FFFAF0', sh: '#C29C69', w: '#5C0F1A', whi: '#A3384A', wsh: '#1E0306', o: '#2B2523', ohi: '#9A877A', osh: '#090707', wl: [.42, .5], wr: [.32, .42], glow: 0, flat: .3, grad: .26, amp: 1.5, spec: .85 },
    portadaMovil: { base: '#FFF0D6', hi: '#FFFAF0', sh: '#C29C69', w: '#5C0F1A', whi: '#A3384A', wsh: '#1E0306', o: '#2B2523', ohi: '#9A877A', osh: '#090707', wl: [.15, .7], wr: [.1, .5], glow: 0, flat: .3, grad: .24, amp: 1.4, spec: .8 },
    // Panel de control: seda ónix con brillo champán
    panel: { base: '#211c1b', hi: '#d9c3ae', sh: '#050404', w: '#6B1420', whi: '#A8323F', wsh: '#1E0306', wl: [0, .01], wr: [0, .01], glow: .22, flat: .62, grad: .5, amp: 1, spec: 1 },
    // Panel de Ajustes (angosto y alto): ónix
    ajustes: { base: '#211c1b', hi: '#d9c3ae', sh: '#050404', w: '#6B1420', whi: '#A8323F', wsh: '#1E0306', wl: [0, .01], wr: [0, .01], glow: .28, flat: .2, grad: .45, amp: .9, spec: .9 },
    // Toda la tienda: seda arena-crema con pliegues reales; en las esquinas de abajo, vino a la izquierda y ónix a la derecha
    claro: { base: '#F2E5CF', hi: '#FFF9EE', sh: '#B48F60', w: '#5C0F1A', whi: '#A3384A', wsh: '#1E0306', o: '#2B2523', ohi: '#9A877A', osh: '#090707', wl: [.26, .34], wr: [.2, .28], glow: 0, flat: .25, grad: .24, amp: 1.25, spec: .7 },
    claroMovil: { base: '#F2E5CF', hi: '#FFF9EE', sh: '#B48F60', w: '#5C0F1A', whi: '#A3384A', wsh: '#1E0306', o: '#2B2523', ohi: '#9A877A', osh: '#090707', wl: [.09, .6], wr: [.06, .42], glow: 0, flat: .25, grad: .22, amp: 1.15, spec: .65 },
    // Maison: seda ónix profunda con brillo arena; sube un drapeado vino por la izquierda y uno perla por la derecha
    maison: { base: '#1A1514', hi: '#D8C3A0', sh: '#040303', w: '#5C0F1A', whi: '#A0324A', wsh: '#180206', o: '#CFC4B3', ohi: '#FBF6EC', osh: '#5E554C', wl: [.5, .44], wr: [.22, .3], glow: .16, flat: .55, grad: .46, amp: 1.25, spec: .95 },
    maisonMovil: { base: '#1A1514', hi: '#D8C3A0', sh: '#040303', w: '#5C0F1A', whi: '#A0324A', wsh: '#180206', o: '#CFC4B3', ohi: '#FBF6EC', osh: '#5E554C', wl: [.16, .7], wr: [.08, .4], glow: .16, flat: .55, grad: .44, amp: 1.15, spec: .9 },
    // Modo noche: ónix con tela vino
    noche: { base: '#1d1918', hi: '#bfae9f', sh: '#050404', w: '#6B1420', whi: '#A8323F', wsh: '#1E0306', wl: [.22, .32], wr: [0, .01], glow: .2, flat: .5, grad: .42, amp: 1.1, spec: .85 },
  };
  const toU = (p) => ({ base: hex(p.base), hi: hex(p.hi), sh: hex(p.sh), w: hex(p.w), whi: hex(p.whi), wsh: hex(p.wsh), o: hex(p.o || p.w), ohi: hex(p.ohi || p.whi), osh: hex(p.osh || p.wsh), wl: p.wl, wr: p.wr, misc: [p.glow, p.flat, p.grad, p.amp], spec: p.spec ?? 1 });

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 R; uniform float T;
uniform vec3 uBase, uHi, uSh, uW, uWHi, uWSh, uO, uOHi, uOSh;
uniform vec2 uWL, uWR; uniform vec4 uM; // glow, flat, grad, amp
uniform float uS; // fuerza del brillo satinado
uniform vec4 uP; // dedo / cursor: x, y (0..1), fuerza, radio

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

// Seda principal: caída de tela real. Pliegues largos en diagonal que se juntan y se
// abren (como tela recogida), crestas redondas y valles suaves; el hilo corre a lo largo.
float silk(vec2 p){
  float t = T * .022;
  vec2 w = vec2(fbm(p * .5 + vec2(0., t)), fbm(p * .5 + vec2(5.2, 1.3) - t));
  vec2 q = p + w * .2;
  float a = dot(q, vec2(.7071, .7071));   // a lo ancho de los pliegues
  float b = dot(q, vec2(.7071, -.7071));  // a lo largo
  float f1 = a * 6.2 + 1.3 * sin(b * 1.05 + t * 2.2) + 1.4 * w.x + .6 * sin(a * 2.1 - b * .7);
  float h = (sin(f1) + .28 * sin(2. * f1 + .9)) * .36;                      // drapeado principal
  float f2 = a * 11. - b * 1.3 + 2.2 * w.y;
  h += sin(f2) * .07 * smoothstep(-.2, .7, snoise(q * .7 + 3.));           // pliegues finos, solo en zonas
  h += fbm(q * .6 + 9.) * .05;                                              // ondulación amplia (volumen)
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
  // La tela responde al cursor: se levanta suave bajo la mano y deja una onda que se apaga
  if (uP.z > .001) {
    vec2 dp = (s - uP.xy) * vec2(asp, 1.);
    float r2 = dot(dp, dp), rr = uP.w * uP.w;
    hs += uP.z * (.42 * exp(-r2 / rr) + .028 * sin(sqrt(r2) * 30. - T * 2.2) * exp(-r2 / (rr * 4.)));
  }
  // Sin olas (alto 0): solo la seda, limpia
  if (uWL.x < .002 && uWR.x < .002) { m = 0.; dmin = 1.; return hs; }
  float dl = waveD(s, uWL, 1., asp), dr = waveD(s, uWR, -1., asp);
  dmin = min(dl, dr);
  float px = 1.5 / R.y;
  m = smoothstep(px, -px, dmin);
  float r = .03;                                                        // borde enrollado
  float roll = dmin < 0. ? sqrt(max(0., 1. - pow((dmin + r) / r, 2.))) * .9 : 0.;
  float fw = dmin * 15. + 1.3 * snoise(p * 1.1 + 7.) + s.x * 1.5;
  float hw = (sin(fw) + .25 * sin(2. * fw)) * .2 + .2 + sin(dmin * 6. + s.x * 2.5 + .8 * snoise(p * .8 + 2.)) * .15 + .15;
  return mix(hs, .55 + hw + roll, m);
}

// Brillo satinado (Kajiya-Kay): la luz se estira en vetas a lo largo del hilo de la tela
float satin(vec3 N, vec3 Tg, vec3 Hh, float k){
  vec3 t = normalize(Tg - N * dot(N, Tg));
  float th = dot(t, Hh);
  float sn = sqrt(max(0., 1. - th * th));
  return pow(sn, k);
}

void main(){
  vec2 s = gl_FragCoord.xy / R; float asp = R.x / R.y;
  float e = 1.5 / R.y, m, d, m2, d2;
  float h0 = H(s, asp, m, d);
  float hx = H(s + vec2(e / asp, 0.), asp, m2, d2);
  float hy = H(s + vec2(0., e), asp, m2, d2);
  vec3 N = normalize(vec3(-(hx - h0) / e * .52, -(hy - h0) / e * .52, 1.));
  vec3 V = vec3(0., 0., 1.);
  vec3 L = normalize(vec3(-.5, .6, .7));                       // luz principal: arriba a la izquierda
  vec3 L2 = normalize(vec3(.7, -.35, .6));                     // luz de relleno, suave y opuesta
  vec3 Hh = normalize(L + V), H2 = normalize(L2 + V);
  float lam = clamp(dot(N, L) * .55 + .45, 0., 1.);            // difusa envolvente (tela, no plástico)
  float lam2 = max(dot(N, L2), 0.);
  float fres = pow(1. - max(N.z, 0.), 2.5);                    // brillo de borde al girar la tela
  float ao = smoothstep(-.45, .25, h0);       // los pliegues hundidos reciben menos luz

  // Seda principal: el hilo corre a lo largo de los pliegues
  vec3 Ts = normalize(vec3(.7071, -.7071, 0.));
  float nh = max(dot(N, Hh), 0.);
  float sp = pow(nh, 38.) * .7 + pow(nh, 7.) * .14 + satin(N, Ts, H2, 24.) * .1;
  vec3 cs = mix(uSh, uBase, smoothstep(0., .78, lam));
  cs = mix(cs, uHi, pow(smoothstep(.78, 1., lam), 2.) * .18);
  cs *= mix(1. - .6 * uM.z, 1., ao);
  float luz = 1. + (uM.z * .55) * fbm(vec2(s.x * asp, s.y) * .9 + T * .01);       // luz de estudio irregular, muy amplia
  cs *= luz;
  cs += uHi * sp * uS * .8 + uHi * fres * .08 * uS + uBase * lam2 * .06;
  // Sombra suave que la ola proyecta sobre la seda
  float shadow = 1. - .55 * exp(-max(d, 0.) / .05);
  cs *= mix(1., shadow, 1. - m);
  // Ola de tela vino: el hilo sigue el borde de la ola (casi horizontal)
  // izquierda = vino (uW*), derecha = ónix (uO*)
  float lado = smoothstep(.42, .58, s.x);
  vec3 W = mix(uW, uO, lado), WHi = mix(uWHi, uOHi, lado), WSh = mix(uWSh, uOSh, lado);
  vec3 Tw = normalize(vec3(mix(1., -1., lado), .25, 0.));
  float spw = satin(N, Tw, Hh, 55.) * .5 + satin(N, Tw, Hh, 7.) * .2;
  vec3 cw = mix(WSh, W, smoothstep(.1, .72, lam));
  cw = mix(cw, WHi, pow(smoothstep(.72, 1., lam), 1.6) * .5);
  cw += WHi * spw * .7 + vec3(1., .88, .82) * spw * spw * .25 + WHi * fres * .15;
  // terciopelo: el borde enrollado de la ola se ilumina como un dobladillo
  cw += WHi * .22 * smoothstep(-.03, 0., d) * (1. - smoothstep(0., .002, d));
  vec3 col = mix(cs, cw, m);

  // Resplandor vino detrás del centro, degradado de luz y viñeta
  float c = length((s - vec2(.6, .5)) * vec2(asp * .55, 1.));
  col += uW * uM.x * .5 * exp(-c * c * 5.) * (1. - m);
  col *= mix(1. + uM.z * .3, 1. - uM.z * .4, clamp((s.x + (1. - s.y)) * .5, 0., 1.));
  col *= 1. - uM.z * .3 * smoothstep(.5, 1.2, length((s - .5) * vec2(asp * .6, 1.)));
  float lm = max(max(col.r, col.g), col.b);
  col *= 1. / (1. + max(lm - .9, 0.) * 1.6);                     // las luces altas se suavizan sin perder el tono (no se ven grises)
  col += (hash(gl_FragCoord.xy + fract(T)) - .5) / 255. * 2.5;   // evita bandas
  gl_FragColor = vec4(col, 1.);
}`;

  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
  const all = new Set();
  let raf = 0, last = 0;
  // Celulares (iPhone/Android): menos cuadros por segundo y NADA mientras se desliza la página,
  // así el desplazamiento va fluido (la tela se queda quieta y sigue al soltar)
  const tactil = matchMedia('(pointer: coarse)').matches;
  const PASO = tactil ? 66 : 33;
  let deslizando = 0;
  addEventListener('scroll', () => { clearTimeout(deslizando); deslizando = setTimeout(() => { deslizando = 0; kick(); }, 220); }, { passive: true, capture: true });
  const loop = (t) => {
    raf = 0;
    if (document.hidden || deslizando) return;
    const moving = !reduce();
    if (t - last > PASO) { last = t; all.forEach(x => x.draw(t)); }   // ~30 cuadros por segundo bastan (15 en celular)
    if (moving && [...all].some(x => x.on)) raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', kick);
  // Dónde está la mano (mouse o dedo): la seda se levanta ahí
  const mano = { x: 0, y: 0, t: 0, touch: false };
  addEventListener('pointermove', (e) => { mano.x = e.clientX; mano.y = e.clientY; mano.t = performance.now(); mano.touch = e.pointerType === 'touch'; kick(); }, { passive: true });
  addEventListener('pointerdown', (e) => { mano.x = e.clientX; mano.y = e.clientY; mano.t = performance.now(); mano.touch = e.pointerType === 'touch'; kick(); }, { passive: true });

  SF.sedaPresets = P;
  // En pantallas angostas cada tela tiene su versión (olas más bajas para no tapar el texto)
  const ver = (p) => (innerWidth < 760 && P[p + 'Movil']) ? p + 'Movil' : p;
  SF.seda = (canvas, preset = 'portada') => {
    const box = canvas.parentElement;
    const plano = (p) => { box.classList.add('seda--plano'); box.style.setProperty('--seda-a', P[p].base); box.style.setProperty('--seda-b', P[p].sh); };
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
    let cur = toU(P[ver(preset)]), from = cur, to = cur, t0 = 0, dur = 1, verAct = ver(preset);
    const api = { on: true, preset, draw() {}, set(p, ms = 900) { if (!P[p]) return; api.preset = p; verAct = ver(p); from = mix(1); to = toU(P[verAct]); t0 = performance.now(); dur = Math.max(1, ms); if (!gl) plano(p); kick(); setTimeout(kick, 50); },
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
    const U = {}; ['R', 'T', 'uBase', 'uHi', 'uSh', 'uW', 'uWHi', 'uWSh', 'uWL', 'uWR', 'uM', 'uS', 'uP', 'uO', 'uOHi', 'uOSh'].forEach(n => U[n] = gl.getUniformLocation(pr, n));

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
    let mx = -9, my = -9, mf = 0;
    api.draw = (now = performance.now()) => {
      if (!api.on || !canvas.isConnected) return;
      resize();
      const k = Math.min(1, (now - t0) / dur); cur = k >= 1 ? to : mix(ease(k));
      gl.uniform2f(U.R, canvas.width, canvas.height);
      gl.uniform1f(U.T, reduce() ? seed : seed + now / 1000);
      gl.uniform3fv(U.uBase, cur.base); gl.uniform3fv(U.uHi, cur.hi); gl.uniform3fv(U.uSh, cur.sh);
      gl.uniform3fv(U.uW, cur.w); gl.uniform3fv(U.uWHi, cur.whi); gl.uniform3fv(U.uWSh, cur.wsh);
      gl.uniform3fv(U.uO, cur.o); gl.uniform3fv(U.uOHi, cur.ohi); gl.uniform3fv(U.uOSh, cur.osh);
      gl.uniform2fv(U.uWL, cur.wl); gl.uniform2fv(U.uWR, cur.wr); gl.uniform4fv(U.uM, cur.misc); gl.uniform1f(U.uS, cur.spec);
      // la mano: posición con inercia (como tela de verdad) y fuerza que se apaga al quedarse quieta
      const rc = canvas.getBoundingClientRect();
      if (mano.t && rc.width) {
        const tx = (mano.x - rc.left) / rc.width, ty = 1 - (mano.y - rc.top) / rc.height;
        if (mx < -1) { mx = tx; my = ty; }
        mx += (tx - mx) * .09; my += (ty - my) * .09;
      }
      const viva = mano.t && !reduce() && now - mano.t < 1600 ? 1 : 0;
      mf += (viva - mf) * (viva ? .06 : .025);
      gl.uniform4f(U.uP, mx, my, mf, mano.touch ? .16 : .2);
      if (mf > .002) kick();
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (k < 1) kick();
    };
    api.resize = () => { api.draw(); };
    all.add(api);
    addEventListener('resize', () => { if (ver(api.preset) !== verAct) api.set(api.preset, 600); api.draw(); }, { passive: true });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); all.delete(api); plano(api.preset); });
    requestAnimationFrame(() => { api.draw(); kick(); });
    return api;
  };

  /* Fondo de seda detrás de toda la tienda (marfil; ónix en modo noche) */
  if (!SF.disenoPortada) return;
  // <html data-seda="panel"> fija la tela (el panel de control usa la ónix)
  const fija = SF.sedaPresets[document.documentElement.dataset.seda] ? document.documentElement.dataset.seda : '';
  const modo = () => fija || (document.documentElement.dataset.modo === 'noche' ? 'noche' : 'claro');
  const montar = () => {
    // Maison: la tienda va sobre perla serena (CSS); la seda queda solo en la portada
    if (SF.disenoMaison && !fija) return;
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
      el.style.setProperty('--ap-d', Math.min(i, 8) * 130 + 'ms');
      el.classList.add('is-vis');
      const fin = () => { el.classList.remove('ap', 'is-vis'); el.style.removeProperty('--ap-d'); };
      el.addEventListener('transitionend', function te(e) { if (e.target === el && e.propertyName === 'opacity') { el.removeEventListener('transitionend', te); fin(); } });
      setTimeout(fin, 4200);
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
