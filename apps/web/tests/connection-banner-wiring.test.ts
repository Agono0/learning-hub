/**
 * The banner and the platform report are one computation (T5, spec 16.15 ODN-001/ODN-002).
 *
 * `OfflineBanner` used to read `navigator.onLine` itself, so a device on a working network whose API
 * was down showed nothing, and the whole engine in `platform/connectivity.ts` was test-only. The
 * banner now asks the engine, and the report's connection section renders the same answer. These
 * tests pin both halves: the signal convention that keeps the reader-visible behaviour unchanged
 * while no probe exists, and the fact that the component asks the engine rather than the browser.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  INITIAL_CONNECTION,
  connectionBasisOf,
  connectionSignalsOf,
  observeConnection,
  shellSignals,
} from '@/platform/connectivity'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const bannerSource = readFileSync(join(WEB, 'src/ui/OfflineBanner.tsx'), 'utf8')

describe('the shell signals', () => {
  it('hands the engine nothing it did not measure', () => {
    const signals = shellSignals(true)
    expect(signals.probeReachable).toBeNull()
    expect(signals.apiReachable).toBeNull()
    expect(connectionBasisOf(signals)).toBe('platform-only')
  })

  it('lets the platform answer stand in for the signals nothing produces yet', () => {
    expect(connectionSignalsOf(shellSignals(true))).toEqual({
      platformOnline: true,
      probeReachable: true,
      apiReachable: true,
    })
    expect(connectionSignalsOf(shellSignals(false))).toEqual({
      platformOnline: false,
      probeReachable: false,
      apiReachable: false,
    })
  })

  it('keeps the behaviour the banner had: offline exactly when the platform says so', () => {
    const at = (platformOnline: boolean) =>
      observeConnection({
        ...connectionSignalsOf(shellSignals(platformOnline)),
        previous: INITIAL_CONNECTION,
        nowMs: 1_000,
      })
    expect(at(false).banner).toBe('offline')
    expect(at(false).visible).toBe('offline')
    expect(at(true).banner).toBe('none')
    expect(at(true).visible).toBe('online')
  })

  it('counts a partly measured state as partial, not as measured', () => {
    expect(
      connectionBasisOf({ platformOnline: true, probeReachable: true, apiReachable: null }),
    ).toBe('partial')
  })
})

describe('the flap window', () => {
  it('shows the first drop immediately, and holds the state when the link keeps flipping', () => {
    let state = INITIAL_CONNECTION
    const drop = (observed: 'online' | 'offline', nowMs: number) => {
      const result = observeConnection({
        platformOnline: observed === 'online',
        probeReachable: observed === 'online',
        apiReachable: observed === 'online',
        previous: state,
        nowMs,
      })
      state = result.next
      return result
    }
    expect(drop('offline', 1_000).banner).toBe('offline')
    expect(drop('online', 2_000).banner).toBe('none')
    expect(drop('offline', 3_000).banner).toBe('offline')
    // The fourth change inside one window is held: the banner stays where the reader last saw it.
    const held = drop('online', 4_000)
    expect(held.changed).toBe(false)
    expect(held.banner).toBe('offline')
  })
})

describe('the banner component', () => {
  it('asks the engine rather than reading the connection state itself', () => {
    expect(bannerSource).toContain('observeConnection(')
    expect(bannerSource).toContain('connectionSignalsOf(')
    // `navigator.onLine` survives only as the platform signal handed to the engine: the component
    // keeps no state of its own from it.
    expect(bannerSource).toContain('shellSignals(navigator.onLine !== false)')
    expect(bannerSource).not.toContain('setOffline(')
  })

  it('carries the engine state between observations, so the flap window can hold', () => {
    expect(bannerSource).toContain('INITIAL_CONNECTION')
    expect(bannerSource).toContain('previous.current')
  })

  it('shows the server notice as its own words, not as an offline notice', () => {
    expect(bannerSource).toContain("banner === 'server' ? 'server' : 'offline'")
  })
})
