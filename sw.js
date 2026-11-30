/* ============================================================================
   Abu Bahaa Showroom - Service Worker v17
   - Single precise static cache (one entry per file, query strings normalized away)
   - Network-First with 4s timeout for same-origin app files (instant cache fallback on slow mobile)
   - Firestore / Firebase / QR / any API traffic is NEVER cached
   - Small separate runtime cache (fonts + images only) so the offline demo keeps its look
   - Old caches (v1..v16 and anything unknown) are deleted on activate
   ============================================================================ */

const SW_VERSION = 'v17';
const STATIC_CACHE = `abu-bahaa-showroom-${SW_VERSION}`;
const RUNTIME_CACHE = `abu-bahaa-runtime-${SW_VERSION}`;
const NETWORK_TIMEOUT_MS = 4000;
const RUNTIME_MAX_ENTRIES = 80;

// Exact static asset list (no query strings: cache keys are normalized so each file is stored once)
const ASSETS_TO_CACHE = [
  './index.html',
  './manifest.json',
  './logo.jpg',
  './css/tailwind.min.css',
  './css/theme.css',
  './css/components.css',
  './css/print.css',
  './js/config.js',
  './js/storage.js',
  './js/models.js',
  './js/auth.js',
  './js/repository.js',
  './js/firebase.js',
  './js/print-engine.js',
  './js/ui-catalog.js',
  './js/ui-car-details.js',
  './js/ui-customer-modals.js',
  './js/ui-admin-drawer.js',
  './js/ui-admin-tools.js',
  './js/app.js'
];

const NEVER_CACHE_HOSTS = [
  'firestore.googleapis.com',
  'firebasestorage.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'www.gstatic.com',
  'api.qrserver.com'
];

const RUNTIME_ALLOWED_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

/** Same-origin cache key without query/hash; directory URLs map to index.html */
function toStaticKey(rawUrl) {
  const u = new URL(rawUrl, self.location.href);
  let path = u.pathname;
  if (path.endsWith('/')) path += 'index.html';
  return u.origin + path;
}

// 1. Install: fetch every asset fresh from the server (bypass HTTP cache) and store it once
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await Promise.all(
        ASSETS_TO_CACHE.map(async (asset) => {
          const res = await fetch(new Request(asset, { cache: 'reload' }));
          if (!res || !res.ok) throw new Error(`SW install failed for ${asset}`);
          await cache.put(toStaticKey(asset), res);
        })
      );
      await self.skipWaiting();
    })()
  );
});

// 2. Activate: delete every cache that is not the current v17 pair, then take control
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

async function trimRuntimeCache() {
  const cache = await caches.open(RUNTIME_CACHE);
  const keys = await cache.keys();
  if (keys.length > RUNTIME_MAX_ENTRIES) {
    await Promise.all(keys.slice(0, keys.length - RUNTIME_MAX_ENTRIES).map((k) => cache.delete(k)));
  }
}

/** Network-First with a timeout: serve cached copy after 4s (or on failure), keep updating in background */
function networkFirstWithTimeout(event, req, key) {
  const fetchAndCache = fetch(req).then(async (res) => {
    if (res && res.ok && res.type === 'basic') {
      const cache = await caches.open(STATIC_CACHE);
      await cache.put(key, res.clone());
    }
    return res;
  });
  event.waitUntil(fetchAndCache.catch(() => {}));

  return new Promise((resolve) => {
    let settled = false;
    const finish = (res) => {
      if (!settled && res) {
        settled = true;
        clearTimeout(timer);
        resolve(res);
      }
    };

    const timer = setTimeout(async () => {
      const cached = await caches.match(key);
      finish(cached);
    }, NETWORK_TIMEOUT_MS);

    fetchAndCache
      .then((res) => finish(res))
      .catch(async () => {
        const cached = (await caches.match(key)) || (req.mode === 'navigate' ? await caches.match(toStaticKey('./index.html')) : null);
        if (cached) {
          finish(cached);
        } else if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(Response.error());
        }
      });
  });
}

/** Stale-while-revalidate for fonts/images (separate runtime cache, never includes API traffic) */
async function runtimeStaleWhileRevalidate(event, req) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(req);
  const refresh = fetch(req)
    .then(async (res) => {
      if (res && (res.ok || res.type === 'opaque')) {
        await cache.put(req, res.clone());
        trimRuntimeCache();
      }
      return res;
    })
    .catch(() => null);
  event.waitUntil(refresh);
  return cached || (await refresh) || Response.error();
}

// 3. Fetch routing
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;

  const url = new URL(req.url);

  // Never touch database / auth / QR / Firebase SDK traffic
  if (NEVER_CACHE_HOSTS.includes(url.hostname)) return;

  // Same-origin app files: Network-First (4s timeout) with normalized single-entry cache keys
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirstWithTimeout(event, req, toStaticKey(req.url)));
    return;
  }

  // External fonts and images only: runtime cache so the offline demo keeps typography and car photos
  if (RUNTIME_ALLOWED_HOSTS.includes(url.hostname) || req.destination === 'image') {
    event.respondWith(runtimeStaleWhileRevalidate(event, req));
  }
});
