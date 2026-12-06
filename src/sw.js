const scope = new URL(self.registration.scope)
const cachePrefix = `roulette-app:${scope.pathname}:`
const cacheName = cachePrefix + manifest.revision
const index = new URL('index.html', scope)

self.addEventListener('install', event => {
  const requests = manifest.files.map(file => new Request(new URL(file, scope), { cache: 'reload' }))
  event.waitUntil(caches.open(cacheName)
    .then(cache => cache.addAll(requests))
    .then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys
      .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
      .map(key => caches.delete(key))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return
  const appNavigation = request.mode === 'navigate'
    && (url.pathname === scope.pathname || url.pathname === index.pathname)
  event.respondWith(caches.open(cacheName)
    .then(cache => cache.match(appNavigation ? index.href : request, { ignoreVary: true }))
    .then(response => response ?? fetch(request)))
})
