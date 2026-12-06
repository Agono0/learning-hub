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
const OFFLINE_URL = '/offline'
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

// A notification tap opens a route the app has a screen for, and nothing else. The list mirrors
// `CHANNEL_DEEP_LINK` in packages/core/src/notification-center/gate.ts. A worker cannot import it,
// so the list is repeated here and `tests/sw-notification-click-url.test.ts` reads that map and
// asserts the two are equal: a second list nobody checks drifts silently, and the drift would be
// a tap that opens the wrong screen.
const NOTIFICATION_ROUTES = [
  '/billing',
  '/comments',
  '/courses',
  '/curriculum',
  '/exam-prep',
  '/focus',
  '/forms',
  '/ideas',
  '/inbox',
  '/leagues',
  '/metrics',
  '/review',
]
// `target` is the only query parameter a notification link carries (buildDeepLink in the same
// module). Every other key is dropped rather than forwarded.
const NOTIFICATION_QUERY_KEYS = ['target']
// Where a tap goes when its URL does not pass. A tap is never silently dead: an unvalidated link
// opens the app's own entry route instead.
const NOTIFICATION_FALLBACK_ROUTE = '/'

/**
 * The URL a notification tap may open.
 *
 * Parsed against the worker's own origin as a fixed base, so a protocol-relative `//host/path`
 * resolves to that host and is then refused by the origin check instead of being read as a path.
 * The path must equal one of NOTIFICATION_ROUTES exactly - not a prefix, not `startsWith` - and
 * only allow-listed query keys survive. Anything else becomes the fallback.
 */
function safeNotificationUrl(raw) {
  const origin = self.location.origin
  const fallback = origin + NOTIFICATION_FALLBACK_ROUTE
  let parsed
  try {
    parsed = new URL(String(raw === undefined || raw === null ? '' : raw), origin + '/')
  } catch (error) {
    return fallback
  }
  if (parsed.origin !== origin) return fallback
  const path = parsed.pathname.length > 1 ? parsed.pathname.replace(/\/+$/, '') : '/'
  if (NOTIFICATION_ROUTES.indexOf(path) === -1) return fallback
  const query = new URLSearchParams()
  parsed.searchParams.forEach((value, key) => {
    if (NOTIFICATION_QUERY_KEYS.indexOf(key) !== -1) query.append(key, value)
  })
  const search = query.toString()
  return origin + path + (search ? '?' + search : '')
}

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

/**
 * Bytes the caches this worker owns hold: the sum of every stored response's size. A response
 * carries its size in content-length when the server sent one and in its body otherwise; an opaque
 * or unreadable one counts as zero, so the number is a floor and never an overstatement.
 */
async function ownedCacheBytes() {
  const names = (await caches.keys()).filter((k) => k.startsWith('lh-sw-'))
  let total = 0
  for (const name of names) {
    const cache = await caches.open(name)
    const keys = await cache.keys()
    for (const req of keys) {
      try {
        const res = await cache.match(req)
        if (!res) continue
        const declared = Number(res.headers.get('content-length'))
        if (declared > 0) total += declared
        else total += (await res.clone().arrayBuffer()).byteLength
      } catch (e) {
        // An unreadable entry adds nothing.
      }
    }
  }
  return total
}

/** Deletes every cache this worker owns (Clear offline data, sign out). Returns the bytes freed. */
async function clearOwnedCaches() {
  const bytes = await ownedCacheBytes()
  const keys = await caches.keys()
  await Promise.all(keys.filter((k) => k.startsWith('lh-sw-')).map((k) => caches.delete(k)))
  return bytes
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
      clearOwnedCaches().then((bytes) => {
        if (event.ports && event.ports[0]) event.ports[0].postMessage({ ok: true, bytes })
      }),
    )
  }
  // The capture outbox asks how much room clearing would give back before it decides to clear.
  if (type === 'lh-cache-bytes') {
    event.waitUntil(
      ownedCacheBytes().then((bytes) => {
        if (event.ports && event.ports[0]) event.ports[0].postMessage({ bytes })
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
  const url = safeNotificationUrl(data.url)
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
