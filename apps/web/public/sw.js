/*
 * Learning HUB service worker — offline-first app shell.
 *
 * Strategy:
 * - Navigations: network-first, fall back to the cached shell/offline page so
 *   the app opens without a connection (review sessions keep working off the
 *   last-loaded bundle; API writes queue errors visibly, honestly).
 * - Static assets (/_next/static, icons): cache-first — they are content-hashed.
 * - Same-origin API GETs: network-first with cache fallback (read-only offline).
 * - Non-GET API calls: never cached; failures surface to the UI as usual.
 */
const VERSION = 'lh-sw-v2'
const STATIC_CACHE = `${VERSION}-static`
const PAGE_CACHE = `${VERSION}-pages`
const API_CACHE = `${VERSION}-api`
const OFFLINE_URL = '/offline.html'
// Entry caps (spec 17.65 SWK-001 rule 3): oldest entries leave first.
const PAGE_CACHE_MAX = 50
const API_CACHE_MAX = 100
// An API GET with one of these query parameters is a search or a typed query; each keystroke would
// add an entry, so it is never cached (rule 4).
const UNCACHED_QUERY_PARAMS = ['q', 'search']

/** True when the request URL carries a query parameter that must not be cached. */
function hasUncachedQuery(url) {
  return UNCACHED_QUERY_PARAMS.some((name) => url.searchParams.has(name))
}

/** Writes a response and trims the cache to `max` entries, removing the oldest first. */
async function putTrimmed(cacheName, req, res, max) {
  const cache = await caches.open(cacheName)
  await cache.put(req, res)
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - max; i += 1) await cache.delete(keys[i])
}

/** Deletes every cache this worker owns (Clear offline data, sign out). */
async function clearOwnedCaches() {
  const keys = await caches.keys()
  await Promise.all(keys.filter((k) => k.startsWith('lh-sw-')).map((k) => caches.delete(k)))
}

self.addEventListener('message', (event) => {
  const type = event.data && event.data.type
  if (type === 'lh-clear-caches') {
    event.waitUntil(
      clearOwnedCaches().then(() => {
        if (event.ports && event.ports[0]) event.ports[0].postMessage({ ok: true })
      }),
    )
  }
})

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGE_CACHE)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Immutable build assets — cache first.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icon')) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req)
        if (hit) return hit
        try {
          const res = await fetch(req)
          if (res.ok) cache.put(req, res.clone())
          return res
        } catch {
          return new Response('', { status: 504 })
        }
      }),
    )
    return
  }

  // Navigations — network first, offline shell as the floor.
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req)
          if (res.ok) await putTrimmed(PAGE_CACHE, req, res.clone(), PAGE_CACHE_MAX)
          return res
        } catch {
          const cache = await caches.open(PAGE_CACHE)
          return (
            (await cache.match(req)) ||
            (await cache.match(OFFLINE_URL)) ||
            new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain' } })
          )
        }
      })(),
    )
    return
  }

  // Same-origin API GETs — network first, cached copy when offline.
  if (url.pathname.startsWith('/api/')) {
    if (hasUncachedQuery(url)) return
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req)
          if (res.ok) await putTrimmed(API_CACHE, req, res.clone(), API_CACHE_MAX)
          return res
        } catch {
          const cache = await caches.open(API_CACHE)
          const hit = await cache.match(req)
          return (
            hit ||
            new Response(JSON.stringify({ ok: false, error: 'offline' }), {
              status: 503,
              headers: { 'content-type': 'application/json' },
            })
          )
        }
      })(),
    )
  }
})

// Web-push receives the payload pushed by the reminder engine (Phase 7).
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { title: 'Learning HUB', body: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Learning HUB', {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: data.tag || 'lh-reminder',
      data: { url: data.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const data = event.notification.data || {}
  const url = data.url || '/'
  event.waitUntil(
    Promise.all([
      // Engagement telemetry (F-08④): fire-and-forget, never blocks or delays
      // opening the app — a failed POST must not make a notification click fail.
      fetch('/api/reminders/click', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          reminderLogId: data.reminderLogId,
          kind: data.kind,
          actionUrl: url,
        }),
      }).catch(() => {}),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        for (const client of clients) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.navigate(url)
            return client.focus()
          }
        }
        return self.clients.openWindow(url)
      }),
    ]),
  )
})
