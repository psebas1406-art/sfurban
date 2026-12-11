/* =========================================================
   Carrito + favoritos + pedidos.
   El carrito de invitado se fusiona con el del usuario al iniciar sesión.
   ========================================================= */
(function () {
  const listeners = new Set();
  const key = () => { const u = SF.auth.user(); return u ? 'cart:' + u.id : 'cart:guest'; };
  const wkey = () => { const u = SF.auth.user(); return u ? 'wish:' + u.id : 'wish:guest'; };
  const emit = () => listeners.forEach(fn => fn());
  // Cada línea del carrito es prenda + talla + COLOR (el color es obligatorio si la prenda tiene colores)
  const misma = (i, id, size, color) => i.productId === id && i.size === size && (i.color || '') === (color || '');
  // Devuelve el nombre exacto del color tal como está en la prenda ('' si no existe)
  const colorDe = (p, color) => { const c = String(color || '').trim().toLowerCase(); return (SF.colores(p).find(x => x.name.toLowerCase() === c) || {}).name || ''; };

  // "M · Negro": talla y color de una línea de pedido (para listas cortas)
  SF.detallePrenda = (i) => [i.size, i.color].filter(Boolean).join(' · ');

  SF.cart = {
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    items: () => SF.db.kv.get(key(), []),
    save(items) { SF.db.kv.set(key(), items); emit(); },
    count: () => SF.cart.items().reduce((a, i) => a + i.qty, 0),
    // Clave de una línea para los botones del carrito (+, −, Quitar, cambiar color)
    lineKey: (l) => [l.productId, l.size, l.color || ''].map(encodeURIComponent).join('|'),
    parseKey: (k) => String(k).split('|').map(decodeURIComponent),
    // ¿A esta línea le falta elegir color?
    faltaColor: (l) => { const p = l.product || SF.getProduct(l.productId); return !!p && SF.colores(p).length > 0 && !colorDe(p, l.color); },
    // Color de la línea para el carrito y el resumen de pago; si falta (carritos de antes), un selector obligatorio
    colorHtml(l) {
      const p = l.product || SF.getProduct(l.productId); const cols = p ? SF.colores(p) : []; if (!cols.length) return '';
      const c = cols.find(x => x.name === colorDe(p, l.color));
      if (c) return `<span class="cart-line__color muted"><i style="--c:${c.hex}" aria-hidden="true"></i>Color ${SF.esc(c.name)}</span>`;
      return `<label class="cart-line__color is-falta">Color: <select data-line-color="${SF.cart.lineKey(l)}" aria-label="Elige el color de ${SF.esc(p.name)}" required><option value="">Elige uno</option>${cols.map(x => `<option>${SF.esc(x.name)}</option>`).join('')}</select></label>`;
    },

    add(productId, size, qty = 1, color = '') {
      const p = SF.getProduct(productId);
      if (!p || p.status !== 'active') throw new Error('Esta prenda aún no está disponible.');
      if (SF.colores(p).length && !colorDe(p, color)) throw new Error('Elige un color.');
      if (!size) throw new Error('Elige una talla.');
      color = colorDe(p, color);
      const items = SF.cart.items();
      const line = items.find(i => misma(i, productId, size, color));
      const max = SF.cart.maxQty(productId, size);
      if (!max) throw new Error(`No hay disponibles en talla ${size}.`);
      if (line && line.qty >= max) throw new Error(`Ya tienes en tu carrito todas las disponibles en talla ${size} (${max}).`);
      if (line) line.qty = Math.min(max, line.qty + qty); else items.push({ productId, size, color, qty: Math.min(max, qty) });
      SF.cart.save(items);
      SF.track('add_to_cart', { productId, size, color, qty });
    },
    has: (productId, size, color = '') => SF.cart.items().some(i => misma(i, productId, size, color)),
    setQty(productId, size, qty, color = '') {
      let items = SF.cart.items();
      const line = items.find(i => misma(i, productId, size, color));
      if (!line) return;
      if (qty <= 0) items = items.filter(i => i !== line);
      else {
        // Nunca más de lo que hay en stock en esa talla (ni más de 20, el tope de la base de datos)
        const max = SF.cart.maxQty(productId, size);
        if (qty > max) { SF.toast?.(max ? `Solo hay ${max} disponible${max === 1 ? '' : 's'} en talla ${size}` : 'Esta talla ya no está disponible', 'info'); qty = max; }
        if (qty <= 0) items = items.filter(i => i !== line); else line.qty = qty;
      }
      SF.cart.save(items);
    },
    maxQty(productId, size) { const p = SF.getProduct(productId); const s = p?.stock ? Number(p.stock[size]) : NaN; return Math.min(20, Number.isFinite(s) ? Math.max(0, s) : 10); },
    // Elegir o cambiar el color de una línea que ya está en el carrito (se une con otra igual si existe)
    setColor(productId, size, oldColor, newColor) {
      const p = SF.getProduct(productId); newColor = p ? colorDe(p, newColor) : '';
      if (!newColor) return;
      let items = SF.cart.items();
      const line = items.find(i => misma(i, productId, size, oldColor)); if (!line) return;
      const otra = items.find(i => i !== line && misma(i, productId, size, newColor));
      if (otra) { otra.qty += line.qty; items = items.filter(i => i !== line); } else line.color = newColor;
      SF.cart.save(items);
      return SF.cart.lineKey({ productId, size, color: newColor });
    },
    remove(productId, size, color = '') { SF.cart.save(SF.cart.items().filter(i => !misma(i, productId, size, color))); SF.track('remove_from_cart', { productId, size, color }); },
    clear() { SF.cart.save([]); },

    detailed() {
      return SF.cart.items().map(i => { const p = SF.getProduct(i.productId); return p ? { ...i, product: p, lineTotal: p.price * i.qty } : null; }).filter(Boolean);
    },
    // lugar = { region, city } de la dirección de envío; sin él se usa la del perfil del cliente.
    // El envío depende de la zona (SF.envio, lo ajustan los admins) y la base de datos lo vuelve a calcular.
    totals(lugar) {
      const lines = SF.cart.detailed();
      const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);
      const loyal = SF.loyalty.discountFor(lines);
      const net = subtotal - loyal.discount;
      const z = lugar || SF.envio.delCliente();
      const e = SF.envio.costo({ region: z.region, city: z.city, subtotal: net });
      return { subtotal, discount: loyal.discount, discountedUnits: loyal.units, shipping: e.valor, total: net + e.valor, freeFrom: e.gratisDesde, missingForFree: e.faltaGratis, envio: e };
    },

    mergeGuest() {
      const guest = SF.db.kv.get('cart:guest', []);
      if (guest.length) {
        const items = SF.cart.items();
        guest.forEach(g => { const l = items.find(i => misma(i, g.productId, g.size, g.color)); if (l) l.qty += g.qty; else items.push(g); });
        SF.db.kv.del('cart:guest'); SF.cart.save(items);
      }
      const gw = SF.db.kv.get('wish:guest', []);
      if (gw.length) { SF.db.kv.set(wkey(), [...new Set([...SF.wish.list(), ...gw])]); SF.db.kv.del('wish:guest'); }
      emit();
    },
  };

  SF.wish = {
    list: () => SF.db.kv.get(wkey(), []),
    has: (id) => SF.wish.list().includes(id),
    toggle(id) {
      const l = SF.wish.list(); const on = !l.includes(id);
      SF.db.kv.set(wkey(), on ? [...l, id] : l.filter(x => x !== id));
      SF.track(on ? 'wishlist_add' : 'wishlist_remove', { productId: id }); emit(); return on;
    },
  };

  /* ---------- Tarjeta de fidelidad ----------
     Cada prenda PAGADA = 1 sello. Por cada 9 prendas, la 10.ª tiene 60 % de descuento.
     Solo para clientes con cuenta (la tarjeta va a su nombre). El descuento se aplica
     solo en el carrito, sobre la(s) prenda(s) más económica(s) que caen en el puesto 10.
     La base de datos recalcula lo mismo al crear el pedido: no se puede inventar. */
  const GOAL = 10, PCT = 0.6, PAID = ['paid', 'shipped', 'delivered'];
  SF.loyalty = {
    GOAL, PCT,
    // Sellos = prendas de pedidos pagados, enviados o entregados (vienen de la base de datos)
    stamps() {
      return SF.orders.mine().filter(o => PAID.includes(o.status))
        .reduce((a, o) => a + o.items.reduce((b, i) => b + i.qty, 0), 0);
    },
    pendingUnits() {
      return SF.orders.mine().filter(o => o.status === 'pending_payment')
        .reduce((a, o) => a + o.items.reduce((b, i) => b + i.qty, 0), 0);
    },
    progress() { const s = SF.loyalty.stamps(); return { total: s, inCard: s % GOAL, left: GOAL - 1 - (s % GOAL), rewardNext: s % GOAL === GOAL - 1 }; },
    discountFor(lines) {
      if (!SF.auth.user() || !lines.length) return { discount: 0, units: 0 };
      const before = SF.loyalty.stamps();
      const units = lines.flatMap(l => Array(l.qty).fill(l.product.price)).sort((a, b) => a - b);
      const n = Math.floor((before + units.length) / GOAL) - Math.floor(before / GOAL);
      const discount = units.slice(0, n).reduce((a, p) => a + Math.round(p * PCT), 0);
      return { discount, units: n, before };
    },
  };

  /* ---------- Pago en línea con Wompi ----------
     Pide al servidor el enlace de pago FIRMADO (el monto lo pone el servidor desde la
     base de datos) y lleva al cliente a la ventana segura de Wompi. */
  SF.payOnline = async (number, email) => {
    if (!SF.config.pagosEnLinea) throw new Error('Los pagos en línea aún no están activos.');
    const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 70000); // el servidor gratis puede tardar en despertar
    try {
      const r = await fetch(SF.config.agentUrl + '/pago/iniciar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
        body: JSON.stringify({ number, email: String(email || '').trim().toLowerCase() }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url || !/^https:\/\/checkout\.wompi\.co\/p\/\?/.test(j.url)) throw new Error(j.error || 'No pudimos abrir el pago. Intenta de nuevo.');
      SF.track?.('payment_started', { orderNumber: number, provider: 'wompi' });
      try { sessionStorage.setItem('sf-pay', JSON.stringify({ number, email })); } catch {} // para reintentar desde pago.html

      location.href = j.url;
    } catch (e) {
      throw new Error(e.name === 'AbortError' ? 'El pago está tardando en responder. Intenta de nuevo en un momento.' : e.message);
    } finally { clearTimeout(to); }
  };

  SF.orders = {
    // Crea el pedido en estado "pendiente de pago". La pasarela de pago
    // (Wompi / Mercado Pago / PayU / Stripe…) se conectará en este punto.
    async create({ customer, address, notes, paymentMethod = null }) {
      const lines = SF.cart.detailed(); if (!lines.length) throw new Error('Tu carrito está vacío.');
      const sinColor = lines.find(SF.cart.faltaColor);
      if (sinColor) throw new Error(`Elige el color de "${sinColor.product.name}" en tu carrito antes de pagar.`);
      const t = SF.cart.totals({ region: address?.region || '', city: address?.city || '' }); const u = SF.auth.user();
      const draft = {
        // Número único aunque compren varias personas a la vez (antes era un contador local)
        number: 'SF-' + Date.now().toString(36).toUpperCase().slice(-6),
        userId: u ? u.id : null, customer, address, notes,
        items: lines.map(l => ({ productId: l.productId, name: l.product.name, size: l.size, ...(l.color ? { color: l.color } : {}), qty: l.qty, unitPrice: l.product.price })),
        subtotal: t.subtotal, discount: t.discount, shipping: t.shipping, total: t.total, currency: SF.config.currency.code,
        loyalty: t.discount ? { stampsBefore: SF.loyalty.stamps(), discountedUnits: t.discountedUnits, pct: PCT * 100 } : null,
        status: 'pending_payment', paymentMethod,
      };
      // Primero la base de datos (valida precios y stock); si lo rechaza, el carrito no se toca
      const saved = SF.remote ? await SF.remote.saveOrder(draft, u ? await SF.auth.token() : null) : { ok: true };
      if (!saved.ok) { SF.remote.refresh(); if (u) SF.auth.refreshOrders(); throw new Error(saved.error); }
      const order = { ...draft, id: draft.number, createdAt: new Date().toISOString() };
      SF.track('checkout_order_created', { orderNumber: order.number, total: order.total });
      SF.cart.clear();
      if (u) SF.auth.refreshOrders(); // el perfil y la tarjeta se actualizan desde la base de datos
      return order;
    },
    // Pedidos del cliente con cuenta: vienen de la base de datos (cualquier dispositivo)
    mine() { return SF.auth.user() ? SF.auth.myOrders() : []; },
  };
})();
