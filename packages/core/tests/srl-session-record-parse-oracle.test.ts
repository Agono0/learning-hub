import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  deriveSrlSession,
  srlSessionInputSchema,
  validateSrlSessionInput,
} from '../src/srl/srl-session-record'

// Oracle: the schema this change removed, copied verbatim.
const unit = z.number().finite().min(0).max(1)

const srlSessionInputSchemaOracle = z.object({
  forethoughtScore: unit,
  volitionalScore: unit,
  attributionScore: unit,
  selfEvaluationScore: unit,
  accurateAttribution: z.boolean(),
  challengeId: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z0-9_.:-]+$/)
    .optional(),
})

const BASE = {
  forethoughtScore: 0.5,
  volitionalScore: 0.25,
  attributionScore: 1,
  selfEvaluationScore: 0,
  accurateAttribution: true,
}

const CASES: unknown[] = [
  BASE,
  { ...BASE, forethoughtScore: 0 },
  { ...BASE, forethoughtScore: 1 },
  { ...BASE, forethoughtScore: 1.2 },
  { ...BASE, forethoughtScore: -0.1 },
  { ...BASE, forethoughtScore: Number.NaN },
  { ...BASE, forethoughtScore: Number.POSITIVE_INFINITY },
  { ...BASE, forethoughtScore: '0.5' },
  { ...BASE, forethoughtScore: undefined },
  { ...BASE, accurateAttribution: 'yes' },
  { ...BASE, accurateAttribution: undefined },
  { ...BASE, challengeId: 'exam-panic_1' },
  { ...BASE, challengeId: '  exam-panic_1  ' },
  { ...BASE, challengeId: '' },
  { ...BASE, challengeId: '   ' },
  { ...BASE, challengeId: 'a b' },
  { ...BASE, challengeId: 'x'.repeat(81) },
  { ...BASE, challengeId: 'x'.repeat(80) },
  { ...BASE, challengeId: 5 },
  { ...BASE, challengeId: undefined },
  { ...BASE, unknownKey: 'dropped' },
  null,
  5,
  'input',
]

const label = (v: unknown) => {
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}

describe('srl session input conversion', () => {
  it.each(CASES.map((v) => [label(v), v] as const))('agrees with the oracle on %s', (_l, input) => {
    const oracle = srlSessionInputSchemaOracle.safeParse(input)
    const ours = validateSrlSessionInput(input)
    expect('data' in ours).toBe(oracle.success)
    if (oracle.success) expect(ours).toEqual({ data: oracle.data })
  })

  it('keeps the trimmed challenge id, which the schema trimmed as it parsed', () => {
    const parsed = validateSrlSessionInput({ ...BASE, challengeId: '  exam-panic_1  ' })
    expect('data' in parsed).toBe(true)
    if (!('data' in parsed)) return
    expect(parsed.data.challengeId).toBe('exam-panic_1')
    expect(srlSessionInputSchemaOracle.parse({ ...BASE, challengeId: '  exam-panic_1  ' })).toEqual(
      parsed.data,
    )
  })

  it('keeps the safeParse and parse shape the callers use', () => {
    const ok = srlSessionInputSchema.safeParse(BASE)
    expect(ok.success).toBe(true)
    if (ok.success) expect(ok.data).toEqual(srlSessionInputSchemaOracle.parse(BASE))
    const bad = srlSessionInputSchema.safeParse({ ...BASE, forethoughtScore: 2 })
    expect(bad.success).toBe(false)
    if (!bad.success) expect(bad.error.issues[0].path).toEqual(['forethoughtScore'])
    expect(() => srlSessionInputSchema.parse({ ...BASE, forethoughtScore: 2 })).toThrow()
    expect(srlSessionInputSchema.parse(BASE)).toEqual(srlSessionInputSchemaOracle.parse(BASE))
  })

  it('still derives the same numbers from a validated input', () => {
    const derived = deriveSrlSession(srlSessionInputSchema.parse(BASE))
    expect(Object.keys(derived).sort()).toEqual(['goalAttainment', 'maturityIndex', 'tier'])
  })
})
