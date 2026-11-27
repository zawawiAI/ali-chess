const CACHE_NAME = __CACHE_NAME__;
const PRECACHE = __PRECACHE__;
const ROOT = new URL('./', self.registration.scope);
const HOME = new URL('index.html', ROOT).href;
const assets = new Set(PRECACHE.map((file) => new URL(file, ROOT).href));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => {
    return cache.addAll([...assets].map((url) => new Request(url, { cache: 'reload' })));
  }));
});

self.addEventListener('activate', (event) => {
  const prefix = CACHE_NAME.slice(0, CACHE_NAME.lastIndexOf(':') + 1);
  event.waitUntil(caches.keys().then((names) => Promise.all(
    names.filter((name) => name.startsWith(prefix) && name !== CACHE_NAME).map((name) => caches.delete(name))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isHome = request.mode === 'navigate' && url.origin === ROOT.origin
    && (url.pathname === ROOT.pathname || url.pathname === new URL(HOME).pathname);
  if (isHome || assets.has(url.href)) {
    event.respondWith(caches.open(CACHE_NAME).then(async (cache) => {
      const key = isHome ? HOME : url.href;
      // Precached files have one static representation, even when a host varies responses by Origin.
      return await cache.match(key, { ignoreVary: true }) ?? fetch(isHome ? HOME : request);
    }));
  }
});
