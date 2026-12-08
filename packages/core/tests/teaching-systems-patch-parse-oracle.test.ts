import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  NEW_ITEM_POLICIES,
  TEACHING_LIMITS,
  TEACHING_ORDER_MODES,
  mergeTeachingConfig,
  teachingConfigPatchSchema,
} from '../src/teaching-systems/types'

/**
 * The oracle: the strict patch schema this module used to export, kept verbatim.
 * `mergeTeachingConfig` names the field a caller got wrong by reading the keys
 * the schema puts on an unrecognised-key issue, so the comparison covers the
 * keys too, not only acceptance.
 */
const oracle = z
  .object({
    order: z.enum(TEACHING_ORDER_MODES).optional(),
    sessionLimit: z
      .number()
      .int()
      .min(TEACHING_LIMITS.minSessionLimit)
      .max(TEACHING_LIMITS.maxSessionLimit)
      .optional(),
    recognitionAllowed: z.boolean().optional(),
    newItemPolicy: z.enum(NEW_ITEM_POLICIES).optional(),
    newItemsPerSession: z
      .number()
      .int()
      .min(0)
      .max(TEACHING_LIMITS.maxNewItemsPerSession)
      .nullable()
      .optional(),
    targetAccuracy: z
      .number()
      .min(TEACHING_LIMITS.minTargetAccuracy)
      .max(TEACHING_LIMITS.maxTargetAccuracy)
      .optional(),
  })
  .strict()

const fullPatch = {
  order: 'interleaved',
  sessionLimit: 40,
  recognitionAllowed: false,
  newItemPolicy: 'target-accuracy',
  newItemsPerSession: 12,
  targetAccuracy: 0.85,
}

const cases: { name: string; input: unknown }[] = [
  { name: 'an empty patch', input: {} },
  { name: 'a complete patch', input: fullPatch },
  { name: 'a patch that clears the new-item dose', input: { newItemsPerSession: null } },
  { name: 'a patch with an unknown order', input: { order: 'blocked-then-random' } },
  { name: 'a patch with an unknown policy', input: { newItemPolicy: 'adaptive' } },
  { name: 'a session limit below the floor', input: { sessionLimit: 4 } },
  { name: 'a session limit above the ceiling', input: { sessionLimit: 101 } },
  { name: 'a fractional session limit', input: { sessionLimit: 12.5 } },
  { name: 'a string session limit', input: { sessionLimit: '40' } },
  { name: 'a non-boolean recognition flag', input: { recognitionAllowed: 'yes' } },
  { name: 'a negative new-item dose', input: { newItemsPerSession: -1 } },
  { name: 'a new-item dose above the ceiling', input: { newItemsPerSession: 101 } },
  { name: 'a target accuracy below the floor', input: { targetAccuracy: 0.49 } },
  { name: 'a target accuracy at one', input: { targetAccuracy: 1 } },
  { name: 'a string target accuracy', input: { targetAccuracy: '0.85' } },
  { name: 'a misspelled field', input: { sesionLimit: 40 } },
  { name: 'two unknown fields', input: { sesionLimit: 40, ordr: 'blocked' } },
  { name: 'a bad field beside an unknown one', input: { sessionLimit: 4, sesionLimit: 40 } },
  { name: 'a patch that is not an object', input: 'interleaved' },
  { name: 'a patch that is null', input: null },
  { name: 'a patch that is an array', input: [] },
]

function pathsOf(issues: readonly { path: readonly PropertyKey[] }[]): string {
  return issues.map((issue) => issue.path.map(String).join('.')).join('|')
}

function keysOf(issues: readonly { keys?: string[] }[]): string {
  return issues.map((issue) => (issue.keys ?? []).join(',')).join('|')
}

describe('teaching-systems/types: the patch schema against the zod schema it replaced', () => {
  it('agrees on acceptance, refusal paths and the parsed patch', () => {
    for (const { name, input } of cases) {
      const expected = oracle.safeParse(input)
      const actual = teachingConfigPatchSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
        expect(keysOf(actual.error.issues), name).toBe(keysOf(expected.error.issues))
      }
    }
  })

  it('still names the misspelled field through mergeTeachingConfig', () => {
    const base = {
      order: 'auto' as const,
      sessionLimit: 20,
      recognitionAllowed: true,
      newItemPolicy: 'fixed' as const,
      newItemsPerSession: null,
      targetAccuracy: 0.85,
    }
    const merged = mergeTeachingConfig(base, { sesionLimit: 40 })
    expect(merged.ok).toBe(false)
    if (!merged.ok) expect(merged.field).toBe('sesionLimit')
    const accepted = mergeTeachingConfig(base, fullPatch)
    expect(accepted.ok).toBe(true)
    if (accepted.ok) expect(accepted.config.sessionLimit).toBe(40)
  })

  it('throws on a session limit below the floor', () => {
    expect(() => teachingConfigPatchSchema.parse({ sessionLimit: 4 })).toThrow()
  })
})
