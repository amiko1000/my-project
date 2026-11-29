// Service worker: האתר נטען תמיד מהרשת (כדי שעדכונים יופיעו מיד),
// ועותק שמור משמש רק כשאין אינטרנט.
const CACHE = 'app-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Firebase וכו' — ישירות לרשת
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

// לחיצה על התראה — פותחת את אפליקציית הניהול
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const w = list.find((c) => c.url.includes('admin.html'));
    return w ? w.focus() : self.clients.openWindow('admin.html');
  }));
});
