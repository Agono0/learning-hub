import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { BLUEPRINT_LIMITS } from '../src/blueprint/schema'
import {
  readHistory,
  validateHistoryEntry,
  validateHistoryStep,
} from '../src/blueprint/history'

// Oracles: the two zod definitions this change removed, copied verbatim.
const pct = z.number().min(0).max(100)

const historyStepSchemaOracle = z
  .object({
    phaseId: z.string().min(1).max(48),
    title: z.string().min(1).max(80),
    round: z.number().int().min(1).max(BLUEPRINT_LIMITS.maxRepeat),
    rounds: z.number().int().min(1).max(BLUEPRINT_LIMITS.maxRepeat),
    score: pct.optional(),
    confidence: pct.optional(),
    skipped: z.boolean().optional(),
    at: z.string().max(40).optional(),
    source: z.enum(['self-reported']).optional(),
  })
  .strict()

const historyEntrySchemaOracle = z
  .object({
    id: z.string().min(1).max(64),
    blueprintId: z.string().min(1).max(48),
    blueprintVersion: z.string().min(1).max(20),
    blueprintName: z.string().min(1).max(60),
    endedAt: z.string().min(1).max(40),
    status: z.enum(['finished', 'aborted']),
    endReason: z.enum(['finished', 'aborted', 'step-limit']),
    params: z
      .record(z.string().max(48), z.union([z.number().finite(), z.string().max(60), z.boolean()]))
      .refine((p) => Object.keys(p).length <= BLUEPRINT_LIMITS.maxParams, 'too many params'),
    steps: z.array(historyStepSchemaOracle).max(BLUEPRINT_LIMITS.maxSteps),
    scoreAverage: pct.nullable(),
    scoreCount: z.number().int().min(0),
    skipped: z.number().int().min(0),
  })
  .strict()

const STEP = {
  phaseId: 'phase-1',
  title: 'Warm up',
  round: 1,
  rounds: 3,
  score: 80,
  source: 'self-reported' as const,
}

const ENTRY = {
  id: 'entry-1',
  blueprintId: 'bp-1',
  blueprintVersion: '1.0.0',
  blueprintName: 'Morning',
  endedAt: '2026-01-01T00:00:00.000Z',
  status: 'finished' as const,
  endReason: 'finished' as const,
  params: { focus: 25, label: 'deep', strict: true },
  steps: [STEP],
  scoreAverage: 80,
  scoreCount: 1,
  skipped: 0,
}

const STEP_CASES: unknown[] = [
  null,
  'step',
  42,
  [],
  {},
  STEP,
  { ...STEP, score: undefined, source: undefined },
  { ...STEP, score: 0 },
  { ...STEP, score: 100 },
  { ...STEP, score: 101 },
  { ...STEP, score: -1 },
  { ...STEP, confidence: 50 },
  { ...STEP, confidence: 100.5 },
  { ...STEP, skipped: true },
  { ...STEP, skipped: 'yes' },
  { ...STEP, at: 'x'.repeat(40) },
  { ...STEP, at: 'x'.repeat(41) },
  { ...STEP, round: 0 },
  { ...STEP, rounds: BLUEPRINT_LIMITS.maxRepeat + 1 },
  { ...STEP, source: 'typed' },
  { ...STEP, extra: 'rejected' },
]

const ENTRY_CASES: unknown[] = [
  null,
  {},
  ENTRY,
  { ...ENTRY, scoreAverage: null },
  { ...ENTRY, scoreAverage: 100 },
  { ...ENTRY, scoreAverage: 100.5 },
  { ...ENTRY, status: 'stopped' },
  { ...ENTRY, endReason: 'paused' },
  { ...ENTRY, params: {} },
  { ...ENTRY, params: { n: 1.5, s: 'x', b: false } },
  { ...ENTRY, params: { ['k'.repeat(49)]: 1 } },
  { ...ENTRY, params: { n: Number.POSITIVE_INFINITY } },
  { ...ENTRY, params: { n: { nested: true } } },
  { ...ENTRY, params: { s: 'x'.repeat(61) } },
  { ...ENTRY, steps: [] },
  { ...ENTRY, steps: [{ ...STEP, score: 200 }] },
  { ...ENTRY, steps: [{ ...STEP, extra: 1 }] },
  { ...ENTRY, extra: 'rejected' },
  { ...ENTRY, scoreCount: -1 },
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('historyStepSchema conversion', () => {
  it.each(STEP_CASES.map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on %s',
    (_l, input) => {
      const oracle = historyStepSchemaOracle.safeParse(input)
      const ours = validateHistoryStep(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
    },
  )

  it('rejects unknown keys, because the object was .strict()', () => {
    expect(historyStepSchemaOracle.safeParse({ ...STEP, extra: 1 }).success).toBe(false)
    expect(validateHistoryStep({ ...STEP, extra: 1 })).toHaveProperty('issues')
  })
})

describe('historyEntrySchema conversion', () => {
  it.each(ENTRY_CASES.map((v) => [label(v), v] as const))(
    'agrees with the zod oracle on %s',
    (_l, input) => {
      const oracle = historyEntrySchemaOracle.safeParse(input)
      const ours = validateHistoryEntry(input)
      expect('data' in ours).toBe(oracle.success)
      if (oracle.success) expect(ours).toEqual({ data: oracle.data })
    },
  )

  it('rejects unknown keys, because the object was .strict()', () => {
    expect(historyEntrySchemaOracle.safeParse({ ...ENTRY, extra: 1 }).success).toBe(false)
    expect(validateHistoryEntry({ ...ENTRY, extra: 1 })).toHaveProperty('issues')
  })

  it('names the step that is wrong by its index', () => {
    const result = validateHistoryEntry({
      ...ENTRY,
      steps: [STEP, { ...STEP, score: 200 }],
    })
    expect('issues' in result).toBe(true)
    if (!('issues' in result)) return
    expect(result.issues[0].path).toEqual(['steps', 1, 'score'])
  })

  it('agrees with the oracle about a params map that is one entry too long', () => {
    const tooMany: Record<string, number> = {}
    for (let i = 0; i <= BLUEPRINT_LIMITS.maxParams; i++) tooMany['k' + i] = i
    const input = { ...ENTRY, params: tooMany }
    expect(historyEntrySchemaOracle.safeParse(input).success).toBe(false)
    expect(validateHistoryEntry(input)).toHaveProperty('issues')
  })
})

describe('readHistory still drops and counts what it cannot trust', () => {
  it('keeps the valid entries, drops the rest, and counts them', () => {
    const { history, dropped } = readHistory([ENTRY, { ...ENTRY, id: 'entry-2' }, { nope: 1 }, 42])
    expect(history.map((h) => h.id)).toEqual(['entry-1', 'entry-2'])
    expect(dropped).toBe(2)
  })

  it('counts a duplicate id as dropped', () => {
    const { history, dropped } = readHistory([ENTRY, { ...ENTRY }])
    expect(history).toHaveLength(1)
    expect(dropped).toBe(1)
  })

  it('treats a non-array as one drop, and undefined as none', () => {
    expect(readHistory('garbage')).toEqual({ history: [], dropped: 1 })
    expect(readHistory(undefined)).toEqual({ history: [], dropped: 0 })
  })
})
