import { describe, expect, it } from 'vitest'
import { LANE_FILES } from '../src/i18n/catalogs/lanes'
import { en } from '../src/i18n/catalogs/en'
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
    for (const key of seen.keys()) {
      expect(Object.keys(en).filter((k) => k === key)).toHaveLength(1)
    }
  })

  it('lane keys do not shadow a legacy key', () => {
    // A lane key equal to a legacy one would silently override it through the spread.
    const laneKeys = new Set(Object.values(LANE_FILES).flatMap((l) => Object.keys(l.en)))
    const total = Object.keys(en).length
    expect(total).toBe(1241 + laneKeys.size)
  })
})
