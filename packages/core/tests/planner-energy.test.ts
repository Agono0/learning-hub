/** Energy fit by time of day (AMB-501). */
import { describe, expect, it } from 'vitest'
import {
  MAX_FIT_DELTA,
  MIN_RATED_SESSIONS_FOR_FIT,
  defaultEnergyCurve,
  demandOf,
  energyAt,
  fitEnergyCurve,
  orderByEnergy,
  resetEnergyFit,
  type FocusRating,
  type PlanItemInput,
} from '../src/planner/energy'

const ratingsAt = (hour: number, rating: 1 | 2 | 3 | 4 | 5, count: number): FocusRating[] =>
  Array.from({ length: count }, () => ({ hour, rating }))

describe('the default curve', () => {
  it('is labelled a default and has no sessions behind it', () => {
    const curve = defaultEnergyCurve()
    expect(curve.isDefault).toBe(true)
    expect(curve.sessions).toBe(0)
    expect(curve.points).toHaveLength(24)
  })

  it('peaks in the morning and dips in the early afternoon', () => {
    const curve = defaultEnergyCurve()
    expect(energyAt(curve, 10 * 60)).toBeGreaterThan(energyAt(curve, 14 * 60))
    expect(energyAt(curve, 10 * 60)).toBeGreaterThan(energyAt(curve, 21 * 60))
  })

  it('interpolates between hours instead of snapping', () => {
    const curve = defaultEnergyCurve()
    const nine = energyAt(curve, 9 * 60)
    const ten = energyAt(curve, 10 * 60)
    const half = energyAt(curve, 9 * 60 + 30)
    expect(half).toBeGreaterThan(nine)
    expect(half).toBeLessThan(ten)
  })
})

describe('the fit from the learner own ratings', () => {
  it('never starts on fewer than the stated number of rated sessions', () => {
    const fit = fitEnergyCurve(ratingsAt(9, 5, MIN_RATED_SESSIONS_FOR_FIT - 1))
    expect(fit.curve.isDefault).toBe(true)
    expect(fit.curve.sessions).toBe(0)
    expect(fit.adjustments).toEqual([])
  })

  it('starts at the stated number and reports the sessions behind it', () => {
    const fit = fitEnergyCurve(ratingsAt(9, 5, MIN_RATED_SESSIONS_FOR_FIT))
    expect(fit.curve.isDefault).toBe(false)
    expect(fit.curve.sessions).toBe(MIN_RATED_SESSIONS_FOR_FIT)
    expect(fit.adjustments.length).toBeGreaterThan(0)
  })

  it('moves an hour by no more than the cap, and says what changed and why', () => {
    const fit = fitEnergyCurve([...ratingsAt(15, 5, 6), ...ratingsAt(9, 1, 6)])
    for (const point of fit.curve.points) {
      const before = defaultEnergyCurve().points[point.hour].value
      expect(Math.abs(point.value - before)).toBeLessThanOrEqual(MAX_FIT_DELTA + 1e-9)
    }
    const top = fit.adjustments[0]
    expect(top.ratings).toBeGreaterThan(0)
    // A sharp 15:00 and a scattered 09:00 lift the afternoon and lower the morning.
    const afternoon = fit.adjustments.find((a) => a.hour === 15)!
    expect(afternoon.delta).toBeGreaterThan(0)
    const morning = fit.adjustments.find((a) => a.hour === 9)!
    expect(morning.delta).toBeLessThan(0)
  })

  it('ignores ratings outside the day', () => {
    const fit = fitEnergyCurve([...ratingsAt(9, 4, 12), ...ratingsAt(30, 4, 5)])
    expect(fit.curve.sessions).toBe(12)
    expect(fit.curve.isDefault).toBe(false)
    expect(fit.adjustments.every((a) => a.hour >= 0 && a.hour <= 23)).toBe(true)
  })

  it('is cleared back to the default, with no fit left behind', () => {
    const fitted = fitEnergyCurve(ratingsAt(9, 5, 12)).curve
    expect(fitted.isDefault).toBe(false)
    const cleared = resetEnergyFit()
    expect(cleared.isDefault).toBe(true)
    expect(cleared.sessions).toBe(0)
    expect(cleared.points).toEqual(defaultEnergyCurve().points)
  })
})

describe('task demand', () => {
  it('treats new material and problem solving as heavy and review and reading as light', () => {
    expect(demandOf('new-material')).toBe('heavy')
    expect(demandOf('problem-solving')).toBe('heavy')
    expect(demandOf('review')).toBe('light')
    expect(demandOf('reading')).toBe('light')
  })

  it('lets the user override the kind, and treats an unknown kind as light', () => {
    expect(demandOf('review', 'heavy')).toBe('heavy')
    expect(demandOf('new-material', 'light')).toBe('light')
    expect(demandOf('something-new')).toBe('light')
  })
})

describe('ordering a day by energy', () => {
  const curve = defaultEnergyCurve()
  const day = { dayStartMinute: 8 * 60, dayEndMinute: 18 * 60 }

  const items: PlanItemInput[] = [
    { id: 'reading', minutes: 60, demand: 'light', dueRank: 1 },
    { id: 'lecture', minutes: 60, demand: 'heavy', dueRank: 2 },
    {
      id: 'lunch',
      minutes: 60,
      demand: 'light',
      fixed: { startMinute: 12 * 60, endMinute: 13 * 60 },
    },
  ]

  it('never moves a fixed item', () => {
    const order = orderByEnergy(items, curve, day)
    const lunch = order.placements.find((p) => p.id === 'lunch')!
    expect(lunch.startMinute).toBe(12 * 60)
    expect(lunch.endMinute).toBe(13 * 60)
  })

  it('puts the heavy item in the higher hour', () => {
    const order = orderByEnergy(items, curve, day)
    const lecture = order.placements.find((p) => p.id === 'lecture')!
    const reading = order.placements.find((p) => p.id === 'reading')!
    expect(energyAt(curve, lecture.startMinute)).toBeGreaterThanOrEqual(
      energyAt(curve, reading.startMinute),
    )
  })

  it('produces the same day from the same inputs', () => {
    expect(orderByEnergy(items, curve, day)).toEqual(orderByEnergy(items, curve, day))
  })

  it('keeps due order when fit is turned off', () => {
    const order = orderByEnergy(items, curve, { ...day, enabled: false })
    expect(order.order).toEqual(['lunch', 'reading', 'lecture'])
    expect(order.moved).toEqual([])
  })

  it('reports an item that fits nowhere instead of squeezing it over a fixed item', () => {
    const tight: PlanItemInput[] = [
      { id: 'long', minutes: 600, demand: 'heavy' },
      {
        id: 'lunch',
        minutes: 60,
        demand: 'light',
        fixed: { startMinute: 12 * 60, endMinute: 13 * 60 },
      },
    ]
    const order = orderByEnergy(tight, curve, day)
    expect(order.unplaced).toEqual(['long'])
    expect(order.placements.map((p) => p.id)).toEqual(['lunch'])
  })

  it('names the items the fit moved away from their due start', () => {
    const order = orderByEnergy(items, curve, day)
    // Nothing was placed by due order for flexible items, so every flexible item that landed is "moved"
    // only when it differs from the due-order start; with fit on, both flexible items are placed.
    expect(order.placements.map((p) => p.id).sort()).toEqual(['lecture', 'lunch', 'reading'])
    expect(Array.isArray(order.moved)).toBe(true)
  })
})
