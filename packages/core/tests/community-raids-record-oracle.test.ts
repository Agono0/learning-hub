import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { partyRaidRecordSchema, readPartyRaid } from '../src/community/raids'
import { partyRaidStateSchema } from '../src/online/index'

/**
 * The oracle: the record schema this module used to export, kept verbatim. It
 * nests the real `partyRaidStateSchema`, which is still zod in `online/index.ts`,
 * so the comparison covers this module's fields and the composition, not the
 * state schema's own rules.
 */
const oracle = z.object({
  eventId: z.string().nullable().default(null),
  target: z.number().int().positive(),
  endsAt: z.string().nullable().default(null),
  state: partyRaidStateSchema,
})

const state = {
  id: 'raid-1',
  bossKey: 'fractions',
  bossName: 'The Fraction Wyrm',
  bossHp: 100,
  bossMaxHp: 100,
  partyHp: 60,
  partyMaxHp: 60,
}

const cases: { name: string; input: unknown }[] = [
  { name: 'a raid with no event and no end time', input: { target: 100, state } },
  {
    name: 'a raid with an event and an end time',
    input: { target: 100, state, eventId: 'evt-1', endsAt: '2026-12-09T00:00:00.000Z' },
  },
  {
    name: 'a raid that clears both nullable fields',
    input: { target: 100, state, eventId: null, endsAt: null },
  },
  { name: 'a raid with an unknown top-level key', input: { target: 100, state, leader: 'ahmed' } },
  { name: 'a zero target', input: { target: 0, state } },
  { name: 'a negative target', input: { target: -5, state } },
  { name: 'a fractional target', input: { target: 2.5, state } },
  { name: 'a string target', input: { target: '100', state } },
  { name: 'no target', input: { state } },
  { name: 'a numeric event id', input: { target: 100, state, eventId: 5 } },
  { name: 'a numeric end time', input: { target: 100, state, endsAt: 5 } },
  { name: 'no state', input: { target: 100 } },
  { name: 'a state with a string hp', input: { target: 100, state: { ...state, bossHp: 'x' } } },
  {
    name: 'a state with an unknown key, which is dropped',
    input: { target: 100, state: { ...state, boss: 'extra' } },
  },
  { name: 'a record that is not an object', input: 'raid-1' },
  { name: 'a record that is null', input: null },
]

function pathsOf(issues: readonly { path: readonly PropertyKey[] }[]): string {
  return issues.map((issue) => issue.path.map(String).join('.')).join('|')
}

describe('community/raids: the record schema against the zod schema it replaced', () => {
  it('agrees on acceptance, refusal paths and the parsed record', () => {
    for (const { name, input } of cases) {
      const expected = oracle.safeParse(input)
      const actual = partyRaidRecordSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('fills the two nullable fields rather than dropping them', () => {
    const parsed = partyRaidRecordSchema.parse({ target: 100, state })
    expect(parsed.eventId).toBeNull()
    expect(parsed.endsAt).toBeNull()
    expect(parsed.state.status).toBe('waiting')
  })

  it('refuses a stored raid by naming the field that failed', () => {
    const refused = readPartyRaid({ target: 100, state: { ...state, bossHp: 'x' } })
    expect(refused.ok).toBe(false)
    if (!refused.ok) {
      expect(refused.error.code).toBe('invalid_state')
      if (refused.error.code === 'invalid_state') {
        expect(refused.error.detail.startsWith('state.bossHp')).toBe(true)
      }
    }
    const accepted = readPartyRaid({ target: 100, state })
    expect(accepted.ok).toBe(true)
  })
})
