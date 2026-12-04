/**
 * CAP-27 through the real service worker with a mocked chrome: a clip from a private window carries
 * the mark on its payload, never joins the site list, and a private clip is not sent past loopback.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  basesForRequest,
  buildClipCapture,
  buildSavePage,
  isLoopbackBase,
  sendOutcome,
} from '../src/capture'

type Listener = (...a: unknown[]) => unknown
let menuListener: Listener
let commandListener: Listener
let posts: { url: string; body: Record<string, unknown> }[]
let store: Record<string, unknown>
let activeTab: { url: string; title: string; incognito: boolean }

async function load() {
  vi.resetModules()
  posts = []
  store = {}
  const noop = { addListener: () => {} }
  ;(globalThis as Record<string, unknown>).chrome = {
    runtime: {
      onInstalled: noop,
      onStartup: noop,
      getURL: (p: string) => p,
      id: 'x',
      getManifest: () => ({ version: '0.1.0' }),
    },
    contextMenus: {
      create: () => {},
      removeAll: (cb?: () => void) => cb?.(),
      onClicked: { addListener: (l: Listener) => (menuListener = l) },
    },
    commands: { onCommand: { addListener: (l: Listener) => (commandListener = l) } },
    action: { setBadgeText: async () => {} },
    alarms: { create: () => {}, onAlarm: noop },
    tabs: { onUpdated: noop, query: async () => [activeTab], update: async () => ({}) },
    webNavigation: { onBeforeNavigate: noop },
    storage: {
      local: {
        get: async (keys?: string[]) =>
          Object.fromEntries(Object.entries(store).filter(([k]) => !keys || keys.includes(k))),
        set: async (items: Record<string, unknown>) => void Object.assign(store, items),
        remove: async () => {},
      },
      onChanged: noop,
    },
    declarativeNetRequest: { getDynamicRules: async () => [], updateDynamicRules: async () => {} },
  }
  vi.stubGlobal('fetch', async (url: string, init?: { body?: string }) => {
    posts.push({ url, body: JSON.parse(String(init?.body ?? '{}')) })
    return new Response('{}', { status: 200 })
  })
  await import('../src/service-worker')
}
const flush = async () => {
  for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0))
}

beforeEach(() => {
  activeTab = { url: 'https://example.com/a', title: 'A', incognito: false }
})

describe('the private flag reaches the payload', () => {
  it('builds a clip with privateContext only when the tab is private', () => {
    const normal = buildClipCapture({ pageUrl: 'https://example.com/a', title: 'A' })
    const priv = buildClipCapture({ pageUrl: 'https://example.com/a', title: 'A', incognito: true })
    expect((normal?.body as Record<string, unknown>).privateContext).toBeUndefined()
    expect((priv?.body as Record<string, unknown>).privateContext).toBe(true)
  })

  it('saves a private tab as a marked inbox clip, not an unmarked reader item', () => {
    expect(buildSavePage({ url: 'https://example.com/a', title: 'A' })?.path).toBe(
      '/api/reading/ingest',
    )
    const priv = buildSavePage({ url: 'https://example.com/a', title: 'A', incognito: true })
    expect(priv?.path).toBe('/api/hud/capture')
    expect((priv?.body as Record<string, unknown>).privateContext).toBe(true)
  })

  it('a context menu clip from a private window posts the mark and counts no site', async () => {
    await load()
    menuListener(
      { menuItemId: 'lh-clip-inbox', pageUrl: 'https://example.com/a' },
      { url: 'https://example.com/a', title: 'A', incognito: true },
    )
    await flush()
    expect(posts).toHaveLength(1)
    expect(posts[0]!.body.privateContext).toBe(true)
    expect(store.clipCounts).toBeUndefined()
    expect(store.lastClip).toBeUndefined()
  })

  it('the save-page command in a private window posts a marked clip and counts no site', async () => {
    activeTab = { ...activeTab, incognito: true }
    await load()
    commandListener('save-page')
    await flush()
    expect(posts[0]!.url).toContain('/api/hud/capture')
    expect(posts[0]!.body.privateContext).toBe(true)
    expect(store.clipCounts).toBeUndefined()
  })

  it('a normal window clip is unmarked and counted against its site', async () => {
    await load()
    commandListener('save-page')
    await flush()
    expect(posts[0]!.body.privateContext).toBeUndefined()
    expect(store.clipCounts).toEqual({ 'https://example.com': 1 })
  })

  it('refuses a flashcard from a private window', async () => {
    await load()
    menuListener(
      { menuItemId: 'lh-create-card', selectionText: 'x', pageUrl: 'https://example.com/a' },
      { url: 'https://example.com/a', title: 'A', incognito: true },
    )
    await flush()
    expect(posts).toEqual([])
  })
})

describe('a private clip stays on this device', () => {
  const bases = ['http://127.0.0.1:47615', 'http://localhost:3000', 'https://app.example.com']

  it('only loopback bases are candidates for a private request', () => {
    const priv = buildClipCapture({ pageUrl: 'https://example.com/a', incognito: true })!
    const normal = buildClipCapture({ pageUrl: 'https://example.com/a' })!
    expect(basesForRequest(bases, priv)).toEqual(bases.slice(0, 2))
    expect(basesForRequest(bases, normal)).toEqual(bases)
    expect(isLoopbackBase('https://app.example.com')).toBe(false)
  })

  it('never reaches a remote app address, and stays queued instead of being refused', async () => {
    const priv = buildClipCapture({ pageUrl: 'https://example.com/a', incognito: true })!
    const calls: string[] = []
    const outcome = await sendOutcome(
      (async (url: string) => {
        calls.push(url)
        return new Response('{}', { status: 200 })
      }) as unknown as typeof fetch,
      ['https://app.example.com'],
      priv,
    )
    expect(calls).toEqual([])
    expect(outcome.kind).toBe('offline')
  })
})
