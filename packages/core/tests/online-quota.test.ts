/**
 * Publish quotas (spec 07.03 MKT-204): per key limits, updates counted, reset times named, and a
 * key paused after three bursts in a day.
 */
import { describe, expect, it } from 'vitest'
import {
  checkPublish,
  DAY_MS,
  HOUR_MS,
  LIMITS,
  quotaLine,
  recordBurst,
  type QuotaState,
} from '../src/online/quota'

const now = 1_700_000_000_000

function state(over: Partial<QuotaState> = {}): QuotaState {
  return {
    liveItems: 0,
    publishTimes: [],
    versionTimes: [],
    bytes: 0,
    bursts: [],
    pausedUntil: null,
    ...over,
  }
}

describe('the limits (MKT-204 rules 1 to 3)', () => {
  it('publishes when nothing is used', () => {
    expect(checkPublish(state(), 1024, now)).toBeNull()
  })

  it('refuses past 20 live items', () => {
    expect(checkPublish(state({ liveItems: LIMITS.liveItems }), 0, now)).toMatchObject({
      limit: 'live_items',
    })
  })

  it('counts updates toward five publishes an hour and names the reset', () => {
    const times = [now - 10_000, now - 20_000, now - 30_000, now - 40_000, now - 50_000]
    const refusal = checkPublish(state({ publishTimes: times }), 0, now)
    expect(refusal).toEqual({ limit: 'publishes_per_hour', resetAt: now - 50_000 + HOUR_MS })
  })

  it('forgets publishes older than an hour', () => {
    const times = Array.from({ length: 5 }, (_, i) => now - HOUR_MS - i)
    expect(checkPublish(state({ publishTimes: times }), 0, now)).toBeNull()
  })

  it('refuses past ten versions of one item a day', () => {
    const times = Array.from({ length: 10 }, (_, i) => now - i * 1000)
    expect(checkPublish(state({ versionTimes: times }), 0, now)).toMatchObject({
      limit: 'versions_per_day',
    })
  })

  it('refuses when the stored bytes would pass 5 MB', () => {
    expect(checkPublish(state({ bytes: LIMITS.bytesPerKey - 10 }), 11, now)).toMatchObject({
      limit: 'bytes',
    })
    expect(checkPublish(state({ bytes: LIMITS.bytesPerKey - 10 }), 10, now)).toBeNull()
  })
})

describe('bursts and pauses (MKT-204 rule 6)', () => {
  it('pauses the key on the third burst in a day', () => {
    let current = recordBurst(state(), now - 2000)
    current = recordBurst(current, now - 1000)
    expect(current.pausedUntil).toBeNull()
    current = recordBurst(current, now)
    expect(current.pausedUntil).toBe(now + LIMITS.pauseMs)
    expect(checkPublish(current, 0, now + 1)).toEqual({
      limit: 'publishes_per_hour',
      resetAt: now + LIMITS.pauseMs,
    })
  })

  it('lets the key publish again once the pause ends', () => {
    const paused = state({ pausedUntil: now - 1 })
    expect(checkPublish(paused, 0, now)).toBeNull()
  })

  it('forgets bursts older than a day', () => {
    const old = state({ bursts: [now - DAY_MS - 1, now - DAY_MS - 2] })
    expect(recordBurst(old, now).pausedUntil).toBeNull()
  })
})

describe('the quota line (MKT-204 rule 7)', () => {
  it('shows what is used and what is left this hour', () => {
    const line = quotaLine(
      state({ liveItems: 4, bytes: 1024, publishTimes: [now - 1000, now - HOUR_MS - 1] }),
      now,
    )
    expect(line).toEqual({
      itemsUsed: 4,
      itemsLimit: 20,
      bytesUsed: 1024,
      bytesLimit: 5 * 1024 * 1024,
      publishesLeft: 4,
    })
  })
})
