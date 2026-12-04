/**
 * CPA-006 and CPA-007 through the real service worker with a mocked chrome: the menu and the
 * keyboard command reach the same gate, a refused page sends nothing and shows the badge.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Listener = (...a: unknown[]) => unknown
let menuListener: Listener
let commandListener: Listener
let posts: string[]
let badges: string[]
let activeTab: { url: string; title: string }

async function load() {
  vi.resetModules()
  posts = []
  badges = []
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
    action: { setBadgeText: async (d: { text: string }) => void badges.push(d.text) },
    alarms: { create: () => {}, onAlarm: noop },
    tabs: { onUpdated: noop, query: async () => [activeTab], update: async () => ({}) },
    webNavigation: { onBeforeNavigate: noop },
    storage: {
      local: { get: async () => ({}), set: async () => {}, remove: async () => {} },
      onChanged: noop,
    },
    declarativeNetRequest: { getDynamicRules: async () => [], updateDynamicRules: async () => {} },
  }
  vi.stubGlobal('fetch', async (_u: unknown, init?: { body?: string }) => {
    posts.push(String(init?.body ?? ''))
    return new Response('{}', { status: 200 })
  })
  await import('../src/service-worker')
}
const flush = async () => {
  for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0))
}

beforeEach(() => {
  activeTab = { url: 'https://example.com/a', title: 'A' }
})

describe('restricted pages and the save command', () => {
  it('a menu save on a browser store page sends nothing and shows the badge', async () => {
    await load()
    menuListener(
      { menuItemId: 'lh-save-reader', pageUrl: 'https://chromewebstore.google.com/detail/x' },
      { url: 'https://chromewebstore.google.com/detail/x', title: 'x' },
    )
    await flush()
    expect(posts).toEqual([])
    expect(badges).toEqual(['!'])
  })

  it('the save-page command saves the active tab through the same builder', async () => {
    await load()
    commandListener('save-page')
    await flush()
    expect(posts.length).toBeGreaterThan(0)
    expect(posts.join('')).toContain('example.com/a')
    expect(badges).toEqual([])
  })

  it('the command on a chrome:// page sends nothing', async () => {
    activeTab = { url: 'chrome://extensions', title: 'e' }
    await load()
    commandListener('save-page')
    await flush()
    expect(posts).toEqual([])
    expect(badges).toEqual(['!'])
  })

  it('an unknown command does nothing', async () => {
    await load()
    commandListener('something-else')
    await flush()
    expect(posts).toEqual([])
  })
})
