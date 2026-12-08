import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  TournamentMatchSchema,
  TournamentSchema,
  createTournament,
} from '../src/leagues/tournaments'

/**
 * The oracle: the two schemas this module used to export, kept verbatim. Both
 * are also the module's normalizer - `createTournament`, `propagateByes` and
 * `recordMatchResult` run their result through `TournamentSchema.parse` - so the
 * agreement below is what keeps bracket building byte-identical.
 */
const oracleMatch = z.object({
  round: z.number().int().positive(),
  position: z.number().int().nonnegative(),
  playerA: z.string().min(1).optional(),
  playerB: z.string().min(1).optional(),
  winner: z.string().min(1).optional(),
  duelId: z.string().min(1).optional(),
})

const oracleTournament = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(200),
  seeds: z.array(z.string().min(1)).min(2),
  matches: z.array(oracleMatch),
  champion: z.string().min(1).optional(),
  createdAt: z.string().min(1),
})

const match = { round: 1, position: 0, playerA: 'ahmed', playerB: 'abdelrhman' }

const matchCases: { name: string; input: unknown }[] = [
  { name: 'a match with both players', input: match },
  { name: 'a match with no players yet', input: { round: 1, position: 0 } },
  { name: 'a decided match', input: { ...match, winner: 'ahmed', duelId: 'duel-1' } },
  { name: 'a match with an unknown key', input: { ...match, seed: 2 } },
  { name: 'a match in round zero', input: { ...match, round: 0 } },
  { name: 'a match in a fractional round', input: { ...match, round: 1.5 } },
  { name: 'a match at a negative position', input: { ...match, position: -1 } },
  { name: 'a match with an empty player', input: { ...match, playerA: '' } },
  { name: 'a match with a numeric player', input: { ...match, playerB: 7 } },
  { name: 'a match with an empty winner', input: { ...match, winner: '' } },
  { name: 'a match that is not an object', input: 'round 1' },
]

const tournament = {
  id: 'tour-1',
  title: 'Friday night bracket',
  seeds: ['ahmed', 'abdelrhman'],
  matches: [{ round: 1, position: 0, playerA: 'ahmed', playerB: 'abdelrhman' }],
  createdAt: '2026-12-08T00:00:00.000Z',
}

const tournamentCases: { name: string; input: unknown }[] = [
  { name: 'a complete tournament', input: tournament },
  { name: 'a tournament with a champion', input: { ...tournament, champion: 'ahmed' } },
  { name: 'a tournament with an empty bracket', input: { ...tournament, matches: [] } },
  { name: 'a tournament with an unknown key', input: { ...tournament, round: 2 } },
  { name: 'a tournament with one seed', input: { ...tournament, seeds: ['ahmed'] } },
  { name: 'a tournament with an empty seed', input: { ...tournament, seeds: ['ahmed', ''] } },
  {
    name: 'a tournament with a 201-character title',
    input: { ...tournament, title: 'x'.repeat(201) },
  },
  { name: 'a tournament with an empty champion', input: { ...tournament, champion: '' } },
  {
    name: 'a tournament with a broken match',
    input: { ...tournament, matches: [{ round: 0, position: 0 }] },
  },
  {
    name: 'a tournament with no createdAt',
    input: { id: 't', title: 'T', seeds: ['a', 'b'], matches: [] },
  },
  { name: 'a tournament that is not an object', input: [] },
]

function pathsOf(issues: readonly { path: readonly PropertyKey[] }[]): string {
  return issues.map((issue) => issue.path.map(String).join('.')).join('|')
}

describe('leagues/tournaments: the validators against the zod schemas they replaced', () => {
  it('agrees on every match case', () => {
    for (const { name, input } of matchCases) {
      const expected = oracleMatch.safeParse(input)
      const actual = TournamentMatchSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('agrees on every tournament case', () => {
    for (const { name, input } of tournamentCases) {
      const expected = oracleTournament.safeParse(input)
      const actual = TournamentSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('builds the same bracket as the schema it normalizes through', () => {
    const built = createTournament(
      'tour-1',
      'Friday night bracket',
      ['a', 'b', 'c'],
      '2026-12-08T00:00:00.000Z',
    )
    expect(oracleTournament.safeParse(built).success).toBe(true)
    expect(built.matches).toHaveLength(3)
    expect(built.matches.filter((m) => m.round === 1)).toHaveLength(2)
    expect(built.matches[0]).toEqual({ round: 1, position: 0, playerA: 'a', winner: 'a' })
  })

  it('refuses a tournament with one seed and a match in round zero', () => {
    expect(() => TournamentSchema.parse({ ...tournament, seeds: ['ahmed'] })).toThrow()
    expect(() => TournamentMatchSchema.parse({ round: 0, position: 0 })).toThrow()
  })
})
