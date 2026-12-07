import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  parseFocusModeState,
  validateCountdownConfig,
  validateFlowtimeConfig,
  validateFocusModeState,
  validatePomodoroConfig,
} from '../src/tasks/focus-modes'

// Oracles: the four zod schemas this change removed, copied verbatim.
const pomodoroConfigSchemaOracle = z.object({
  focusMinutes: z.number().int().min(5).max(120).default(25),
  breakMinutes: z.number().int().min(1).max(60).default(5),
  longBreakMinutes: z.number().int().min(5).max(60).default(15),
  longBreakEvery: z.number().int().min(2).max(10).default(4),
})

const flowtimeConfigSchemaOracle = z.object({
  breakRatioPercent: z.number().int().min(10).max(50).default(20),
  minBreakMinutes: z.number().int().min(1).max(30).default(5),
})

const countdownConfigSchemaOracle = z.object({
  minutes: z.number().int().min(1).max(240).default(25),
})

const focusModeStateSchemaOracle = z.object({
  strategy: z.enum(['pomodoro', 'flowtime', 'countdown']),
  pomodoro: pomodoroConfigSchemaOracle.prefault({}),
  flowtime: flowtimeConfigSchemaOracle.prefault({}),
  countdown: countdownConfigSchemaOracle.prefault({}),
  phase: z.enum(['focus', 'break']),
  longBreak: z.boolean().default(false),
  phaseEndsAtMs: z.number().int().positive(),
  completedRuns: z.number().int().nonnegative().default(0),
  taskId: z.number().int().positive().nullable().default(null),
})

const STATE = {
  strategy: 'pomodoro' as const,
  pomodoro: { focusMinutes: 30, breakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4 },
  flowtime: { breakRatioPercent: 20, minBreakMinutes: 5 },
  countdown: { minutes: 25 },
  phase: 'focus' as const,
  longBreak: false,
  phaseEndsAtMs: 1_700_000_000_000,
  completedRuns: 2,
  taskId: 7,
}

const STATE_CASES: unknown[] = [
  undefined,
  null,
  'state',
  42,
  [],
  STATE,
  { ...STATE, taskId: null },
  { ...STATE, longBreak: true },
  { ...STATE, strategy: 'countdown' },
  { ...STATE, strategy: 'typed' },
  { ...STATE, phase: 'rest' },
  { ...STATE, phaseEndsAtMs: 0 },
  { ...STATE, phaseEndsAtMs: -1 },
  { ...STATE, phaseEndsAtMs: 1.5 },
  { ...STATE, phaseEndsAtMs: undefined },
  { ...STATE, completedRuns: -1 },
  { ...STATE, completedRuns: 1.5 },
  { ...STATE, completedRuns: undefined },
  { ...STATE, longBreak: 'no' },
  { ...STATE, longBreak: undefined },
  { ...STATE, taskId: 0 },
  { ...STATE, taskId: -3 },
  { ...STATE, taskId: 2.5 },
  { ...STATE, taskId: undefined },
  { ...STATE, pomodoro: undefined },
  { ...STATE, flowtime: undefined },
  { ...STATE, countdown: undefined },
  { ...STATE, pomodoro: { focusMinutes: 4 } },
  { ...STATE, pomodoro: { focusMinutes: 121 } },
  { ...STATE, pomodoro: { focusMinutes: 30.5 } },
  { ...STATE, flowtime: { breakRatioPercent: 9 } },
  { ...STATE, flowtime: { breakRatioPercent: 51 } },
  { ...STATE, countdown: { minutes: 0 } },
  { ...STATE, countdown: { minutes: 241 } },
  { ...STATE, pomodoro: 5 },
  { ...STATE, unknownKey: 'stripped' },
  { strategy: 'flowtime', phase: 'break', phaseEndsAtMs: 1 },
]

const POMODORO_CASES: unknown[] = [
  {},
  undefined,
  null,
  5,
  { focusMinutes: 30 },
  { focusMinutes: 5, breakMinutes: 1, longBreakMinutes: 5, longBreakEvery: 2 },
  { focusMinutes: 4 },
  { breakMinutes: 0 },
  { longBreakMinutes: 61 },
  { longBreakEvery: 11 },
  { focusMinutes: undefined, breakMinutes: undefined },
  { extra: 1 },
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('focus-mode config conversion', () => {
  it.each(POMODORO_CASES.map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on pomodoro %s',
    (_l, input) => {
      const oracle = pomodoroConfigSchemaOracle.safeParse(input)
      const ours = validatePomodoroConfig(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
    },
  )

  it('applies the SP defaults when every field is absent', () => {
    expect(validatePomodoroConfig({})).toEqual({
      data: { focusMinutes: 25, breakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4 },
    })
    expect(validateFlowtimeConfig({})).toEqual({
      data: { breakRatioPercent: 20, minBreakMinutes: 5 },
    })
    expect(validateCountdownConfig({})).toEqual({ data: { minutes: 25 } })
  })
})

describe('focus-mode state conversion', () => {
  it.each(STATE_CASES.map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on %s',
    (_l, input) => {
      const oracle = focusModeStateSchemaOracle.safeParse(input)
      const ours = validateFocusModeState(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
    },
  )

  it('strips unknown keys rather than rejecting them, as the schema did', () => {
    const parsed = validateFocusModeState({ ...STATE, unknownKey: 'stripped' })
    expect('data' in parsed).toBe(true)
    if (!('data' in parsed)) return
    expect(parsed.data).not.toHaveProperty('unknownKey')
    expect(focusModeStateSchemaOracle.parse({ ...STATE, unknownKey: 'stripped' })).toEqual(
      parsed.data,
    )
  })

  it('fills every defaulted field from a minimal state', () => {
    const minimal = { strategy: 'flowtime', phase: 'break', phaseEndsAtMs: 1 }
    const oracle = focusModeStateSchemaOracle.parse(minimal)
    expect(validateFocusModeState(minimal)).toEqual({ data: oracle })
    expect(oracle.pomodoro.focusMinutes).toBe(25)
    expect(oracle.longBreak).toBe(false)
    expect(oracle.completedRuns).toBe(0)
    expect(oracle.taskId).toBeNull()
  })

  it('throws where the schema threw, and returns what it returned', () => {
    expect(() => focusModeStateSchemaOracle.parse({ ...STATE, phaseEndsAtMs: 0 })).toThrow()
    expect(() => parseFocusModeState({ ...STATE, phaseEndsAtMs: 0 })).toThrow(/phaseEndsAtMs/)
    expect(parseFocusModeState(STATE)).toEqual(focusModeStateSchemaOracle.parse(STATE))
  })

  it('names the nested config field that is out of range', () => {
    const parsed = validateFocusModeState({ ...STATE, pomodoro: { focusMinutes: 4 } })
    expect('issues' in parsed).toBe(true)
    if (!('issues' in parsed)) return
    expect(parsed.issues[0].path).toEqual(['pomodoro', 'focusMinutes'])
  })
})
