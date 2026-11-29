/* global OFFLINE_BUILD */
importScripts('./offline-assets.js')

const prefix = 'tarilka:' + self.registration.scope + ':'
const shell = prefix + OFFLINE_BUILD.version
const media = prefix + 'images'
const root = new URL('./', self.registration.scope)
const featured = [1, 2, 3, 4, 5, 6, 11].map((id) => 'food/' + id + '.webp')

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shell).then((cache) =>
    cache.addAll(['./', './index.html', 'favicon.png', ...OFFLINE_BUILD.files, ...featured]
      .map((file) => new URL(file, root).href)),
  ))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith(prefix) && key !== shell && key !== media)
    .map((key) => caches.delete(key)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin === root.origin && url.pathname === '/api/session') return
  if (url.href.startsWith(root.href)) {
    event.respondWith(caches.open(shell).then(async (cache) => {
      if (request.mode === 'navigate') {
        return await cache.match(new URL('index.html', root)) ?? fetch(request)
      }
      return await cache.match(request) ?? fetch(request)
    }))
  } else if (url.origin === 'https://cdn.dummyjson.com' && request.destination === 'image') {
    event.respondWith(caches.open(media).then(async (cache) => {
      const saved = await cache.match(request)
      if (saved) return saved
      const response = await fetch(request)
      if (response.ok || response.type === 'opaque') {
        await cache.put(request, response.clone()).catch(() => undefined)
      }
      return response
    }))
  }
})
