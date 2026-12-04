/* =========================================================
   SF URBAN — Departamento y municipio de envío
   Dos buscadores con lista (combobox accesible): la persona puede abrir la lista
   completa con el botón o escribir y elegir una sugerencia. Lo que se envía con el
   formulario son dos campos ocultos (name="region" y name="city") que solo se llenan
   al ELEGIR una opción de la lista; así no llegan direcciones mal escritas.
   Uso:  SF.lugar.html({ region, city })  dentro de un <form>
         SF.lugar.revisar(form)  → null si todo está bien, o { el, msg } con el error
   Funciona por delegación: no hay que "iniciar" nada después de pintar el HTML.
   ========================================================= */
window.SF = window.SF || {};
(() => {
  const DATA = () => SF.COLOMBIA || {};
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const deptos = () => Object.keys(DATA());
  const buscarDepto = (t) => { const n = norm(t); return deptos().find(d => norm(d) === n || (n === 'bogota' && d === 'Bogotá D.C.')) || ''; };
  const buscarMuni = (dep, t) => { const n = norm(t); return (DATA()[dep] || []).find(m => norm(m) === n) || ''; };
  const MAX = 80;
  let uid = 0;

  const campo = (tipo, valor, etiqueta, ph, extra = '') => {
    const id = 'cbx-' + tipo + '-' + (++uid);
    return `<div class="cbx" data-cbx="${tipo}">
      <label class="cbx__label" for="${id}">${etiqueta}</label>
      <div class="cbx__box">
        <input id="${id}" class="cbx__in" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-l"
          autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="${ph}" value="${esc(valor.texto)}" ${extra}>
        <button type="button" class="cbx__btn" data-cbx-abrir tabindex="-1" aria-label="Ver la lista completa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="cbx__list" id="${id}-l" role="listbox" aria-label="${etiqueta}" hidden data-lenis-prevent></ul>
      </div>
      <input type="hidden" name="${tipo === 'dep' ? 'region' : 'city'}" value="${esc(valor.ok)}">
      <small class="cbx__hint" aria-live="polite"></small>
    </div>`;
  };

  function html({ region = '', city = '' } = {}) {
    const dep = buscarDepto(region);
    const mun = dep ? buscarMuni(dep, city) : '';
    return `<div class="lugar form-row" data-lugar>
      ${campo('dep', { texto: dep || region, ok: dep }, 'Departamento', 'Elige o escribe tu departamento')}
      ${campo('mun', { texto: mun || city, ok: mun }, 'Municipio o ciudad', dep ? 'Elige o escribe tu municipio' : 'Escribe tu municipio')}
    </div>`;
  }

  /* ---------- Lista de opciones ---------- */
  const partes = (cbx) => ({
    inp: cbx.querySelector('.cbx__in'), list: cbx.querySelector('.cbx__list'),
    oculto: cbx.querySelector('input[type=hidden]'), hint: cbx.querySelector('.cbx__hint'),
    lugar: cbx.closest('[data-lugar]'),
  });
  const otro = (cbx, tipo) => cbx.closest('[data-lugar]').querySelector(`[data-cbx="${tipo}"]`);
  const depElegido = (cbx) => partes(otro(cbx, 'dep')).oculto.value;

  // Devuelve [{ v: valor, dep?: departamento, txt: texto visible }]
  function opciones(cbx, q, todo) {
    const n = todo ? '' : norm(q);
    const pasa = (s) => !n || norm(s).includes(n);
    const primero = (a, b) => (norm(a.v).startsWith(n) ? 0 : 1) - (norm(b.v).startsWith(n) ? 0 : 1);
    if (cbx.dataset.cbx === 'dep') return deptos().filter(pasa).map(v => ({ v })).sort(primero);
    const dep = depElegido(cbx);
    if (dep) return (DATA()[dep] || []).filter(pasa).map(v => ({ v })).sort(primero);
    // Sin departamento: busca el municipio en todo el país y propone "Municipio · Departamento"
    if (n.length < 2) return [];
    const out = [];
    for (const [d, ms] of Object.entries(DATA())) for (const m of ms) if (pasa(m)) out.push({ v: m, dep: d });
    return out.sort(primero).slice(0, MAX);
  }

  function pintar(cbx, todo = false) {
    const { inp, list } = partes(cbx);
    const ops = opciones(cbx, inp.value, todo);
    cbx._ops = ops; cbx._act = -1;
    const n = norm(inp.value);
    const marca = (s) => { if (todo || !n) return esc(s); const i = norm(s).indexOf(n); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + n.length)) + '</mark>' + esc(s.slice(i + n.length)); };
    const sel = partes(cbx).oculto.value;
    list.innerHTML = ops.length
      ? ops.map((o, i) => `<li role="option" id="${list.id}-${i}" data-i="${i}" aria-selected="${o.v === sel ? 'true' : 'false'}">${marca(o.v)}${o.dep ? `<small>${esc(o.dep)}</small>` : ''}</li>`).join('')
      : `<li class="cbx__nada" role="presentation">${cbx.dataset.cbx === 'mun' && !depElegido(cbx) && n.length < 2 ? 'Escribe al menos 2 letras o elige primero el departamento' : 'No encontramos ese nombre. Revisa cómo se escribe.'}</li>`;
    abrir(cbx);
    const i = ops.findIndex(o => o.v === sel);
    if (i >= 0) activar(cbx, i, false);
  }
  function abrir(cbx) {
    const { inp, list } = partes(cbx);
    document.querySelectorAll('.cbx.is-open').forEach(c => c !== cbx && cerrar(c));
    list.hidden = false; cbx.classList.add('is-open'); inp.setAttribute('aria-expanded', 'true');
  }
  function cerrar(cbx) {
    const { inp, list } = partes(cbx);
    list.hidden = true; cbx.classList.remove('is-open'); inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant');
  }
  function activar(cbx, i, desplazar = true) {
    const { inp, list } = partes(cbx);
    const items = list.querySelectorAll('[role=option]'); if (!items.length) return;
    cbx._act = (i + items.length) % items.length;
    items.forEach((li, k) => li.classList.toggle('is-act', k === cbx._act));
    const li = items[cbx._act]; inp.setAttribute('aria-activedescendant', li.id);
    if (desplazar) li.scrollIntoView({ block: 'nearest' }); else list.scrollTop = li.offsetTop - list.clientHeight / 2 + li.offsetHeight / 2;
  }

  function elegir(cbx, o) {
    const { inp, oculto, hint } = partes(cbx);
    inp.value = o.v; oculto.value = o.v; inp.removeAttribute('aria-invalid'); hint.textContent = '';
    cbx.classList.add('is-ok'); cerrar(cbx);
    if (cbx.dataset.cbx === 'dep') {
      const mun = otro(cbx, 'mun'), pm = partes(mun);
      // Si el municipio ya escrito no pertenece al nuevo departamento, se borra
      const ya = buscarMuni(o.v, pm.inp.value);
      pm.oculto.value = ya; pm.inp.value = ya || ''; mun.classList.toggle('is-ok', !!ya);
      pm.inp.placeholder = 'Elige o escribe tu municipio'; pm.hint.textContent = ''; pm.inp.removeAttribute('aria-invalid');
      if (!ya) setTimeout(() => { pm.inp.focus({ preventScroll: true }); pintar(mun, true); }, 0);
    } else if (o.dep) {
      const dep = otro(cbx, 'dep'), pd = partes(dep);
      pd.inp.value = o.dep; pd.oculto.value = o.dep; dep.classList.add('is-ok'); pd.hint.textContent = ''; pd.inp.removeAttribute('aria-invalid');
    }
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Al salir del campo: si lo escrito coincide exacto con una opción, se toma; si no, se avisa
  function confirmar(cbx) {
    const { inp, oculto, hint } = partes(cbx);
    cerrar(cbx);
    if (oculto.value && norm(inp.value) === norm(oculto.value)) { inp.value = oculto.value; return; }
    oculto.value = ''; cbx.classList.remove('is-ok');
    if (!inp.value.trim()) { hint.textContent = ''; inp.removeAttribute('aria-invalid'); return; }
    const exactos = opciones(cbx, inp.value).filter(o => norm(o.v) === norm(inp.value));
    if (exactos.length === 1) { elegir(cbx, exactos[0]); return; }
    hint.textContent = 'Elige una opción de la lista para evitar errores de envío.';
    inp.setAttribute('aria-invalid', 'true');
  }

  /* ---------- Eventos (delegados) ---------- */
  const cbxDe = (t) => t?.closest?.('[data-cbx]');
  document.addEventListener('focusin', (e) => {
    const cbx = cbxDe(e.target); if (!cbx || !e.target.classList.contains('cbx__in')) return;
    const { oculto } = partes(cbx);
    // Al entrar: lista completa si ya hay algo elegido o el campo está vacío
    if (oculto.value || !e.target.value.trim()) { if (cbx.dataset.cbx === 'dep' || depElegido(cbx)) pintar(cbx, true); }
    else pintar(cbx);
  });
  document.addEventListener('input', (e) => {
    const cbx = cbxDe(e.target); if (!cbx || !e.target.classList.contains('cbx__in')) return;
    const { oculto, hint } = partes(cbx);
    oculto.value = ''; cbx.classList.remove('is-ok'); hint.textContent = ''; e.target.removeAttribute('aria-invalid');
    if (cbx.dataset.cbx === 'dep') { const pm = partes(otro(cbx, 'mun')); if (pm.oculto.value) { pm.oculto.value = ''; otro(cbx, 'mun').classList.remove('is-ok'); } }
    pintar(cbx);
  });
  document.addEventListener('keydown', (e) => {
    const cbx = cbxDe(e.target); if (!cbx || !e.target.classList.contains('cbx__in')) return;
    const abierto = cbx.classList.contains('is-open');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!abierto) { pintar(cbx, !!partes(cbx).oculto.value); return; }
      activar(cbx, (cbx._act ?? -1) + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter' && abierto) {
      const ops = cbx._ops || [];
      const o = ops[cbx._act] || (ops.length === 1 ? ops[0] : null);
      if (o) { e.preventDefault(); elegir(cbx, o); }
    } else if (e.key === 'Escape' && abierto) { e.preventDefault(); e.stopPropagation(); cerrar(cbx); }
    else if (e.key === 'Tab' && abierto && cbx._act >= 0 && !partes(cbx).oculto.value) { elegir(cbx, cbx._ops[cbx._act]); }
  }, true);
  // mousedown sin acción: tocar la lista o el botón no le quita el foco al campo.
  // Se elige con click, así en el celular se puede deslizar la lista sin elegir por error.
  document.addEventListener('mousedown', (e) => {
    if (cbxDe(e.target) && e.target.closest('.cbx__list, [data-cbx-abrir]')) e.preventDefault();
  });
  document.addEventListener('click', (e) => {
    const cbx = cbxDe(e.target); if (!cbx) return;
    const li = e.target.closest('[role=option]');
    if (li) { const o = cbx._ops?.[+li.dataset.i]; if (o) elegir(cbx, o); return; }
    if (e.target.closest('[data-cbx-abrir]')) {
      const { inp } = partes(cbx);
      if (cbx.classList.contains('is-open')) { cerrar(cbx); return; }
      if (document.activeElement !== inp) inp.focus({ preventScroll: true });
      if (cbx.dataset.cbx === 'mun' && !depElegido(cbx)) { pintar(cbx); return; }
      pintar(cbx, true);
    }
  });
  document.addEventListener('focusout', (e) => {
    const cbx = cbxDe(e.target); if (!cbx || !e.target.classList.contains('cbx__in')) return;
    if (cbx.contains(e.relatedTarget)) return;
    confirmar(cbx);
  });

  /* ---------- Validación al enviar ---------- */
  function revisar(form) {
    const lugar = form.querySelector('[data-lugar]'); if (!lugar) return null;
    for (const tipo of ['dep', 'mun']) {
      const cbx = lugar.querySelector(`[data-cbx="${tipo}"]`), p = partes(cbx);
      if (p.oculto.value && norm(p.inp.value) !== norm(p.oculto.value)) confirmar(cbx);
      if (!p.oculto.value) {
        if (p.inp.value.trim()) confirmar(cbx);
        if (p.oculto.value) continue;
        p.inp.setAttribute('aria-invalid', 'true');
        return { el: p.inp, msg: tipo === 'dep' ? 'Elige tu departamento de la lista.' : 'Elige tu municipio de la lista.' };
      }
    }
    const dep = partes(lugar.querySelector('[data-cbx="dep"]')).oculto.value;
    const mun = partes(lugar.querySelector('[data-cbx="mun"]')).oculto.value;
    if (!(DATA()[dep] || []).includes(mun)) return { el: partes(lugar.querySelector('[data-cbx="mun"]')).inp, msg: 'Ese municipio no pertenece al departamento elegido.' };
    return null;
  }

  SF.lugar = { html, revisar };
})();
