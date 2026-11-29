/* =========================================================
   Carrito + favoritos + pedidos.
   El carrito de invitado se fusiona con el del usuario al iniciar sesión.
   ========================================================= */
(function () {
  const listeners = new Set();
  const key = () => { const u = SF.auth.user(); return u ? 'cart:' + u.id : 'cart:guest'; };
  const wkey = () => { const u = SF.auth.user(); return u ? 'wish:' + u.id : 'wish:guest'; };
  const emit = () => listeners.forEach(fn => fn());

  SF.cart = {
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    items: () => SF.db.kv.get(key(), []),
    save(items) { SF.db.kv.set(key(), items); emit(); },
    count: () => SF.cart.items().reduce((a, i) => a + i.qty, 0),

    add(productId, size, qty = 1) {
      const p = SF.getProduct(productId);
      if (!p || p.status !== 'active') throw new Error('Esta prenda aún no está disponible.');
      if (!size) throw new Error('Elige una talla.');
      const items = SF.cart.items();
      const line = items.find(i => i.productId === productId && i.size === size);
      const max = (p.stock && p.stock[size]) || 10;
      if (line) line.qty = Math.min(max, line.qty + qty); else items.push({ productId, size, qty: Math.min(max, qty) });
      SF.cart.save(items);
      SF.track('add_to_cart', { productId, size, qty });
    },
    setQty(productId, size, qty) {
      let items = SF.cart.items();
      const line = items.find(i => i.productId === productId && i.size === size);
      if (!line) return;
      if (qty <= 0) items = items.filter(i => i !== line); else line.qty = qty;
      SF.cart.save(items);
    },
    remove(productId, size) { SF.cart.save(SF.cart.items().filter(i => !(i.productId === productId && i.size === size))); SF.track('remove_from_cart', { productId, size }); },
    clear() { SF.cart.save([]); },

    detailed() {
      return SF.cart.items().map(i => { const p = SF.getProduct(i.productId); return p ? { ...i, product: p, lineTotal: p.price * i.qty } : null; }).filter(Boolean);
    },
    totals() {
      const lines = SF.cart.detailed();
      const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);
      const loyal = SF.loyalty.discountFor(lines);
      const net = subtotal - loyal.discount;
      const { flat, freeFrom } = SF.config.shipping;
      const shipping = net <= 0 || net >= freeFrom ? 0 : flat;
      return { subtotal, discount: loyal.discount, discountedUnits: loyal.units, shipping, total: net + shipping, freeFrom, missingForFree: Math.max(0, freeFrom - net) };
    },

    mergeGuest() {
      const guest = SF.db.kv.get('cart:guest', []);
      if (guest.length) {
        const items = SF.cart.items();
        guest.forEach(g => { const l = items.find(i => i.productId === g.productId && i.size === g.size); if (l) l.qty += g.qty; else items.push(g); });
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
      const t = SF.cart.totals(); const u = SF.auth.user();
      const draft = {
        // Número único aunque compren varias personas a la vez (antes era un contador local)
        number: 'SF-' + Date.now().toString(36).toUpperCase().slice(-6),
        userId: u ? u.id : null, customer, address, notes,
        items: lines.map(l => ({ productId: l.productId, name: l.product.name, size: l.size, qty: l.qty, unitPrice: l.product.price })),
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
