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
// v2: the page cache stopped storing error responses, every put is awaited, and
// both caches are trimmed. The bump also drops the v1 caches on activate, which
// may hold a cached 500 or a page nobody visits any more.
const VERSION = 'lh-sw-v2'
const STATIC_CACHE = `${VERSION}-static`
const PAGE_CACHE = `${VERSION}-pages`
const API_CACHE = `${VERSION}-api`
const OFFLINE_URL = '/offline.html'
// Entry caps. `caches.keys()` returns keys in insertion order, so dropping from
// the front is oldest-written-first. It is not true LRU (a cache hit does not
// move an entry), which is fine here: what it prevents is a phone accumulating
// every visited route and every API URL forever.
const MAX_PAGES = 40
const MAX_API = 200

// A saved API copy is a snapshot, not the current answer. Past a day it stops
// being "the last saved copy" and starts being a claim about a state nobody
// checked, so it is dropped instead of served.
const MAX_API_AGE_MS = 24 * 60 * 60 * 1000

// An API GET with one of these query parameters is a search or a typed query; each keystroke would
// add an entry, so it is never cached (spec 17.65 SWK-001 rule 4).
const UNCACHED_QUERY_PARAMS = ['q', 'search']

/** True when the request URL carries a query parameter that must not be cached. */
function hasUncachedQuery(url) {
  return UNCACHED_QUERY_PARAMS.some((name) => url.searchParams.has(name))
}

/** True when a cached API copy is too old to present as saved data. */
function isStaleCopy(cachedAtHeader, now) {
  const cachedAt = Number(cachedAtHeader)
  if (!Number.isFinite(cachedAt) || cachedAt <= 0) return true
  return now - cachedAt > MAX_API_AGE_MS
}

/** The response to store, carrying the moment it was stored. */
function stampCopy(res, now) {
  const headers = new Headers(res.headers)
  headers.set('x-lh-cached-at', String(now))
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}

/** Drop the oldest entries until the cache holds at most `max`. */
async function trimCache(cache, max) {
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - max; i += 1) {
    await cache.delete(keys[i])
  }
}

/** Deletes every cache this worker owns (Clear offline data, sign out). */
async function clearOwnedCaches() {
  const keys = await caches.keys()
  await Promise.all(keys.filter((k) => k.startsWith('lh-sw-')).map((k) => caches.delete(k)))
}

self.addEventListener('message', (event) => {
  const type = event.data && event.data.type
  // The update banner posts this once the reader chooses to reload, and never
  // before: it is the only way a waiting worker takes over (PWS-003).
  if (type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting())
  }
  if (type === 'lh-clear-caches') {
    event.waitUntil(
      clearOwnedCaches().then(() => {
        if (event.ports && event.ports[0]) event.ports[0].postMessage({ ok: true })
      }),
    )
  }
})

self.addEventListener('install', (event) => {
  // No skipWaiting() here on purpose (PWS-003). A worker that activates while
  // tabs are open hands them a bundle they did not load, mid-capture. It waits,
  // the page announces it, and it activates only when the reader asks.
  event.waitUntil(caches.open(PAGE_CACHE).then((cache) => cache.add(OFFLINE_URL)))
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
          // Content-hashed, so a good copy never goes stale. Await the put so
          // the worker is not torn down before the entry lands.
          if (res.ok) await cache.put(req, res.clone())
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
          // Cache only a page that actually rendered. An error page or a
          // redirect stored here would be served as this route's offline copy
          // and would outlive the outage that produced it.
          if (res.ok && !res.redirected) {
            const cache = await caches.open(PAGE_CACHE)
            await cache.put(req, res.clone())
            await trimCache(cache, MAX_PAGES)
          }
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
    // A search or typed query is a different URL on every keystroke; leave it to the network.
    if (hasUncachedQuery(url)) return
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req)
          if (res.ok) {
            const cache = await caches.open(API_CACHE)
            await cache.put(req, stampCopy(res.clone(), Date.now()))
            await trimCache(cache, MAX_API)
          }
          return res
        } catch {
          const cache = await caches.open(API_CACHE)
          const hit = await cache.match(req)
          if (hit) {
            if (!isStaleCopy(hit.headers.get('x-lh-cached-at'), Date.now())) return hit
            // Too old to pass as saved data. Drop it and answer as offline, so
            // the screen reports a failed read instead of an ancient number.
            await cache.delete(req)
          }
          return new Response(JSON.stringify({ ok: false, error: 'offline' }), {
            status: 503,
            headers: { 'content-type': 'application/json' },
          })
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
