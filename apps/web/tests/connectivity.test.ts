/**
 * @file apps/web/tests/connectivity.test.ts
 * @description One connection state, honestly derived and held through a flap (spec 16.15 ODN-001,
 * ODN-002).
 *
 * The failure this guards against is a banner that lies in either direction: silent when the API is
 * down on a working network, and blinking when the link flaps for a second.
 */

import { describe, expect, it } from 'vitest'
import {
  bannerFor,
  INITIAL_CONNECTION,
  keepsQueuedWrites,
  observeConnection,
  type ConnectionSignals,
} from '../src/platform/connectivity'

const signals = (over: Partial<ConnectionSignals> = {}): ConnectionSignals => ({
  platformOnline: true,
  probeReachable: true,
  apiReachable: true,
  ...over,
})

describe('the state is derived from three signals, not from one (ODN-001)', () => {
  it('is online when the platform, the probe and our API all answer', () => {
    const result = observeConnection({ ...signals(), previous: INITIAL_CONNECTION, nowMs: 0 })
    expect(result.visible).toBe('online')
    expect(result.banner).toBe('none')
  })

  it('is offline only when the platform and the probe agree', () => {
    const result = observeConnection({
      ...signals({ platformOnline: false, probeReachable: false, apiReachable: false }),
      previous: INITIAL_CONNECTION,
      nowMs: 0,
    })
    expect(result.visible).toBe('offline')
    expect(result.banner).toBe('offline')
  })

  it('is a server problem, not an offline reader, when the probe answers but our API does not', () => {
    const result = observeConnection({
      ...signals({ platformOnline: true, probeReachable: true, apiReachable: false }),
      previous: INITIAL_CONNECTION,
      nowMs: 0,
    })
    expect(result.visible).toBe('server_down')
    expect(result.banner).toBe('server')
  })

  it('does not claim offline for a device that says it is online while nothing answers', () => {
    const result = observeConnection({
      ...signals({ platformOnline: true, probeReachable: false, apiReachable: false }),
      previous: INITIAL_CONNECTION,
      nowMs: 0,
    })
    expect(result.visible).not.toBe('offline')
  })
})

describe('a flapping link does not make the banner blink (ODN-002)', () => {
  it('moves the state on the first change and says so', () => {
    const result = observeConnection({
      ...signals({ platformOnline: false, probeReachable: false, apiReachable: false }),
      previous: INITIAL_CONNECTION,
      nowMs: 1_000,
    })
    expect(result.changed).toBe(true)
    expect(result.next.stable).toBe('offline')
  })

  it('holds the visible state once the link has changed four times in a minute', () => {
    let state = INITIAL_CONNECTION
    // Four changes inside the window: online -> offline -> online -> offline -> online.
    const flips = [false, true, false, true]
    flips.forEach((online, index) => {
      state = observeConnection({
        ...signals({ platformOnline: online, probeReachable: online, apiReachable: online }),
        previous: state,
        nowMs: index * 1_000,
      }).next
    })
    // The state has flipped enough times that the next change is held.
    const held = observeConnection({
      ...signals({ platformOnline: false, probeReachable: false, apiReachable: false }),
      previous: state,
      nowMs: 5_000,
    })
    expect(held.changed).toBe(false)
    expect(held.visible).toBe(state.stable)
  })

  it('reports no change when the state stays put', () => {
    const result = observeConnection({ ...signals(), previous: INITIAL_CONNECTION, nowMs: 9_000 })
    expect(result.changed).toBe(false)
  })
})

describe('the banner follows the state', () => {
  it('has one banner per state and none for online', () => {
    expect(bannerFor('online')).toBe('none')
    expect(bannerFor('offline')).toBe('offline')
    expect(bannerFor('server_down')).toBe('server')
  })
})

describe('a queued write waits instead of failing (ODN-004)', () => {
  it('keeps the write while the connection is anything but online', () => {
    expect(keepsQueuedWrites('offline')).toBe(true)
    expect(keepsQueuedWrites('server_down')).toBe(true)
    expect(keepsQueuedWrites('online')).toBe(false)
  })
})
