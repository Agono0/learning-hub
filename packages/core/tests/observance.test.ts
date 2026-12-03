import { describe, expect, it } from 'vitest'
import {
  capacityForDay,
  loadFactorForDay,
  observanceDaysInWindow,
  validateObservancePeriod,
} from '../src/exam-prep/observance'

const halfLoad = { from: '2026-03-01', to: '2026-03-05', loadFactor: 0.5, label: 'fasting' }

describe('opt-in observance periods (ARE-085)', () => {
  it('plans half the reviews on a half-load day', () => {
    expect(capacityForDay('2026-03-03', 40, [halfLoad])).toBe(20)
    expect(capacityForDay('2026-03-06', 40, [halfLoad])).toBe(40)
  })

  it('leaves every day untouched when the learner made no periods', () => {
    expect(loadFactorForDay('2026-03-03', [])).toBe(1)
    expect(capacityForDay('2026-03-03', 17, [])).toBe(17)
  })

  it('takes the lowest factor when periods overlap', () => {
    const quarter = { from: '2026-03-04', to: '2026-03-04', loadFactor: 0.25 }
    expect(loadFactorForDay('2026-03-04', [halfLoad, quarter])).toBe(0.25)
  })

  it('rejects a reversed window and an out-of-range factor', () => {
    expect(
      validateObservancePeriod({ from: '2026-03-05', to: '2026-03-01', loadFactor: 0.5 }),
    ).toContain('ends_before_it_starts')
    expect(
      validateObservancePeriod({ from: '2026-03-01', to: '2026-03-05', loadFactor: 1.5 }),
    ).toContain('load_factor_out_of_range')
    expect(validateObservancePeriod(halfLoad)).toEqual([])
  })

  it('lists the covered days so the plan can show the effect', () => {
    expect(observanceDaysInWindow('2026-02-27', '2026-03-06', [halfLoad])).toEqual([
      { day: '2026-03-01', loadFactor: 0.5 },
      { day: '2026-03-02', loadFactor: 0.5 },
      { day: '2026-03-03', loadFactor: 0.5 },
      { day: '2026-03-04', loadFactor: 0.5 },
      { day: '2026-03-05', loadFactor: 0.5 },
    ])
  })
})
