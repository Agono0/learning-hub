import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { liminalEvaluateInputSchema } from '../src/threshold/threshold-engine'

/** The schema this module used to export, kept verbatim as the oracle. */
const oracle = z.object({
  conceptId: z.string().default('tc_pointers_memory'),
  probeResponses: z.record(z.string(), z.string()),
  baseMastery: z.number().min(0).max(1),
})

const cases: { name: string; input: unknown }[] = [
  {
    name: 'a complete input',
    input: { conceptId: 'tc_derivatives', probeResponses: { p1: 'a', p2: 'b' }, baseMastery: 0.4 },
  },
  {
    name: 'an input with no conceptId, which fills the default',
    input: { probeResponses: {}, baseMastery: 0 },
  },
  {
    name: 'an input with no probe responses',
    input: { conceptId: 'tc_derivatives', probeResponses: {}, baseMastery: 1 },
  },
  {
    name: 'an input with an unknown top-level key',
    input: { probeResponses: { p1: 'a' }, baseMastery: 0.5, extra: true },
  },
  {
    name: 'an input whose probe response is a number',
    input: { probeResponses: { p1: 7 }, baseMastery: 0.5 },
  },
  { name: 'an input with no probeResponses key', input: { baseMastery: 0.5 } },
  { name: 'an input with mastery above one', input: { probeResponses: {}, baseMastery: 1.5 } },
  { name: 'an input with mastery below zero', input: { probeResponses: {}, baseMastery: -0.1 } },
  {
    name: 'an input with a non-string conceptId',
    input: { conceptId: 3, probeResponses: {}, baseMastery: 0.5 },
  },
  { name: 'an input that is not an object', input: 'tc_derivatives' },
]

function pathsOf(issues: { path: (string | number)[] }[]): string {
  return issues.map((issue) => issue.path.join('.')).join('|')
}

describe('liminalEvaluateInputSchema against the zod schema it replaced', () => {
  it('agrees on acceptance, refusal paths and the parsed object', () => {
    for (const { name, input } of cases) {
      const expected = oracle.safeParse(input)
      const actual = liminalEvaluateInputSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('fills the concept id rather than dropping it', () => {
    expect(
      liminalEvaluateInputSchema.parse({ probeResponses: {}, baseMastery: 0.2 }).conceptId,
    ).toBe('tc_pointers_memory')
    expect(() => liminalEvaluateInputSchema.parse({ probeResponses: {}, baseMastery: 2 })).toThrow()
  })
})
