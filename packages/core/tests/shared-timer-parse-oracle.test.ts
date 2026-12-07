import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  IDLE_TIMER,
  parseSharedTimer,
  validateSharedTimer,
  type SharedTimer,
} from '../src/ambient/shared-timer'
import { studyRoomStateSchema } from '../src/online'

// Oracle: the zod definition this change removed, copied verbatim.
const sharedTimerSchemaOracle = z.object({
  status: z.enum(['idle', 'running', 'paused', 'ended']),
  startedAtMs: z.number().nullable(),
  durationMs: z.number().nonnegative(),
  remainingAtPauseMs: z.number().nullable(),
  pausedBy: z.string().nullable(),
  startedBy: z.string().nullable(),
  permission: z.enum(['host', 'anyone']),
})

const RUNNING: SharedTimer = {
  status: 'running',
  startedAtMs: 1_766_000_000_000,
  durationMs: 1_500_000,
  remainingAtPauseMs: null,
  pausedBy: null,
  startedBy: 'host-1',
  permission: 'host',
}

const CASES: unknown[] = [
  null,
  undefined,
  'timer',
  42,
  [],
  {},
  { status: 'idle' },
  IDLE_TIMER,
  RUNNING,
  { ...RUNNING, pausedBy: 'someone', remainingAtPauseMs: 12_000, status: 'paused' },
  { ...RUNNING, permission: 'anyone' },
  { ...RUNNING, status: 'ended' },
  { ...RUNNING, status: 'bogus' },
  { ...RUNNING, permission: 'owner' },
  { ...RUNNING, status: 3 },
  { ...RUNNING, durationMs: -1 },
  { ...RUNNING, durationMs: 0 },
  { ...RUNNING, durationMs: 1.5 },
  { ...RUNNING, durationMs: Number.NaN },
  { ...RUNNING, durationMs: Number.POSITIVE_INFINITY },
  { ...RUNNING, durationMs: '60000' },
  { ...RUNNING, startedAtMs: 'yesterday' },
  { ...RUNNING, startedAtMs: undefined },
  { ...RUNNING, remainingAtPauseMs: 'a while' },
  { ...RUNNING, pausedBy: 7 },
  { ...RUNNING, startedBy: null },
  { ...RUNNING, extra: 'dropped' },
  { ...RUNNING, status: 'bogus', durationMs: -1 },
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('sharedTimerSchema conversion', () => {
  it.each(CASES.map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on %s',
    (_l, input) => {
      const oracle = sharedTimerSchemaOracle.safeParse(input)
      const ours = validateSharedTimer(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
      expect(parseSharedTimer(input)).toEqual(oracle.success ? oracle.data : null)
    },
  )

  it('drops unknown keys, because the object was not strict', () => {
    expect(parseSharedTimer({ ...RUNNING, extra: 'dropped' })).toEqual(RUNNING)
  })

  it('reports every bad field in one pass, with paths', () => {
    const result = validateSharedTimer({ status: 'bogus', durationMs: -1, pausedBy: 7 })
    expect('issues' in result).toBe(true)
    if (!('issues' in result)) return
    expect(result.issues.map((i) => i.path.join('.')).sort()).toEqual([
      'durationMs',
      'pausedBy',
      'permission',
      'remainingAtPauseMs',
      'startedAtMs',
      'startedBy',
      'status',
    ])
  })
})

describe('roomStateSchema composes the timer the same way', () => {
  const ROOM = {
    code: 'ABC89K',
    title: 'Quiet room',
    participants: [],
  }

  it('defaults a missing timer to the idle timer', () => {
    const parsed = studyRoomStateSchema.parse(ROOM)
    expect(parsed.timer).toEqual(IDLE_TIMER)
    // Same values, and the same shape a stored idle timer parses to.
    expect(parsed.timer).toEqual(parseSharedTimer(IDLE_TIMER))
  })

  it('defaults an explicit undefined timer to the idle timer', () => {
    expect(studyRoomStateSchema.parse({ ...ROOM, timer: undefined }).timer).toEqual(IDLE_TIMER)
  })

  it('parses a stored timer through, dropping unknown keys', () => {
    const parsed = studyRoomStateSchema.parse({ ...ROOM, timer: { ...RUNNING, extra: 1 } })
    expect(parsed.timer).toEqual(RUNNING)
  })

  it('rejects a corrupt timer and names the field that is wrong', () => {
    const bad = studyRoomStateSchema.safeParse({ ...ROOM, timer: { ...RUNNING, status: 'bogus' } })
    expect(bad.success).toBe(false)
    if (bad.success) return
    expect(bad.error.issues.map((i) => i.path.join('.'))).toEqual(['timer.status'])
  })

  it('rejects null rather than defaulting it, exactly as .default() did', () => {
    expect(sharedTimerSchemaOracle.safeParse(null).success).toBe(false)
    expect(studyRoomStateSchema.safeParse({ ...ROOM, timer: null }).success).toBe(false)
  })

  it('hands back the default the same way the oracle does, by reference or by copy', () => {
    // `.default(IDLE_TIMER)` either returns the constant itself or a copy of it; whichever zod
    // does, this does the same, so no caller gains a new way to mutate the module's constant.
    const oracle = z.object({ timer: sharedTimerSchemaOracle.default(IDLE_TIMER) }).parse({})
    const ours = studyRoomStateSchema.parse(ROOM).timer
    expect(ours === IDLE_TIMER).toBe(oracle.timer === IDLE_TIMER)
  })

  it('still parses a room with no timer key at all, which is what the default was for', () => {
    // The regression #6305 caused: without the field the whole room schema threw on load.
    expect(studyRoomStateSchema.safeParse(ROOM).success).toBe(true)
  })
})
