import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ENERGY_CURVE,
  MIN_FIT_SESSIONS,
  energyAt,
  fitEnergyCurve,
  orderFlexibleItems,
  resetEnergyCurve,
  taskWeightFor,
  type EnergyRating,
} from '../src/planner/energy.js'

const at = (hour: number) => hour * 60

describe('taskWeightFor (AMB-501 rule 2)', () => {
  it('weighs new material and problem solving heavy, review and reading light', () => {
    expect(taskWeightFor('new-material')).toBe('heavy')
    expect(taskWeightFor('problem-solving')).toBe('heavy')
    expect(taskWeightFor('review')).toBe('light')
    expect(taskWeightFor('reading')).toBe('light')
  })

  it('treats an unknown kind as heavy', () => {
    expect(taskWeightFor('something-new')).toBe('heavy')
  })
})

describe('energyAt (AMB-501 rule 1)', () => {
  it('reads the points themselves', () => {
    expect(energyAt(DEFAULT_ENERGY_CURVE, at(9))).toBeCloseTo(0.9)
    expect(energyAt(DEFAULT_ENERGY_CURVE, at(13))).toBeCloseTo(0.5)
  })

  it('interpolates between two points', () => {
    const mid = energyAt(DEFAULT_ENERGY_CURVE, at(11))
    expect(mid).toBeLessThan(0.9)
    expect(mid).toBeGreaterThan(0.5)
  })

  it('holds the ends rather than leaving a hole', () => {
    expect(energyAt(DEFAULT_ENERGY_CURVE, at(2))).toBeCloseTo(0.35)
    expect(energyAt(DEFAULT_ENERGY_CURVE, at(23) + 30)).toBeCloseTo(0.3)
  })

  it('is zero for an empty curve', () => {
    expect(energyAt([], at(9))).toBe(0)
  })
})

describe('fitEnergyCurve (AMB-501 rule 3)', () => {
  const ratings = (count: number, minute: number, rating: number): EnergyRating[] =>
    Array.from({ length: count }, () => ({ minute, rating }))

  it('does not fit below ten rated sessions and says how many more it needs', () => {
    const result = fitEnergyCurve(ratings(MIN_FIT_SESSIONS - 1, at(13), 1))
    expect(result.fitted).toBe(false)
    if (!result.fitted) {
      expect(result.sessionsCount).toBe(MIN_FIT_SESSIONS - 1)
      expect(result.needed).toBe(1)
    }
  })

  it('pulls the afternoon dip down when the user rates that hour badly', () => {
    const result = fitEnergyCurve(ratings(MIN_FIT_SESSIONS, at(13), 1))
    expect(result.fitted).toBe(true)
    if (result.fitted) {
      const dip = result.points.find((p) => p.minute === at(13))
      expect(dip!.level).toBeLessThan(0.5)
      expect(result.changes.some((c) => c.includes('13:00'))).toBe(true)
      expect(result.sessionsCount).toBe(MIN_FIT_SESSIONS)
    }
  })

  it('leaves an hour with no nearby ratings as it was', () => {
    const result = fitEnergyCurve(ratings(MIN_FIT_SESSIONS, at(13), 1))
    if (result.fitted) {
      expect(result.points.find((p) => p.minute === at(21))!.level).toBeCloseTo(0.55)
    }
  })
})

describe('orderFlexibleItems (AMB-501 rules 4 and 5)', () => {
  const items = [
    { id: 'a', minute: at(9), kind: 'reading' },
    { id: 'b', minute: at(13), kind: 'new-material' },
    { id: 'c', minute: at(17), kind: 'problem-solving' },
    { id: 'lunch', minute: at(12), kind: 'break', fixed: true },
  ]

  it('keeps a fixed item exactly where it is', () => {
    const ordered = orderFlexibleItems(items)
    expect(ordered.find((i) => i.id === 'lunch')!.minute).toBe(at(12))
  })

  it('puts heavy work in the higher-energy slots and light work in the dip', () => {
    const ordered = orderFlexibleItems(items)
    const heavyMinutes = ordered
      .filter((i) => i.kind !== 'reading' && i.kind !== 'break')
      .map((i) => i.minute)
    // 09:00 and 17:00 are the two peaks in the default curve; 13:00 is the dip.
    expect(heavyMinutes.sort((x, y) => x - y)).toEqual([at(9), at(17)])
    expect(ordered.find((i) => i.id === 'a')!.minute).toBe(at(13))
  })

  it('changes nothing when the fit is off, keeping due order', () => {
    const ordered = orderFlexibleItems(items, DEFAULT_ENERGY_CURVE, false)
    expect(ordered.map((i) => i.id)).toEqual(['a', 'lunch', 'b', 'c'])
  })

  it('honours a per-task weight override', () => {
    const withOverride = items.map((i) =>
      i.id === 'a' ? { ...i, weightOverride: 'heavy' as const } : i,
    )
    const ordered = orderFlexibleItems(withOverride)
    expect(ordered.find((i) => i.id === 'a')!.minute).not.toBe(at(13))
  })
})

describe('resetEnergyCurve (AMB-501 rule 6)', () => {
  it('puts the default back and drops the session count', () => {
    const reset = resetEnergyCurve()
    expect(reset.sessionsCount).toBe(0)
    expect(reset.points).toEqual([...DEFAULT_ENERGY_CURVE])
  })
})
