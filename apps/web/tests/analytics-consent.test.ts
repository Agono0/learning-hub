/**
 * The analytics gate, in both directions.
 *
 * `privacy.telemetry` is the switch a person sees on settings > privacy: it defaulted to off and
 * nothing read it. `privacy.analytics.mode` is the device key the analytics module read on its
 * own: it defaulted to on and no screen rendered a control for it. So the app told everyone the
 * counts were off while sending them, and the one control a person could reach did nothing.
 *
 * The first case is the control. It proves this harness can say yes, so every `false` below is the
 * gate refusing rather than a module that cannot run here: a test that can only pass has not been
 * tested.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => new Map<string, unknown>())

vi.mock('@/lib/settings-store', () => ({
  readStoredSetting: (key: string) => store.get(key),
  useStoredSetting: () => undefined,
  writeStoredSetting: (key: string, value: unknown) => void store.set(key, value),
}))

vi.mock('@/lib/device', () => ({
  getDeviceIdentity: () => ({ deviceId: 'device-1', name: 'test', platform: 'web' }),
}))

import { analyticsEnabled } from '../src/lib/analytics'

const set = (telemetry: boolean | undefined, mode: string | undefined) => {
  store.clear()
  if (telemetry !== undefined) store.set('privacy.telemetry', telemetry)
  if (mode !== undefined) store.set('privacy.analytics.mode', mode)
}

beforeEach(() => {
  // `config()` treats a test process as inert, which is right in production and useless here: the
  // cases below have to reach the consent gate past it. An empty VITEST is falsy, so the guard reads
  // it as "not a test" and the gate is what decides.
  vi.stubEnv('VITEST', '')
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('NEXT_PUBLIC_UMAMI_HOST', 'https://stats.example.test')
  vi.stubEnv('NEXT_PUBLIC_UMAMI_WEBSITE_ID', 'site-1')
  vi.stubGlobal('window', {
    location: { hostname: 'app.example.test' },
    screen: { width: 1280, height: 800 },
  })
  vi.stubGlobal('navigator', { doNotTrack: null, language: 'en', userAgent: 'test' })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  store.clear()
})

describe('whether a request may leave the device', () => {
  it('sends when the switch is on and the device key is on', () => {
    set(true, 'on')
    expect(analyticsEnabled()).toBe(true)
  })

  it('sends nothing when the visible switch is off, whatever the device key says', () => {
    // The defect: the switch said off, the device key said on, and the counts went out anyway.
    set(false, 'on')
    expect(analyticsEnabled()).toBe(false)
  })

  it('sends nothing when the device key says off, even with the switch on', () => {
    set(true, 'off')
    expect(analyticsEnabled()).toBe(false)
  })

  it('sends nothing when the switch was never written', () => {
    set(undefined, 'on')
    expect(analyticsEnabled()).toBe(false)
  })

  it('reads a device key it does not recognise as off', () => {
    set(true, 'yes')
    expect(analyticsEnabled()).toBe(false)
  })

  it('sends nothing when the browser asks not to be tracked', () => {
    set(true, 'on')
    vi.stubGlobal('navigator', { doNotTrack: '1', language: 'en', userAgent: 'test' })
    expect(analyticsEnabled()).toBe(false)
  })

  it('sends nothing when the browser sets Global Privacy Control', () => {
    set(true, 'on')
    vi.stubGlobal('navigator', {
      doNotTrack: null,
      globalPrivacyControl: true,
      language: 'en',
      userAgent: 'test',
    })
    expect(analyticsEnabled()).toBe(false)
  })

  it('sends nothing when the deployment has no collection endpoint', () => {
    set(true, 'on')
    vi.stubEnv('NEXT_PUBLIC_UMAMI_HOST', '')
    expect(analyticsEnabled()).toBe(false)
  })

  it('sends nothing from a test process', () => {
    set(true, 'on')
    vi.stubEnv('VITEST', 'true')
    expect(analyticsEnabled()).toBe(false)
  })
})
