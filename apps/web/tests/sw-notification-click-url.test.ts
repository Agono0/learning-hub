/**
 * A notification tap opens a route the app has a screen for, and nothing else.
 *
 * `apps/web/public/sw.js` runs the tap in the worker, where there is no app router to route the
 * URL through, so the worker narrows the URL itself before it opens anything: same-origin only,
 * the path equal to a route the notification centre actually links to, and only the query keys a
 * deep link carries. A URL that fails any of those opens the app's entry route instead of a page
 * that does not exist.
 *
 * The allow-list is a second copy of `CHANNEL_DEEP_LINK` (a worker cannot import core), so the
 * last test here reads that map and asserts the two lists are equal: a copy nobody checks drifts,
 * and the drift is a tap that lands on the wrong screen or on a 404.
 *
 * Every case runs the real `sw.js` in a vm sandbox and dispatches the real `notificationclick`
 * event, so it proves the URL the browser is handed rather than the presence of a line.
 */
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import { CHANNEL_DEEP_LINK, buildDeepLink } from '@learning-hub/core/notification-center/gate'

const src = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
const ORIGIN = 'https://app.test'
const FALLBACK = `${ORIGIN}/`

type Handler = (event: unknown) => void

function runWorker(openClients: { url: string }[] = []) {
  const handlers = new Map<string, Handler[]>()
  const opened: string[] = []
  const navigated: string[] = []

  const clients = openClients.map((client) => ({
    url: client.url,
    navigate: async (url: string) => {
      navigated.push(url)
    },
    focus: async () => undefined,
  }))

  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, handler: Handler) => {
      handlers.set(type, [...(handlers.get(type) ?? []), handler])
    },
    skipWaiting: async () => undefined,
    clients: {
      claim: async () => undefined,
      matchAll: async () => clients,
      openWindow: async (url: string) => {
        opened.push(url)
        return null
      },
    },
    registration: { showNotification: async () => undefined },
  }

  const cache = {
    add: async () => undefined,
    put: async () => undefined,
    match: async () => undefined,
    keys: async () => [],
    delete: async () => true,
  }

  const sandbox = {
    self,
    caches: {
      open: async () => cache,
      keys: async () => [],
      delete: async () => true,
    },
    fetch: async () => {
      throw new TypeError('Failed to fetch')
    },
    Response,
    Headers,
    Request,
    URL,
    URLSearchParams,
    console,
  }

  vm.createContext(sandbox)
  vm.runInContext(src, sandbox)

  const tap = async (data: Record<string, unknown> | undefined) => {
    const waits: Promise<unknown>[] = []
    const event = {
      notification: { close: () => undefined, data },
      waitUntil: (p: Promise<unknown>) => waits.push(p),
      respondWith: (p: Promise<Response>) => waits.push(p),
    }
    for (const handler of handlers.get('notificationclick') ?? []) handler(event)
    await Promise.all(waits)
  }

  return { tap, opened, navigated, sandbox }
}

/** The URL a tap with this payload hands the browser. */
async function tapUrl(data: Record<string, unknown> | undefined) {
  const worker = runWorker()
  await worker.tap(data)
  expect(worker.opened).toHaveLength(1)
  return worker.opened[0]
}

describe('a notification tap opens a route the app has a screen for', () => {
  it('opens a route the notification centre links to, with its target', async () => {
    expect(await tapUrl({ url: '/review?target=42' })).toBe(`${ORIGIN}/review?target=42`)
  })

  it('refuses a URL on another origin', async () => {
    expect(await tapUrl({ url: 'https://evil.example/review?target=42' })).toBe(FALLBACK)
  })

  it('refuses a protocol-relative URL, which resolves to another host', async () => {
    expect(await tapUrl({ url: '//evil.example/review' })).toBe(FALLBACK)
  })

  it('refuses a path that only starts with a route', async () => {
    expect(await tapUrl({ url: '/reviews' })).toBe(FALLBACK)
    expect(await tapUrl({ url: '/reviewer/today' })).toBe(FALLBACK)
  })

  it('refuses a same-origin path the notification centre never links to', async () => {
    expect(await tapUrl({ url: '/admin/users' })).toBe(FALLBACK)
  })

  it('drops a query key a deep link does not carry', async () => {
    expect(await tapUrl({ url: '/review?target=42&next=https://evil.example' })).toBe(
      `${ORIGIN}/review?target=42`,
    )
  })

  it('opens the entry route when the payload carries no URL at all', async () => {
    expect(await tapUrl({})).toBe(FALLBACK)
    expect(await tapUrl(undefined)).toBe(FALLBACK)
    expect(await tapUrl({ url: '' })).toBe(FALLBACK)
  })

  it('opens the entry route rather than a page that does not exist', async () => {
    // The alternative to a fallback is a tap that appears to do nothing at all.
    const worker = runWorker()
    await worker.tap({ url: 'javascript:alert(1)' })
    expect(worker.opened).toEqual([FALLBACK])
  })

  it('validates the URL in the navigate path too, not only openWindow', async () => {
    const worker = runWorker([{ url: `${ORIGIN}/focus` }])
    await worker.tap({ url: 'https://evil.example/review' })
    expect(worker.navigated).toEqual([FALLBACK])
    expect(worker.opened).toEqual([])
  })

  it('focuses an open window and sends it to the deep link', async () => {
    const worker = runWorker([{ url: `${ORIGIN}/focus` }])
    await worker.tap({ url: '/leagues?target=9' })
    expect(worker.navigated).toEqual([`${ORIGIN}/leagues?target=9`])
    expect(worker.opened).toEqual([])
  })
})

describe('the worker list matches the notification centre', () => {
  it('lists exactly the routes CHANNEL_DEEP_LINK sends people to', async () => {
    const { sandbox } = runWorker()
    const workerRoutes: string[] = Array.from(vm.runInContext('NOTIFICATION_ROUTES', sandbox))
    const coreRoutes = [...new Set(Object.values(CHANNEL_DEEP_LINK))].sort()
    expect([...workerRoutes].sort()).toEqual(coreRoutes)
    expect(new Set(workerRoutes).size).toBe(workerRoutes.length)
  })

  it('opens every deep link the notification centre builds', async () => {
    const worker = runWorker()
    const open = vm.runInContext('safeNotificationUrl', worker.sandbox) as (raw: unknown) => string
    for (const channel of Object.keys(CHANNEL_DEEP_LINK) as (keyof typeof CHANNEL_DEEP_LINK)[]) {
      expect(open(buildDeepLink(channel, 42))).toBe(
        `${ORIGIN}${CHANNEL_DEEP_LINK[channel]}?target=42`,
      )
      expect(open(buildDeepLink(channel))).toBe(`${ORIGIN}${CHANNEL_DEEP_LINK[channel]}`)
    }
  })
})
