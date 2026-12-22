const CACHE_NAME = 'agon-pwa-cache-v10';
const SHARE_CACHE_NAME = 'agon-shared-import';
const SHARE_CACHE_KEY = '/__agon_pending_import__';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.png',
  '/favicon-32.png',
  '/favicon.ico',
  '/logo-light.png',
  '/logo-dark.png',
  '/app-icon.png',
  '/app-icon-192.png',
  '/app-icon-512.png'
];

// Install: Cache essential shell assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Strategy
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Receber arquivo compartilhado via Web Share Target (ex: exportar CSV do Hevy para o Agon)
  if (event.request.method === 'POST' && url.searchParams.has('share')) {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const file = formData.get('file');
          const text = formData.get('text');
          let payload = null;

          if (file && typeof file === 'object' && typeof file.text === 'function') {
            payload = {
              name: file.name || 'shared.csv',
              content: await file.text()
            };
          } else if (typeof text === 'string' && text.trim()) {
            payload = {
              name: 'shared.csv',
              content: text
            };
          }

          if (payload) {
            const shareCache = await caches.open(SHARE_CACHE_NAME);
            await shareCache.put(
              SHARE_CACHE_KEY,
              new Response(JSON.stringify(payload), {
                headers: { 'Content-Type': 'application/json' }
              })
            );
          }
        } catch (err) {
          console.error('Erro ao processar arquivo compartilhado:', err);
        }
        return Response.redirect('/app/evolucao?share=1', 303);
      })()
    );
    return;
  }

  // Não cachear requisições para APIs do Supabase ou endpoints não-GET
  if (event.request.method !== 'GET' || url.hostname.includes('supabase.co')) {
    return;
  }

  // Navegação: Network first, fallback to cached index.html
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/index.html') || caches.match('/'))
    );
    return;
  }

  // Assets estáticos (CSS, JS, Fonts, Imagens): Stale While Revalidate
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});

// Notification click: focar ou abrir o app ao tocar em um lembrete de treino
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/app');
      }
    })
  );
});
