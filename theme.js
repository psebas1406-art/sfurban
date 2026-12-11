/* =========================================================
   Panel de estilo (herramienta interna para decidir la identidad).
   Permite probar paletas y tipografías en vivo. Se guarda en el
   navegador. Para ocultarlo en producción: SF.config.showStylePanel = false
   o quitar este script.
   ========================================================= */
(function () {
  /* Combinación de colores que eligieron los administradores (tabla tienda_ajustes en Supabase).
     Se aplica al instante con la última conocida (guardada en el navegador) y luego se revisa
     la vigente. ?tema=<id> la muestra solo como vista previa, sin guardarla. */
  const TK = 'tema-tienda';
  const preview = new URLSearchParams(location.search).get('tema');
  const temaActual = () => {
    if (preview && SF.config.palettes[preview]) return preview;
    const t = SF.db.kv.get(TK, ''); return SF.config.palettes[t] ? t : '';
  };
  const q = new URLSearchParams(location.search);
  // Modo noche: lo activan los admins (o ?noche=1 / ?noche=0 como vista previa)
  const noche = () => q.has('noche') ? q.get('noche') !== '0' : !!(SF.ajustes && SF.ajustes.noche);
  const apply = () => {
    const D = SF.config.defaults;
    let pk = SF.db.kv.get('palette', D.palette); if (!SF.config.palettes[pk] || SF.config.showStylePanel === false) pk = D.palette;
    pk = temaActual() || pk;
    if (noche() && SF.config.palettes.noche) pk = 'noche';
    document.documentElement.dataset.modo = pk === 'noche' ? 'noche' : 'dia';
    let fk = SF.db.kv.get('font', D.font); if (!SF.config.fonts[fk] || SF.config.showStylePanel === false) fk = D.font;
    const pal = SF.config.palettes[pk], font = SF.config.fonts[fk];
    const r = document.documentElement.style;
    Object.entries(pal.vars).forEach(([k, v]) => r.setProperty(k, v));
    r.setProperty('--f-display', font.display); r.setProperty('--f-body', font.body); r.setProperty('--f-serif', font.serif);
    document.documentElement.dataset.font = fk;
    document.documentElement.dataset.tema = pk;
    const m = document.querySelector('meta[name="theme-color"]'); if (m && pal.themeColor) m.content = pal.themeColor;
    document.documentElement.classList.toggle('reduce-motion', !!SF.db.kv.get('pref:reduceMotion', false));
  };
  apply(); // antes de pintar, evita parpadeo
  SF.applyTheme = apply;

  // Revisa el tema vigente (lo pueden haber cambiado los administradores)
  (async () => {
    const cfg = SF.config.supabase || {};
    if (!cfg.url || !cfg.anonKey) return;
    try {
      const r = await fetch(`${cfg.url}/rest/v1/tienda_ajustes?select=clave,valor`, { headers: { apikey: cfg.anonKey, Authorization: `Bearer ${cfg.anonKey}` }, cache: 'no-store' });
      if (!r.ok) return;
      const rows = Object.fromEntries((await r.json() || []).map(x => [x.clave, x.valor || {}]));
      // Medios de pago habilitados + modo noche
      const antes = JSON.stringify(SF.ajustes);
      SF.ajustes = { ...SF.ajustes, compras: rows.compras?.activas === true, noche: !!rows.tema?.noche, pagos: { ...SF.ajustes.pagos, ...(rows.pagos || {}) }, carrusel: rows.carrusel || null, envio: rows.envio || null };
      SF.db.kv.set('ajustes-tienda', SF.ajustes);
      const id = rows.tema?.id;
      const temaCambio = !preview && id && SF.config.palettes[id] && id !== SF.db.kv.get(TK, '');
      if (temaCambio) SF.db.kv.set(TK, id);
      if (temaCambio || antes !== JSON.stringify(SF.ajustes)) { apply(); dispatchEvent(new Event('sf:ajustes')); }
    } catch {}
  })();

  SF.mountStylePanel = () => {
    if (SF.config.showStylePanel === false) return;
    const cur = { p: SF.db.kv.get('palette', SF.config.defaults.palette), f: SF.db.kv.get('font', SF.config.defaults.font) };
    const el = document.createElement('div');
    el.className = 'style-panel';
    el.innerHTML = `
      <button class="style-panel__toggle" aria-expanded="false" aria-controls="spBody" title="Probar paletas y tipografías">
        <span class="sw-dots">${Object.values(SF.config.palettes).slice(0, 3).map(p => `<i style="background:${p.vars['--accent']}"></i>`).join('')}</span><span class="sp-txt">Estilo</span>
      </button>
      <div class="style-panel__body" id="spBody" hidden>
        <p class="sp-title">Paleta <small>regla 60 · 30 · 10</small></p>
        <div class="sp-palettes">
          ${Object.entries(SF.config.palettes).map(([k, p]) => `
            <button class="sp-pal ${k === cur.p ? 'is-on' : ''}" data-pal="${k}" title="${p.label}">
              <span class="sp-sw"><i style="background:${p.vars['--bg']};flex:6"></i><i style="background:${p.vars['--ink']};flex:3"></i><i style="background:${p.vars['--accent']};flex:1"></i></span>
              <span class="sp-lbl">${p.label}<small>${p.note}</small></span>
            </button>`).join('')}
        </div>
        <p class="sp-title">Tipografía</p>
        <div class="sp-fonts">
          ${Object.entries(SF.config.fonts).map(([k, f]) => `<button class="sp-font ${k === cur.f ? 'is-on' : ''}" data-font="${k}" style="font-family:${f.display}">${f.label.split(' — ')[0]}<small style="font-family:${f.body}">${f.label.split(' — ')[1]}</small></button>`).join('')}
        </div>
        <p class="sp-note">Solo lo ven ustedes mientras deciden. Se guarda en este navegador.</p>
      </div>`;
    document.body.appendChild(el);
    const body = el.querySelector('.style-panel__body'), tg = el.querySelector('.style-panel__toggle');
    tg.addEventListener('click', () => { body.hidden = !body.hidden; tg.setAttribute('aria-expanded', !body.hidden); });
    el.addEventListener('click', (e) => {
      const p = e.target.closest('[data-pal]'), f = e.target.closest('[data-font]');
      if (p) { SF.db.kv.set('palette', p.dataset.pal); el.querySelectorAll('[data-pal]').forEach(b => b.classList.toggle('is-on', b === p)); }
      if (f) { SF.db.kv.set('font', f.dataset.font); el.querySelectorAll('[data-font]').forEach(b => b.classList.toggle('is-on', b === f)); }
      if (p || f) { apply(); dispatchEvent(new Event('resize')); }
    });
  };
})();
