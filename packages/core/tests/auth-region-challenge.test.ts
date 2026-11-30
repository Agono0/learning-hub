/**
 * A session's region and the check a change raises (PRM-352): a coarse label only, the first
 * region stored without a question, a different region asking, an impossible jump asking with the
 * stronger reason, a refusal ending the session, and the data dropped after 30 days.
 */
import { describe, expect, it } from 'vitest'
import {
  CHALLENGE_MINUTES,
  REGION_KEEP_DAYS,
  challengeOutcome,
  challengeState,
  coarseRegion,
  distanceKm,
  keptRegion,
  regionVerdict,
  regionsToDrop,
  type KnownRegion,
  type RegionChallenge,
} from '../src/auth/region-challenge'

const NOW = Date.parse('2026-06-30T12:00:00.000Z')
const MIN = 60_000
const DAY = 86_400_000
const at = (msAgo: number) => new Date(NOW - msAgo).toISOString()

const cairo: KnownRegion = { region: 'Cairo, Egypt', lat: 30.04, lon: 31.24, seenAt: at(10 * MIN) }
const london: KnownRegion = {
  region: 'London, United Kingdom',
  lat: 51.51,
  lon: -0.13,
  seenAt: at(MIN),
}

describe('the label', () => {
  it('keeps the city and the country', () => {
    expect(coarseRegion({ city: 'Cairo', country: 'Egypt' })).toBe('Cairo, Egypt')
  })

  it('drops everything finer than a city', () => {
    expect(coarseRegion({ city: 'Cairo', region: 'Cairo Governorate', country: 'Egypt' })).toBe(
      'Cairo, Egypt',
    )
  })

  it('falls back to the region name, then to the country', () => {
    expect(coarseRegion({ region: 'Cairo Governorate', country: 'Egypt' })).toBe(
      'Cairo Governorate, Egypt',
    )
    expect(coarseRegion({ country: 'Egypt' })).toBe('Egypt')
    expect(coarseRegion({})).toBe('')
  })
})

describe('distance', () => {
  it('measures Cairo to London at roughly 3,500 km', () => {
    const km = distanceKm({ lat: 30.04, lon: 31.24 }, { lat: 51.51, lon: -0.13 })
    expect(km).toBeGreaterThan(3400)
    expect(km).toBeLessThan(3600)
  })

  it('is zero for the same point', () => {
    expect(distanceKm({ lat: 30, lon: 31 }, { lat: 30, lon: 31 })).toBe(0)
  })
})

describe('the verdict', () => {
  it('stores the first region without a question', () => {
    expect(regionVerdict({ last: null, next: cairo, nowMs: NOW })).toMatchObject({
      challenge: false,
      reason: null,
      region: 'Cairo, Egypt',
    })
  })

  it('says nothing when the region is the same', () => {
    const verdict = regionVerdict({
      last: cairo,
      next: { ...cairo, seenAt: at(0) },
      nowMs: NOW,
    })
    expect(verdict).toMatchObject({ challenge: false, reason: null, km: 0 })
  })

  it('asks when the region changed and the jump was plausible', () => {
    const verdict = regionVerdict({
      last: { ...cairo, seenAt: at(600 * MIN) },
      next: london,
      nowMs: NOW,
    })
    expect(verdict).toMatchObject({ challenge: true, reason: 'new_region' })
    expect(verdict.minutes).toBe(600)
  })

  it('asks with the stronger reason when no aircraft could cover it', () => {
    const verdict = regionVerdict({ last: cairo, next: london, nowMs: NOW })
    expect(verdict).toMatchObject({ challenge: true, reason: 'impossible_travel' })
    expect(verdict.km).toBeGreaterThan(3400)
  })

  it('does not call a short plausible hop impossible', () => {
    const alexandria: KnownRegion = {
      region: 'Alexandria, Egypt',
      lat: 31.2,
      lon: 29.92,
      seenAt: at(20 * MIN),
    }
    const verdict = regionVerdict({
      last: { ...cairo, seenAt: at(180 * MIN) },
      next: alexandria,
      nowMs: NOW,
    })
    expect(verdict).toMatchObject({ challenge: true, reason: 'new_region' })
  })
})

describe('the challenge', () => {
  const challenge = (over: Partial<RegionChallenge> = {}): RegionChallenge => ({
    id: 'c1',
    sessionId: 's1',
    reason: 'new_region',
    fromRegion: 'Cairo, Egypt',
    toRegion: 'London, United Kingdom',
    state: 'pending',
    createdAt: at(2 * MIN),
    resolvedAt: null,
    ...over,
  })

  it('waits for a quarter of an hour and then expires', () => {
    expect(challengeState(challenge(), NOW)).toBe('pending')
    expect(challengeState(challenge({ createdAt: at((CHALLENGE_MINUTES + 1) * MIN) }), NOW)).toBe(
      'expired',
    )
  })

  it('keeps a confirmed state as it is', () => {
    expect(challengeState(challenge({ state: 'confirmed' }), NOW)).toBe('confirmed')
  })

  it('keeps the session when the person confirms', () => {
    expect(challengeOutcome({ outcome: 'confirmed', nowMs: NOW })).toMatchObject({
      state: 'confirmed',
      sessionEnds: false,
      revokedReason: null,
    })
  })

  it('ends the session when the person says it was not them', () => {
    expect(challengeOutcome({ outcome: 'failed', nowMs: NOW })).toMatchObject({
      state: 'failed',
      sessionEnds: true,
      revokedReason: 'suspicious',
    })
  })
})

describe('the keep window', () => {
  it('drops rows older than thirty days', () => {
    expect(REGION_KEEP_DAYS).toBe(30)
    const rows = [
      { sessionId: 'old', seenAt: at(31 * DAY) },
      { sessionId: 'new', seenAt: at(2 * DAY) },
    ]
    expect(regionsToDrop(rows, NOW)).toEqual(['old'])
  })

  it('keeps the last confirmed region', () => {
    const rows: KnownRegion[] = [
      { ...cairo, confirmedAt: at(3 * DAY) },
      { ...london, confirmedAt: at(1 * DAY) },
    ]
    expect(keptRegion(rows)?.region).toBe('London, United Kingdom')
  })

  it('keeps nothing when no region was ever confirmed', () => {
    expect(keptRegion([cairo])).toBeNull()
  })
})
