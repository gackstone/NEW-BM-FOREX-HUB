/**
 * BM Forex Hub Admin Portal — Progressive Web App Service Worker
 * Version: 5.0.0 (Cache: bm-admin-shell-v5)
 *
 * STRICT SECURITY & FRESHNESS ARCHITECTURE:
 * - Zero interception or caching of Supabase (*.supabase.co), REST (/rest/v1/),
 *   Auth (/auth/v1/), Realtime (/realtime/v1/), Storage (/storage/v1/), or API (/api/) requests.
 * - Network-First policy for all HTML, JS, and CSS files so code fixes and updates
 *   reach signed-in administrators immediately without serving stale scripts.
 * - Offline fallback exclusively when network is unreachable.
 */

const CACHE_NAME = 'bm-admin-shell-v5';

const APP_SHELL_ASSETS = [
  './',
  'index.html',
  'login.html',
  'offline.html',
  'manifest.webmanifest',
  'manifest.json',
  'BM-ForexHub-Logo-Circle.png',
  'logo.png',
  'css/admin.css',
  'css/theme-light.css',
  'css/motion.css',
  'css/admin-contacts.css',
  'css/admin-email.css',
  'css/admin-mobile.css',
  'js/admin.js',
  'js/admin-email.js',
  'js/admin-contacts.js',
  'js/admin-ai.js',
  'js/admin-kyc.js',
  'js/theme.js',
  'js/motion.js',
  'js/pwa-install.js',
  'icons/favicon-16x16.png',
  'icons/favicon-32x32.png',
  'icons/icon-48x48.png',
  'icons/icon-72x72.png',
  'icons/icon-96x96.png',
  'icons/icon-128x128.png',
  'icons/icon-144x144.png',
  'icons/icon-152x152.png',
  'icons/icon-180x180.png',
  'icons/icon-192x192.png',
  'icons/icon-256x256.png',
  'icons/icon-384x384.png',
  'icons/icon-512x512.png',
  'icons/maskable-icon-192x192.png',
  'icons/maskable-icon-512x512.png'
];

// Install: Pre-cache shell assets and activate immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL_ASSETS).catch((err) => {
        console.warn('[Admin SW] Pre-caching non-fatal asset warning:', err);
      });
    })
  );
});

// Activate: Delete all old caches and claim clients immediately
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

// Allow client pages to trigger skipWaiting on demand
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Fetch: Network-first for code/HTML, direct pass-through for Supabase/APIs
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // 1. NON-GET REQUESTS -> Always network pass-through
  if (request.method !== 'GET') {
    return;
  }

  // 2. STRICT BYPASS GATE: Never intercept or cache Supabase, cross-origin, or API requests
  const isBypassedEndpoint =
    url.origin !== self.location.origin ||
    url.hostname.includes('supabase.co') ||
    url.pathname.includes('/rest/v1/') ||
    url.pathname.includes('/auth/v1/') ||
    url.pathname.includes('/realtime/v1/') ||
    url.pathname.includes('/storage/v1/') ||
    url.pathname.includes('/api/') ||
    url.pathname.endsWith('.php') ||
    url.searchParams.has('action') ||
    request.headers.has('Authorization');

  if (isBypassedEndpoint) {
    return;
  }

  // 3. Navigation requests (HTML pages) -> Network-first with offline.html fallback
  if (request.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return networkResponse;
        })
        .catch(() => {
          return caches.match(request, { ignoreSearch: true }).then((cached) => {
            if (cached) return cached;
            return caches.match('offline.html').then((res) => res || caches.match('./offline.html'));
          });
        })
    );
    return;
  }

  // 4. JavaScript & CSS assets -> Network-first (NEVER cache-first) so updates apply immediately
  if (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return networkResponse;
        })
        .catch(() => {
          return caches.match(request, { ignoreSearch: true });
        })
    );
    return;
  }

  // 5. Static media assets (icons, images, manifests) -> Stale-while-revalidate
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse || null);

      return cachedResponse || fetchPromise;
    })
  );
});
