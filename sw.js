/* Live chat service worker — push notifications only (no offline cache). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) {}
  const title = d.title || 'Live chat';
  const opts = {
    body: d.body || '',
    tag: d.tag || undefined,
    renotify: !!d.renotify,
    requireInteraction: !!d.requireInteraction,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    data: { url: d.url || './' }
  };
  e.waitUntil((async () => {
    // Don't double-buzz for a new message if that chat is already open and focused
    if (d.kind === 'msg' && d.url) {
      const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const c of cs) {
        if (c.focused && c.visibilityState === 'visible' && c.url.includes(d.url)) return;
      }
    }
    await self.registration.showNotification(title, opts);
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const raw = (e.notification.data && e.notification.data.url) || './';
  const url = new URL(raw, self.registration.scope).href;
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cs) {
      if ('focus' in c) {
        try { await c.navigate(url); } catch (_) {}
        return c.focus();
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  })());
});
