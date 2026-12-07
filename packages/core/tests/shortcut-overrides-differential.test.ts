/**
 * Differential proof for the shortcut-overrides conversion.
 *
 * `shortcutOverridesSchema` was a zod `z.record(z.string().min(1).max(80), z.string().max(40))`.
 * It is a hand-written validator behind a `{ parse, safeParse }` shim now, because
 * `platform-shortcut-overrides/index.ts:parseShortcutOverrides` reads it on every stored value.
 *
 * The zod definition is copied below as an ORACLE and each case is run through both: accept/reject
 * must agree and, on accept, the normalised output must be deep-equal.
 */
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { shortcutOverridesSchema } from '../src/tasks/shortcuts'

const oracle = z.record(z.string().min(1).max(80), z.string().max(40))

const cases: Array<[string, unknown]> = [
  ['empty object accepted', {}],
  ['one override accepted', { 'task.cursor-down': 'j' }],
  ['empty combo means unassigned', { a: '' }],
  ['key of 80 chars accepted', { ['k'.repeat(80)]: 'x' }],
  ['key of 81 chars rejected', { ['k'.repeat(81)]: 'x' }],
  ['empty key rejected', { '': 'x' }],
  ['combo of 40 chars accepted', { a: 'x'.repeat(40) }],
  ['combo of 41 chars rejected', { a: 'x'.repeat(41) }],
  ['non-string combo rejected', { 'task.cursor-down': 5 }],
  ['array rejected', ['j']],
  ['string rejected', 'j'],
  ['null rejected', null],
  ['nested object combo rejected', { a: { combo: 'j' } }],
  ['unknown keys are kept, they are the record', { 'a.b': 'ctrl+j', 'c.d': 'alt+k' }],
]

describe('shortcut overrides: hand-written validator matches the zod schema it replaced', () => {
  for (const [name, input] of cases) {
    it(name, () => {
      const expected = oracle.safeParse(input)
      const actual = shortcutOverridesSchema.safeParse(input)
      expect(actual.success).toBe(expected.success)
      if (expected.success && actual.success) expect(actual.data).toEqual(expected.data)
    })
  }
})
