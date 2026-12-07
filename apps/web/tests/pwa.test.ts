import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerServiceWorker, isPushSupported } from '@/platform/pwa'

const warn = vi.hoisted(() => vi.fn())
vi.mock('@/lib/log', () => ({ appLog: { warn, info: vi.fn(), error: vi.fn(), debug: vi.fn() } }))

describe('service-worker registration', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    warn.mockClear()
  })

  it('does nothing without a window (server render)', async () => {
    const register = vi.fn()
    expect(await registerServiceWorker({ register, production: true })).toBe(false)
    expect(register).not.toHaveBeenCalled()
  })

  it('does not register outside production, where HMR and a caching worker fight', async () => {
    vi.stubGlobal('window', {})
    const register = vi.fn()
    expect(await registerServiceWorker({ register, production: false })).toBe(false)
    expect(register).not.toHaveBeenCalled()
  })

  it('registers /sw.js in production and reports true', async () => {
    vi.stubGlobal('window', {})
    const register = vi.fn().mockResolvedValue({})
    expect(await registerServiceWorker({ register, production: true })).toBe(true)
    expect(register).toHaveBeenCalledWith('/sw.js')
  })

  it('a failed registration is a quiet warning with the error name only, not a throw', async () => {
    vi.stubGlobal('window', {})
    const register = vi.fn().mockRejectedValue(new TypeError('secret detail'))
    expect(await registerServiceWorker({ register, production: true })).toBe(false)
    expect(warn).toHaveBeenCalledWith('sw.register', 'log.sw_register_failed', {
      name: 'TypeError',
    })
  })

  it('returns false when the browser has no service worker support', async () => {
    vi.stubGlobal('window', {})
    vi.stubGlobal('navigator', {})
    expect(await registerServiceWorker({ production: true })).toBe(false)
  })
})

describe('isPushSupported', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('needs service worker, PushManager and Notification together', () => {
    vi.stubGlobal('navigator', { serviceWorker: {} })
    vi.stubGlobal('window', { PushManager: {}, Notification: {} })
    expect(isPushSupported()).toBe(true)
    vi.stubGlobal('window', { PushManager: {} })
    expect(isPushSupported()).toBe(false)
  })
  it('is false without a window', () => {
    expect(isPushSupported()).toBe(false)
  })
})
