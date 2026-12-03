/** @file packages/core/tests/stale.test.ts — saying how old what you are reading is (OFS-005). */
import { describe, expect, it } from 'vitest'
import {
  needsRefresh,
  offlineLabel,
  staleness,
  stalenessLabel,
  stalenessLabelKey,
  zoneLabel,
} from '../src/offlineuse/stale'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

describe('staleness', () => {
  it('counts minutes under an hour', () => {
    expect(staleness(0, 5 * MINUTE)).toEqual({ bucket: 'fresh', units: 5 })
    expect(staleness(0, 0)).toEqual({ bucket: 'fresh', units: 0 })
  })

  it('counts hours and days', () => {
    expect(staleness(0, 3 * HOUR)).toEqual({ bucket: 'hour', units: 3 })
    expect(staleness(0, 2 * DAY)).toEqual({ bucket: 'day', units: 2 })
    expect(staleness(0, 20 * DAY)).toEqual({ bucket: 'older', units: 2 })
  })

  it('never guesses when the time is unknown', () => {
    expect(staleness(null, 1000)).toEqual({ bucket: 'unknown', units: null })
    expect(staleness(Number.NaN, 1000)).toEqual({ bucket: 'unknown', units: null })
    expect(stalenessLabel(staleness(null, 0))).toEqual({
      key: 'a16.offline.stale.unknown',
      params: {},
    })
  })

  it('does not go negative when a clock is ahead', () => {
    expect(staleness(5000, 1000)).toEqual({ bucket: 'fresh', units: 0 })
  })
})

describe('labels', () => {
  it('has a key per bucket', () => {
    expect(stalenessLabelKey('fresh')).toBe('a16.offline.stale.fresh')
    expect(stalenessLabelKey('hour')).toBe('a16.offline.stale.hours')
    expect(stalenessLabelKey('older')).toBe('a16.offline.stale.weeks')
  })

  it('offers a refresh once the data is more than a minute old', () => {
    expect(needsRefresh({ bucket: 'fresh', units: 0 })).toBe(false)
    expect(needsRefresh({ bucket: 'hour', units: 1 })).toBe(true)
    expect(needsRefresh({ bucket: 'unknown', units: null })).toBe(true)
  })

  it('says offline only when offline', () => {
    expect(offlineLabel(false)).toEqual({ key: 'a16.offline.label.offline' })
    expect(offlineLabel(true)).toBeNull()
  })

  it('names the zone the reader is in, not the server', () => {
    expect(zoneLabel('Africa/Cairo')).toEqual({
      key: 'a16.offline.stale.zone',
      params: { zone: 'Africa/Cairo' },
    })
  })
})
