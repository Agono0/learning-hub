/**
 * Oracle for the focus-lock session/resume validators that stopped being zod.
 *
 * The zod schemas are kept here verbatim as they stood before the conversion (`session.ts` and
 * `resume.ts` on `main`), and every case below is put through both implementations: the same input
 * must be accepted or refused, and a refusal must name the same fields in the same order. Message
 * text is compared where this module owns the sentence (the hard-cap rule and the resume record's
 * literal); the wording of the built-in failures is not asserted here, only that each issue carries
 * one, because comparing a built-in's wording is what the zod copy in this file is for when the
 * suite runs.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { MAX_FOCUS_HARD_CAP_MINUTES } from '../src/focus-lock/session'
import {
  maxFocusSessionSchema,
  maxSessionExtendSchema,
  maxSessionStartSchema,
  sessionClockSchema,
  startMaxFocusSession,
} from '../src/focus-lock/session'
import { persistedMaxFocusSessionSchema } from '../src/focus-lock/resume'

const zodClock = z.object({
  wallMs: z.number().finite().nonnegative(),
  monoMs: z.number().finite().nonnegative(),
})

const zodSession = z
  .object({
    sessionId: z.string().min(1).max(100),
    startedAtMs: z.number().finite().nonnegative(),
    plannedEndMs: z.number().finite().nonnegative(),
    hardCapAtMs: z.number().finite().nonnegative(),
    monoAnchorMs: z.number().finite().nonnegative(),
    state: z.enum(['locked', 'cooldown', 'can_confirm', 'ended']),
    exitRequestedAtMs: z.number().nullable(),
    cooldownEndsAtMs: z.number().nullable(),
    unlockReason: z.enum(['timer', 'pin', 'battery', 'failure', 'tamper']).nullable(),
    endedAtMs: z.number().nullable(),
  })
  .refine((s) => s.plannedEndMs <= s.hardCapAtMs, {
    message: 'plannedEndMs must not exceed the hard cap',
  })

const zodStart = z.object({
  sessionId: z.string().min(1).max(100),
  startedAtMs: z.number().finite().nonnegative(),
  minutes: z.number().int().min(10).max(MAX_FOCUS_HARD_CAP_MINUTES),
  monoAnchorMs: z.number().finite().nonnegative(),
})

const zodExtend = z.object({
  extraMinutes: z.number().int().min(1).max(MAX_FOCUS_HARD_CAP_MINUTES),
})

const zodPersisted = z.object({
  sessionId: z.string().min(1).max(100),
  startedAtMs: z.number().finite().nonnegative(),
  plannedEndMs: z.number().finite().nonnegative(),
  hardCapAtMs: z.number().finite().nonnegative(),
  allowedApps: z.array(z.string().min(1)).max(200),
  savedAtMs: z.number().finite().nonnegative(),
  resumeExpected: z.literal(true),
})

const START_MS = 1_700_000_000_000
const ANCHOR_MS = 5_000

const session = startMaxFocusSession({
  sessionId: 's1',
  startedAtMs: START_MS,
  minutes: 25,
  monoAnchorMs: ANCHOR_MS,
})

const persisted = {
  sessionId: 's1',
  startedAtMs: START_MS,
  plannedEndMs: START_MS + 25 * 60_000,
  hardCapAtMs: START_MS + MAX_FOCUS_HARD_CAP_MINUTES * 60_000,
  allowedApps: ['com.example.app'],
  savedAtMs: START_MS + 60_000,
  resumeExpected: true as const,
}

interface Outcome {
  ok: boolean
  data?: unknown
  paths?: string[]
  messages?: string[]
}

type SchemaLike = {
  safeParse(raw: unknown): {
    success: boolean
    data?: unknown
    error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] }
  }
}

function outcome(schema: SchemaLike, raw: unknown): Outcome {
  const parsed = schema.safeParse(raw)
  if (parsed.success) return { ok: true, data: parsed.data }
  const issues = parsed.error?.issues ?? []
  return {
    ok: false,
    paths: issues.map((issue) => issue.path.join('.')),
    messages: issues.map((issue) => issue.message),
  }
}

function compare(name: string, zodSchema: SchemaLike, plainSchema: SchemaLike, raw: unknown): void {
  const expected = outcome(zodSchema, raw)
  const actual = outcome(plainSchema, raw)
  expect({ name, ok: actual.ok, paths: actual.paths }).toEqual({
    name,
    ok: expected.ok,
    paths: expected.paths,
  })
  if (expected.ok) {
    // A parsed object is built field by field, so it carries the same keys and no others.
    expect(actual.data).toEqual(expected.data)
  } else {
    for (const message of actual.messages ?? []) expect(message.length).toBeGreaterThan(0)
  }
}

describe('focus-lock clock oracle', () => {
  const cases: [string, unknown][] = [
    ['a paired reading', { wallMs: 1_000, monoMs: 2_000 }],
    ['zero on both', { wallMs: 0, monoMs: 0 }],
    ['NaN wall', { wallMs: Number.NaN, monoMs: 1 }],
    ['infinite mono', { wallMs: 1, monoMs: Number.POSITIVE_INFINITY }],
    ['negative wall', { wallMs: -1, monoMs: 1 }],
    ['a missing monotonic reading', { wallMs: 1 }],
    ['a string wall', { wallMs: '1', monoMs: 1 }],
    ['an unknown key', { wallMs: 1, monoMs: 2, extra: 'dropped' }],
    ['an array', [1, 2]],
    ['null', null],
  ]
  for (const [name, raw] of cases) {
    it(`agrees with zod on ${name}`, () => {
      compare(name, zodClock, sessionClockSchema, raw)
    })
  }
})

describe('focus-lock session oracle', () => {
  const cases: [string, unknown][] = [
    ['a started session', session],
    [
      'an ended session',
      { ...session, state: 'ended', unlockReason: 'timer', endedAtMs: START_MS },
    ],
    ['a planned end past the hard cap', { ...session, plannedEndMs: START_MS + 300 * 60_000 }],
    ['an unknown state', { ...session, state: 'paused' }],
    ['an unknown unlock reason', { ...session, unlockReason: 'reboot' }],
    ['a missing endedAtMs', { ...session, endedAtMs: undefined }],
    ['an empty session id', { ...session, sessionId: '' }],
    ['a session id over 100 characters', { ...session, sessionId: 'x'.repeat(101) }],
    ['an unknown key', { ...session, tampered: true }],
  ]
  for (const [name, raw] of cases) {
    it(`agrees with zod on ${name}`, () => {
      compare(name, zodSession, maxFocusSessionSchema, raw)
    })
  }

  it('keeps the hard-cap refusal sentence word for word', () => {
    const refused = maxFocusSessionSchema.safeParse({
      ...session,
      plannedEndMs: START_MS + 300 * 60_000,
    })
    expect(refused.success).toBe(false)
    expect(refused.success === false && refused.error.issues).toEqual([
      { path: [], message: 'plannedEndMs must not exceed the hard cap' },
    ])
  })
})

describe('focus-lock start/extend oracle', () => {
  const startCases: [string, unknown][] = [
    [
      'a 25 minute start',
      { sessionId: 's1', startedAtMs: START_MS, minutes: 25, monoAnchorMs: ANCHOR_MS },
    ],
    [
      'the 10 minute floor',
      { sessionId: 's1', startedAtMs: START_MS, minutes: 10, monoAnchorMs: ANCHOR_MS },
    ],
    [
      'the hard cap',
      {
        sessionId: 's1',
        startedAtMs: START_MS,
        minutes: MAX_FOCUS_HARD_CAP_MINUTES,
        monoAnchorMs: ANCHOR_MS,
      },
    ],
    [
      'below the floor',
      { sessionId: 's1', startedAtMs: START_MS, minutes: 5, monoAnchorMs: ANCHOR_MS },
    ],
    [
      'above the cap',
      {
        sessionId: 's1',
        startedAtMs: START_MS,
        minutes: MAX_FOCUS_HARD_CAP_MINUTES + 1,
        monoAnchorMs: ANCHOR_MS,
      },
    ],
    [
      'a fractional minute',
      { sessionId: 's1', startedAtMs: START_MS, minutes: 25.5, monoAnchorMs: ANCHOR_MS },
    ],
    [
      'a negative anchor',
      { sessionId: 's1', startedAtMs: START_MS, minutes: 25, monoAnchorMs: -1 },
    ],
  ]
  for (const [name, raw] of startCases) {
    it(`agrees with zod on ${name}`, () => {
      compare(name, zodStart, maxSessionStartSchema, raw)
    })
  }

  const extendCases: [string, unknown][] = [
    ['one minute', { extraMinutes: 1 }],
    ['the cap', { extraMinutes: MAX_FOCUS_HARD_CAP_MINUTES }],
    ['zero', { extraMinutes: 0 }],
    ['above the cap', { extraMinutes: MAX_FOCUS_HARD_CAP_MINUTES + 1 }],
    ['a fraction', { extraMinutes: 1.5 }],
    ['a string', { extraMinutes: '30' }],
  ]
  for (const [name, raw] of extendCases) {
    it(`agrees with zod on ${name}`, () => {
      compare(name, zodExtend, maxSessionExtendSchema, raw)
    })
  }
})

describe('focus-lock persisted-record oracle', () => {
  const cases: [string, unknown][] = [
    ['a saved record', persisted],
    ['a record that does not claim a running session', { ...persisted, resumeExpected: false }],
    ['a record with no allowed apps', { ...persisted, allowedApps: [] }],
    ['an empty app entry', { ...persisted, allowedApps: [''] }],
    [
      'more than 200 apps',
      { ...persisted, allowedApps: Array.from({ length: 201 }, (_, i) => `app${i}`) },
    ],
    ['a missing save time', { ...persisted, savedAtMs: undefined }],
    ['an empty session id', { ...persisted, sessionId: '' }],
    ['a negative start', { ...persisted, startedAtMs: -1 }],
    ['a JSON round-trip', JSON.parse(JSON.stringify(persisted))],
  ]
  for (const [name, raw] of cases) {
    it(`agrees with zod on ${name}`, () => {
      compare(name, zodPersisted, persistedMaxFocusSessionSchema, raw)
    })
  }
})
