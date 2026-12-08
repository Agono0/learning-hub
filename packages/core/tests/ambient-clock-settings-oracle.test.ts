/**
 * Differential oracle for `clockSettingsSchema`.
 *
 * The zod schema below is the one `packages/core/src/ambient/clock.ts` used to export, kept
 * here verbatim as the reference implementation. The hand-written validator has to answer the
 * same thing for every input: same success, same data, same issues, same messages. When the
 * last zod import leaves `packages/core/src`, this file and its schema retire with it.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { clockSettingsSchema } from '../src/ambient/clock'

const oracle = z.object({
  hourFormat: z.enum(['h12', 'h24']).default('h24'),
  dateStyle: z.enum(['none', 'short', 'long']).default('short'),
  seconds: z.boolean().default(false),
  zoneLabel: z.boolean().default(false),
  calendar: z
    .enum([
      'gregory',
      'islamic-umalqura',
      'islamic-civil',
      'buddhist',
      'hebrew',
      'japanese',
      'persian',
    ])
    .default('gregory'),
  numerals: z.enum(['locale', 'latn', 'arab']).default('locale'),
})

const CASES: { label: string; input: unknown }[] = [
  { label: 'empty object takes every default', input: {} },
  {
    label: 'every field set',
    input: {
      hourFormat: 'h12',
      dateStyle: 'long',
      seconds: true,
      zoneLabel: true,
      calendar: 'islamic-umalqura',
      numerals: 'arab',
    },
  },
  { label: 'unknown keys are dropped', input: { seconds: true, unknownKey: 'dropped' } },
  { label: 'undefined takes the default', input: { hourFormat: undefined, seconds: undefined } },
  { label: 'null is not undefined', input: { hourFormat: null } },
  { label: 'null boolean', input: { seconds: null } },
  { label: 'hourFormat wrong type', input: { hourFormat: 24 } },
  { label: 'hourFormat not an allowed value', input: { hourFormat: 'h23' } },
  { label: 'dateStyle not an allowed value', input: { dateStyle: 'medium' } },
  { label: 'seconds wrong type', input: { seconds: 'yes' } },
  { label: 'zoneLabel wrong type', input: { zoneLabel: 1 } },
  { label: 'calendar not an allowed value', input: { calendar: 'julian' } },
  { label: 'numerals not an allowed value', input: { numerals: 'roman' } },
  {
    label: 'several bad fields report several issues, in field order',
    input: { numerals: 'roman', hourFormat: 'h23' },
  },
  { label: 'null input', input: null },
  { label: 'array input', input: [] },
  { label: 'string input', input: 'clock' },
  { label: 'number input', input: 12 },
  { label: 'undefined input', input: undefined },
]

const oracleAnswer = (input: unknown) => {
  const parsed = oracle.safeParse(input)
  return parsed.success
    ? { success: true as const, data: parsed.data }
    : {
        success: false as const,
        issues: parsed.error.issues.map((i) => ({ path: i.path, message: i.message })),
      }
}

const validatorAnswer = (input: unknown) => {
  const parsed = clockSettingsSchema.safeParse(input)
  return parsed.success
    ? { success: true as const, data: parsed.data }
    : {
        success: false as const,
        issues: parsed.error.issues.map((i) => ({ path: i.path, message: i.message })),
      }
}

describe('clockSettingsSchema: the validator answers what zod answered', () => {
  for (const { label, input } of CASES) {
    it(label, () => {
      expect(validatorAnswer(input)).toEqual(oracleAnswer(input))
    })
  }

  it('parse answers the same data as the oracle for valid input', () => {
    for (const { label, input } of CASES) {
      const parsed = oracle.safeParse(input)
      if (!parsed.success) continue
      expect({ label, data: clockSettingsSchema.parse(input) }).toEqual({
        label,
        data: parsed.data,
      })
    }
  })

  it('parse throws exactly where the oracle throws, and never where it does not', () => {
    for (const { label, input } of CASES) {
      const oracleThrows = !oracle.safeParse(input).success
      if (oracleThrows) {
        expect({ label, threw: throwsOn(() => clockSettingsSchema.parse(input)) }).toEqual({
          label,
          threw: true,
        })
      } else {
        expect({ label, threw: throwsOn(() => clockSettingsSchema.parse(input)) }).toEqual({
          label,
          threw: false,
        })
      }
    }
  })

  it('the shipped defaults are what the oracle defaults to', () => {
    expect(clockSettingsSchema.parse({})).toEqual(oracle.parse({}))
  })
})

function throwsOn(fn: () => unknown): boolean {
  try {
    fn()
    return false
  } catch {
    return true
  }
}
