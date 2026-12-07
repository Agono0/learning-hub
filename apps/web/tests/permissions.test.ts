import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

async function load(tauri = false) {
  vi.resetModules()
  vi.doMock('@/lib/transport', () => ({ isTauri: tauri }))
  return import('@/platform/permissions')
}

function stubBrowser(opts: {
  permission?: 'default' | 'granted' | 'denied' | null
  request?: () => Promise<string>
  ua?: string
  store?: Map<string, string>
}) {
  const store = opts.store ?? new Map<string, string>()
  const shown: Array<[string, unknown]> = []
  const win: Record<string, unknown> = {
    localStorage: {
      getItem: (k: string) => (store.has(k) ? (store.get(k) as string) : null),
      setItem: (k: string, v: string) => void store.set(k, v),
    },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }
  if (opts.permission !== null) {
    class Notification {
      static permission = opts.permission ?? 'default'
      static requestPermission = opts.request ?? (async () => 'granted')
      constructor(title: string, o: unknown) {
        shown.push([title, o])
      }
    }
    win.Notification = Notification
    vi.stubGlobal(Notification.name, Notification)
  }
  vi.stubGlobal('window', win)
  vi.stubGlobal('navigator', { userAgent: opts.ua ?? 'Mozilla/5.0 (X11; Linux)' })
  return { store, shown, win }
}

describe('platform permissions adapter (web)', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.doUnmock('@/lib/transport')
  })

  it('currentPlatform: web in a browser; android/ios/desktop inside the Tauri shell by user agent', async () => {
    stubBrowser({})
    expect((await load(false)).currentPlatform()).toBe('web')
    stubBrowser({ ua: 'Mozilla/5.0 (Linux; Android 14)' })
    expect((await load(true)).currentPlatform()).toBe('android')
    stubBrowser({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17)' })
    expect((await load(true)).currentPlatform()).toBe('ios')
    stubBrowser({ ua: 'Mozilla/5.0 (Windows NT 10.0)' })
    expect((await load(true)).currentPlatform()).toBe('desktop')
  })

  it('requestPermission(notifications): granted stays granted, denied is not re-prompted', async () => {
    const request = vi.fn(async () => 'granted')
    stubBrowser({ permission: 'granted', request })
    const p = await load()
    expect(await p.requestPermission('notifications')).toBe('granted')
    stubBrowser({ permission: 'denied', request })
    const p2 = await load()
    expect(await p2.requestPermission('notifications')).toBe('denied')
    expect(request).not.toHaveBeenCalled()
  })

  it('requestPermission prompts when undecided and maps the answer; a rejecting prompt is denied', async () => {
    stubBrowser({ permission: 'default', request: async () => 'granted' })
    expect(await (await load()).requestPermission('notifications')).toBe('granted')
    stubBrowser({ permission: 'default', request: async () => 'denied' })
    expect(await (await load()).requestPermission('notifications')).toBe('denied')
    stubBrowser({
      permission: 'default',
      request: async () => {
        throw new Error('blocked')
      },
    })
    expect(await (await load()).requestPermission('notifications')).toBe('denied')
  })

  it('requestPermission is unsupported when the browser has no Notification API', async () => {
    stubBrowser({ permission: null })
    expect(await (await load()).requestPermission('notifications')).toBe('unsupported')
  })

  it('push rides on the notification permission', async () => {
    stubBrowser({ permission: 'default', request: async () => 'granted' })
    expect(await (await load()).requestPermission('push')).toBe('granted')
  })

  it('manual capabilities cannot be requested and are never reported granted', async () => {
    stubBrowser({ permission: 'granted' })
    const p = await load()
    expect(await p.requestPermission('exact_alarms')).toBe('unsupported')
    expect(await p.requestPermission('battery_optimization')).toBe('unsupported')
    const snap = await p.detectPermissions()
    expect(snap.exact_alarms).toBe('unsupported') // web: not a web capability
    expect(snap.battery_optimization).toBe('unsupported')
  })

  it('detectPermissions maps Notification.permission, default meaning undetermined', async () => {
    stubBrowser({ permission: 'default' })
    expect((await (await load()).detectPermissions()).notifications).toBe('undetermined')
    stubBrowser({ permission: 'denied' })
    expect((await (await load()).detectPermissions()).notifications).toBe('denied')
    stubBrowser({ permission: null })
    expect((await (await load()).detectPermissions()).notifications).toBe('unsupported')
  })

  it('deliverLocalNotification shows with tag, only when granted', async () => {
    const { shown } = stubBrowser({ permission: 'granted' })
    const p = await load()
    expect(await p.deliverLocalNotification('T', 'body text', { tag: 'session' })).toBe(true)
    expect(shown[0]![0]).toBe('T')
    expect(shown[0]![1]).toMatchObject({ body: 'body text', tag: 'session', icon: '/icon-192.png' })
    stubBrowser({ permission: 'denied' })
    expect(await (await load()).deliverLocalNotification('T', 'body text')).toBe(false)
  })

  it('sendTestNotification is false until granted', async () => {
    stubBrowser({ permission: 'default' })
    expect(await (await load()).sendTestNotification()).toBe(false)
    stubBrowser({ permission: 'granted' })
    expect(await (await load()).sendTestNotification()).toBe(true)
  })

  it('ask preferences round-trip through localStorage and survive corruption', async () => {
    const { store } = stubBrowser({})
    const p = await load()
    expect(p.getPermissionPrefs()).toMatchObject({ decisions: {}, lastAskedAt: {} })
    p.recordPermissionDecision('notifications', 'never')
    expect(p.getPermissionPrefs().decisions.notifications).toBe('never')
    store.set('lh-permission-prefs', '{broken')
    // The whole shape, not a subset: a caller reads `prefs.claims[id]`, and the corrupt and
    // no-window fallbacks used to come back without it (issue #5682).
    expect(p.getPermissionPrefs()).toEqual({ decisions: {}, lastAskedAt: {}, claims: {} })
    p.recordPermissionDecision('notifications', 'later')
    expect(p.resetPermissionPrefs()).toEqual({ decisions: {}, lastAskedAt: {}, claims: {} })
    expect(p.getPermissionPrefs()).toEqual({ decisions: {}, lastAskedAt: {}, claims: {} })
  })

  it('onPermissionsMaybeChanged unsubscribes both listeners', async () => {
    const { win } = stubBrowser({})
    const doc = { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() }
    vi.stubGlobal('document', doc)
    const listener = vi.fn()
    const stop = (await load()).onPermissionsMaybeChanged(listener)
    const handler = (win.addEventListener as ReturnType<typeof vi.fn>).mock.calls[0]![1] as () => void
    handler()
    expect(listener).toHaveBeenCalledTimes(1)
    doc.visibilityState = 'hidden'
    handler()
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
    expect(win.removeEventListener).toHaveBeenCalledWith('focus', handler)
    expect(doc.removeEventListener).toHaveBeenCalledWith('visibilitychange', handler)
  })
})
