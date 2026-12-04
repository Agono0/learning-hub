import { describe, expect, it } from 'vitest'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'
import { LEGACY_EN, en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

describe('per-lane catalogs', () => {
  it('every lane has the same keys in English and Arabic', () => {
    for (const [name, lane] of Object.entries(LANE_FILES)) {
      expect(Object.keys(lane.ar).sort(), name).toEqual(Object.keys(lane.en).sort())
    }
  })

  it('no key is defined twice, in two lanes or in a lane and the legacy catalog', () => {
    const seen = new Map<string, string>()
    let lanes = 0
    for (const [name, lane] of Object.entries(LANE_FILES)) {
      for (const key of Object.keys(lane.en)) {
        expect(seen.has(key), `${key} in ${name} and ${seen.get(key)}`).toBe(false)
        seen.set(key, name)
        lanes++
      }
    }
    // en and ar are the merged catalogs: legacy keys plus every lane key, nothing swallowed.
    expect(Object.keys(en).length).toBe(Object.keys(ar).length)
    expect(Object.keys(en).length).toBeGreaterThanOrEqual(lanes)
    // Count the merged catalog once, then look each lane key up. The previous shape filtered the
    // whole catalog per key, which is quadratic: it crosses the suite's 5 s timeout as the catalog
    // grows, and it already does on this commit. Same assertion, one pass.
    const counts = new Map<string, number>()
    for (const key of Object.keys(en)) counts.set(key, (counts.get(key) ?? 0) + 1)
    for (const key of seen.keys()) {
      expect(counts.get(key)).toBe(1)
    }
  })

  it('lane keys do not shadow a legacy key', () => {
    // A lane key equal to a legacy one would silently override it through the spread, and the
    // merged catalog cannot show it. So the legacy key set is read from the shipped catalog and
    // the numbers are derived: no key may appear on both sides, and the merged total is the sum.
    const laneKeys = new Set(Object.values(LANE_FILES).flatMap((l) => Object.keys(l.en)))
    const legacyKeys = new Set(Object.keys(LEGACY_EN))
    expect([...laneKeys].filter((key) => legacyKeys.has(key))).toEqual([])
    expect(Object.keys(en).length).toBe(legacyKeys.size + laneKeys.size)
    expect(legacyKeys.size).toBeGreaterThan(0)
  })
})
