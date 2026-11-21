/**
 * BM Forex Hub Admin Portal — Progressive Web App Service Worker
 * Version: 4.0.0 (Cache: bm-admin-shell-v4)
 *
 * STRICT SECURITY ARCHITECTURE:
 * - Application Shell Caching ONLY (HTML shell, CSS, UI scripts, official brand assets).
 * - ABSOLUTELY ZERO caching of database queries, Supabase REST responses, KYC records,
 *   financial transactions, trader accounts, auth tokens, or administrative audit logs.
 * - When network is offline, securely renders offline.html without exposing stale private records.
 */

const CACHE_NAME = 'bm-admin-shell-v4';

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
  'js/theme.js',
  'js/motion.js',
  'js/admin-kyc.js',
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

// Install: Cache essential application shell assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL_ASSETS).catch((err) => {
        console.warn('[Admin SW] Pre-caching non-fatal asset warning:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean old caches and claim clients immediately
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

// Fetch: Secure routing and network policies
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // 1. NON-GET REQUESTS -> Always network only
  if (request.method !== 'GET') {
    return;
  }

  // 2. STRICT SECURITY GATE: Never cache private data or database endpoints
  const isPrivateEndpoint =
    url.hostname.includes('supabase.co') ||
    url.pathname.includes('/rest/v1/') ||
    url.pathname.includes('/auth/v1/') ||
    url.pathname.includes('/api/') ||
    url.pathname.endsWith('.php') ||
    url.searchParams.has('action') ||
    request.headers.has('Authorization');

  if (isPrivateEndpoint) {
    // Direct network pass-through — never touch Cache Storage
    return;
  }

  // 3. Navigation requests -> Network first with offline.html fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => {
        return caches.match('offline.html').then((res) => {
          return res || caches.match('./offline.html');
        });
      })
    );
    return;
  }

  // 4. Static assets (CSS, JS, Fonts, Images) -> Cache-first with network fallback
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }

        // Cache valid static responses
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // Return null or placeholder if network is unavailable
        return null;
      });
    })
  );
});
