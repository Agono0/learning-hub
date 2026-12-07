import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  DEFAULT_FOCUS_GOAL_SETTINGS,
  FOCUS_BLOCK_MINUTES_RANGE,
  FOCUS_GOAL_MINUTES_RANGE,
  normalizeFocusGoalSettings,
  validateFocusGoalSettings,
} from '../src/focus-goal'

// Oracle: the zod definition this change removed, copied verbatim.
const focusGoalSettingsSchemaOracle = z.object({
  dailyMinutes: z.number().int().min(0).max(FOCUS_GOAL_MINUTES_RANGE.max),
  blockMinutes: z
    .number()
    .int()
    .min(FOCUS_BLOCK_MINUTES_RANGE.min)
    .max(FOCUS_BLOCK_MINUTES_RANGE.max),
  restDays: z.array(z.number().int().min(1).max(7)).max(7),
})

const GOAL_MAX = FOCUS_GOAL_MINUTES_RANGE.max
const BLOCK_MIN = FOCUS_BLOCK_MINUTES_RANGE.min
const BLOCK_MAX = FOCUS_BLOCK_MINUTES_RANGE.max

const VALID = { dailyMinutes: 90, blockMinutes: 25, restDays: [6, 7] }

const CASES: unknown[] = [
  null,
  undefined,
  'settings',
  42,
  [],
  {},
  VALID,
  { ...VALID, dailyMinutes: 0 },
  { ...VALID, dailyMinutes: -1 },
  { ...VALID, dailyMinutes: GOAL_MAX },
  { ...VALID, dailyMinutes: GOAL_MAX + 1 },
  { ...VALID, dailyMinutes: 90.5 },
  { ...VALID, dailyMinutes: '90' },
  { ...VALID, blockMinutes: BLOCK_MIN },
  { ...VALID, blockMinutes: BLOCK_MIN - 1 },
  { ...VALID, blockMinutes: BLOCK_MAX },
  { ...VALID, blockMinutes: BLOCK_MAX + 1 },
  { ...VALID, restDays: [] },
  { ...VALID, restDays: [0] },
  { ...VALID, restDays: [8] },
  { ...VALID, restDays: [1.5] },
  { ...VALID, restDays: ['6'] },
  { ...VALID, restDays: [1, 2, 3, 4, 5, 6, 7] },
  { ...VALID, restDays: [1, 2, 3, 4, 5, 6, 7, 1] },
  { ...VALID, restDays: 'weekends' },
  { ...VALID, dailyMinutes: -1, blockMinutes: 0, restDays: [9] },
  { ...VALID, extra: 'dropped' },
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('focusGoalSettingsSchema conversion', () => {
  it.each(CASES.map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on %s',
    (_l, input) => {
      const oracle = focusGoalSettingsSchemaOracle.safeParse(input)
      const ours = validateFocusGoalSettings(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
    },
  )

  it('drops unknown keys, because the object was not strict', () => {
    expect(validateFocusGoalSettings({ ...VALID, extra: 'dropped' })).toEqual({ data: VALID })
  })

  it('reports every bad field in one pass, with paths', () => {
    const result = validateFocusGoalSettings({ dailyMinutes: -1, blockMinutes: 0, restDays: [9] })
    expect('issues' in result).toBe(true)
    if (!('issues' in result)) return
    expect(result.issues.map((i) => i.path.join('.'))).toEqual([
      'dailyMinutes',
      'blockMinutes',
      'restDays.0',
    ])
  })
})

describe('normalizeFocusGoalSettings still returns something every caller can trust', () => {
  it('dedupes and sorts rest days', () => {
    expect(normalizeFocusGoalSettings({ ...VALID, restDays: [7, 1, 7, 3] }).restDays).toEqual([
      1, 3, 7,
    ])
  })

  it('falls back to the defaults on an invalid shape instead of throwing', () => {
    for (const bad of [null, 'garbage', {}, { ...VALID, dailyMinutes: -5 }]) {
      expect(normalizeFocusGoalSettings(bad)).toEqual({
        ...DEFAULT_FOCUS_GOAL_SETTINGS,
        restDays: [],
      })
    }
  })

  it('agrees with the oracle on which inputs are usable at all', () => {
    for (const input of CASES) {
      const usable = focusGoalSettingsSchemaOracle.safeParse(input).success
      const ours = validateFocusGoalSettings(input)
      expect('data' in ours).toBe(usable)
    }
  })
})
