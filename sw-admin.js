/* =========================================================
   SF URBAN — Avisos del panel (service worker)
   Solo recibe los avisos de compra y los muestra en el celular / computador,
   aunque el panel esté cerrado. No guarda ni intercepta nada de la página.
   ========================================================= */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  const title = d.title || 'SF Urban';
  e.waitUntil((async () => {
    // Si el panel está abierto, se le avisa también para que actualice la campana y la lista
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    wins.forEach(w => w.postMessage({ tipo: 'sf-aviso', aviso: d }));
    await self.registration.showNotification(title, {
      body: d.body || '', tag: d.tag || 'sf-aviso', renotify: true,
      icon: 'icono-panel-192.png', badge: 'icono-panel-badge.png',
      data: { url: d.url || 'admin.html' }, vibrate: [120, 60, 120],
    });
    if (self.navigator && 'setAppBadge' in self.navigator) { try { await self.navigator.setAppBadge(); } catch {} }
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || 'admin.html', self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const panel = wins.find(w => new URL(w.url).pathname.endsWith('/admin.html'));
    if (panel) { await panel.focus(); panel.postMessage({ tipo: 'sf-abrir', url }); return; }
    await self.clients.openWindow(url);
  })());
});
