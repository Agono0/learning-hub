/**
 * Differential oracle for `retentionWindowSchema`.
 *
 * The zod enum below is the one `packages/core/src/analytics-retention.ts` used to export, kept
 * here verbatim as the reference. When the last zod import leaves `packages/core/src`, this file
 * and its schema retire with it.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { RETENTION_WINDOWS, retentionWindowSchema } from '../src/analytics-retention'

const oracle = z.enum(RETENTION_WINDOWS)

const CASES: { label: string; input: unknown }[] = [
  { label: '90d', input: '90d' },
  { label: '1y', input: '1y' },
  { label: 'forever', input: 'forever' },
  { label: 'an unknown window', input: '30d' },
  { label: 'empty string', input: '' },
  { label: 'case differs', input: 'Forever' },
  { label: 'not a string', input: 90 },
  { label: 'null', input: null },
  { label: 'undefined', input: undefined },
]

type IssueLike = { path: readonly PropertyKey[]; message: string }

const answer = (schema: { safeParse: (v: unknown) => { success: boolean } }, input: unknown) => {
  const parsed = schema.safeParse(input) as
    | { success: true; data: unknown }
    | { success: false; error: { issues: readonly IssueLike[] } }
  return parsed.success
    ? { success: true as const, data: parsed.data }
    : {
        success: false as const,
        issues: parsed.error.issues.map((i) => ({ path: [...i.path], message: i.message })),
      }
}

describe('retentionWindowSchema: the validator answers what zod answered', () => {
  for (const { label, input } of CASES) {
    it(label, () => {
      expect(answer(retentionWindowSchema, input)).toEqual(answer(oracle, input))
    })
  }

  it('parse returns the oracle data, and throws where the oracle refuses', () => {
    for (const { label, input } of CASES) {
      const expected = oracle.safeParse(input)
      if (expected.success) {
        expect({ label, data: retentionWindowSchema.parse(input) }).toEqual({
          label,
          data: expected.data,
        })
        continue
      }
      let threw = false
      try {
        retentionWindowSchema.parse(input)
      } catch {
        threw = true
      }
      expect({ label, threw }).toEqual({ label, threw: true })
    }
  })
})
