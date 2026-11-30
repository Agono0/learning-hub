import { describe, expect, it } from 'vitest'
import { registerServiceWorker } from '../src/platform/pwa'
import { appLog } from '../src/lib/log'

;(globalThis as { window?: unknown }).window = globalThis

describe('service worker registration (spec 25/10 PLAT-154)', () => {
  it('does nothing outside production', async () => {
    expect(await registerServiceWorker({ production: false, register: async () => 1 })).toBe(false)
  })
  it('registers /sw.js in production', async () => {
    let url = ''
    const ok = await registerServiceWorker({
      production: true,
      register: async (u) => {
        url = u
      },
    })
    expect(ok).toBe(true)
    expect(url).toBe('/sw.js')
  })
  it('a failure is a quiet warning with the error name only', async () => {
    appLog.clear()
    const ok = await registerServiceWorker({
      production: true,
      register: async () => {
        throw new TypeError('secret path /x')
      },
    })
    expect(ok).toBe(false)
    const e = appLog.entries().at(-1)
    expect(e?.code).toBe('sw.register')
    expect(e?.fields).toEqual({ name: 'TypeError' })
  })
})
