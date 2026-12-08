import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { LeagueSchema, createLeague } from '../src/leagues/engine'
import {
  LEAGUE_TRANSFER_SCHEMA,
  createLeagueTransfer,
  leagueTransferPayloadSchema,
  leagueTransferSchema,
  parseLeagueTransfer,
} from '../src/leagues/transfer'

/**
 * The oracle: the payload and envelope schemas this module used to export, kept
 * verbatim, including the copies of the duel and tournament payloads they nest.
 * The league field keeps using the real `LeagueSchema` from the engine, which is
 * still zod, so this compares only what this module owned.
 */
const oracleDuelPrompt = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  answers: z.array(z.string().min(1)).min(1),
})

const oracleDuelAnswer = z.object({
  promptId: z.string().min(1),
  answer: z.string(),
  elapsedMs: z.number().nonnegative(),
})

const oracleDuel = z.object({
  id: z.string().min(1),
  playerA: z.string().min(1),
  playerB: z.string().min(1),
  prompts: z.array(oracleDuelPrompt).min(1).max(50),
  answersA: z.array(oracleDuelAnswer).default([]),
  answersB: z.array(oracleDuelAnswer).default([]),
  createdAt: z.string().min(1),
})

const oracleTournamentMatch = z.object({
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
  matches: z.array(oracleTournamentMatch),
  champion: z.string().min(1).optional(),
  createdAt: z.string().min(1),
})

const oracleRoundRow = z.object({
  round: z.number().int().nonnegative(),
  closedAt: z.string(),
  promotionsJson: z.array(z.object({ handle: z.string(), from: z.string(), to: z.string() })),
  relegationsJson: z.array(z.object({ handle: z.string(), from: z.string(), to: z.string() })),
  winnersJson: z.array(z.object({ tier: z.string(), handle: z.string() })),
})

const oraclePlayerRow = z.object({
  handle: z.string().min(1),
  tier: z.string(),
  points: z.number().int(),
  seasonPoints: z.number().int(),
  roundsWon: z.number().int().nonnegative(),
  duelsWon: z.number().int().nonnegative(),
  duelsLost: z.number().int().nonnegative(),
  elo: z.number().int(),
  joinedAt: z.string(),
})

const oracleSeasonRow = z.object({
  season: z.number().int().positive(),
  champion: z.string().nullable(),
  finalStandingsJson: z.array(
    z.object({
      handle: z.string(),
      tier: z.string(),
      seasonPoints: z.number().int(),
      roundsWon: z.number().int().nonnegative(),
      elo: z.number().int(),
    }),
  ),
  closedAt: z.string(),
})

const oracleEloEventRow = z.object({
  duelSlug: z.string(),
  handle: z.string(),
  opponent: z.string(),
  result: z.enum(['win', 'loss', 'draw']),
  eloBefore: z.number().int(),
  eloAfter: z.number().int(),
  createdAt: z.string(),
})

const oraclePayload = z.object({
  league: LeagueSchema,
  players: z.array(oraclePlayerRow),
  rounds: z.array(oracleRoundRow),
  duels: z.array(
    z.object({
      duel: oracleDuel,
      status: z.enum(['open', 'complete']),
      winner: z.string().nullable(),
      completedAt: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
  tournaments: z.array(
    z.object({
      tournament: oracleTournament,
      status: z.enum(['open', 'complete']),
      createdAt: z.string(),
    }),
  ),
  seasons: z.array(oracleSeasonRow),
  eloEvents: z.array(oracleEloEventRow),
})

const oracleEnvelope = z.object({
  v: z.literal(1),
  schema: z.literal(LEAGUE_TRANSFER_SCHEMA),
  exportedAt: z.string(),
  payload: oraclePayload,
  checksum: z.string().min(4),
})

const league = createLeague({ id: 'lg-1', title: 'Cairo league', seasonStart: '2026-12-01' })

const playerRow = {
  handle: 'ahmed',
  tier: 'bronze',
  points: 10,
  seasonPoints: 40,
  roundsWon: 1,
  duelsWon: 2,
  duelsLost: 1,
  elo: 1234,
  joinedAt: '2026-12-01T00:00:00.000Z',
}

const duelRow = {
  duel: {
    id: 'duel-1',
    playerA: 'ahmed',
    playerB: 'abdelrhman',
    prompts: [
      {
        id: 'p1',
        question: 'What does ATP synthase do?',
        answers: ['phosphorylates ADP'],
      },
    ],
    answersA: [],
    answersB: [],
    createdAt: '2026-12-02T00:00:00.000Z',
  },
  status: 'open' as const,
  winner: null,
  completedAt: null,
  createdAt: '2026-12-02T00:00:00.000Z',
}

const tournamentRow = {
  tournament: {
    id: 'tour-1',
    title: 'Bracket',
    seeds: ['ahmed', 'abdelrhman'],
    matches: [],
    createdAt: '2026-12-02T00:00:00.000Z',
  },
  status: 'complete' as const,
  createdAt: '2026-12-02T00:00:00.000Z',
}

const roundRow = {
  round: 1,
  closedAt: '2026-12-07T00:00:00.000Z',
  promotionsJson: [{ handle: 'ahmed', from: 'bronze', to: 'silver' }],
  relegationsJson: [],
  winnersJson: [{ tier: 'bronze', handle: 'ahmed' }],
}

const seasonRow = {
  season: 1,
  champion: 'ahmed',
  finalStandingsJson: [
    { handle: 'ahmed', tier: 'bronze', seasonPoints: 40, roundsWon: 1, elo: 1234 },
  ],
  closedAt: '2026-12-07T00:00:00.000Z',
}

const eloEventRow = {
  duelSlug: 'duel-1',
  handle: 'ahmed',
  opponent: 'abdelrhman',
  result: 'win' as const,
  eloBefore: 1234,
  eloAfter: 1250,
  createdAt: '2026-12-02T00:00:00.000Z',
}

const payload = {
  league,
  players: [playerRow],
  rounds: [roundRow],
  duels: [duelRow],
  tournaments: [tournamentRow],
  seasons: [seasonRow],
  eloEvents: [eloEventRow],
}

const emptyPayload = {
  league,
  players: [],
  rounds: [],
  duels: [],
  tournaments: [],
  seasons: [],
  eloEvents: [],
}

const withPlayers = (rows: unknown[]) => ({ ...payload, players: rows })
const withDuels = (rows: unknown[]) => ({ ...payload, duels: rows })
const withTournaments = (rows: unknown[]) => ({ ...payload, tournaments: rows })
const withSeasons = (rows: unknown[]) => ({ ...payload, seasons: rows })
const withEloEvents = (rows: unknown[]) => ({ ...payload, eloEvents: rows })

const payloadCases: { name: string; input: unknown }[] = [
  { name: 'a complete payload', input: payload },
  { name: 'a payload with every list empty', input: emptyPayload },
  { name: 'a payload with an unknown top-level key', input: { ...payload, deviceId: 'dropped' } },
  { name: 'a payload with no eloEvents', input: { ...emptyPayload, eloEvents: undefined } },
  {
    name: 'a payload with a fractional player elo',
    input: withPlayers([{ ...playerRow, elo: 1234.5 }]),
  },
  {
    name: 'a payload with an empty player handle',
    input: withPlayers([{ ...playerRow, handle: '' }]),
  },
  {
    name: 'a payload with a negative round count',
    input: withPlayers([{ ...playerRow, roundsWon: -1 }]),
  },
  {
    name: 'a payload with an unknown duel status',
    input: withDuels([{ ...duelRow, status: 'closed' }]),
  },
  {
    name: 'a payload whose duel has no second player',
    input: withDuels([{ ...duelRow, duel: { ...duelRow.duel, playerB: undefined } }]),
  },
  {
    name: 'a payload whose tournament has one seed',
    input: withTournaments([
      { ...tournamentRow, tournament: { ...tournamentRow.tournament, seeds: ['ahmed'] } },
    ]),
  },
  {
    name: 'a payload with a null champion',
    input: withSeasons([{ ...seasonRow, champion: null }]),
  },
  { name: 'a payload with a season zero', input: withSeasons([{ ...seasonRow, season: 0 }]) },
  {
    name: 'a payload with an unknown elo result',
    input: withEloEvents([{ ...eloEventRow, result: 'tie' }]),
  },
  {
    name: 'a payload whose league has no title',
    input: { ...payload, league: { ...league, title: '' } },
  },
  { name: 'a payload that is not an object', input: 'lh-leagues-transfer/v1' },
]

const envelope = {
  v: 1,
  schema: LEAGUE_TRANSFER_SCHEMA,
  exportedAt: '2026-12-08T00:00:00.000Z',
  payload,
  checksum: 'abcd1234',
}

const envelopeCases: { name: string; input: unknown }[] = [
  { name: 'a complete envelope', input: envelope },
  { name: 'an envelope with an unknown key', input: { ...envelope, device: 'dropped' } },
  { name: 'an envelope at version two', input: { ...envelope, v: 2 } },
  {
    name: 'an envelope with the wrong schema name',
    input: { ...envelope, schema: 'lh-leagues-transfer/v2' },
  },
  { name: 'an envelope with a short checksum', input: { ...envelope, checksum: 'abc' } },
  {
    name: 'an envelope with no payload',
    input: { v: 1, schema: LEAGUE_TRANSFER_SCHEMA, exportedAt: 'x', checksum: 'abcd1234' },
  },
  {
    name: 'an envelope whose payload is broken',
    input: { ...envelope, payload: withPlayers([{ ...playerRow, elo: 'high' }]) },
  },
  { name: 'an envelope that is not an object', input: [] },
]

function pathsOf(issues: readonly { path: readonly PropertyKey[] }[]): string {
  return issues.map((issue) => issue.path.map(String).join('.')).join('|')
}

describe('leagues/transfer: the validators against the zod schemas they replaced', () => {
  it('agrees on every payload case', () => {
    for (const { name, input } of payloadCases) {
      const expected = oraclePayload.safeParse(input)
      const actual = leagueTransferPayloadSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('agrees on every envelope case', () => {
    for (const { name, input } of envelopeCases) {
      const expected = oracleEnvelope.safeParse(input)
      const actual = leagueTransferSchema.safeParse(input)
      expect(actual.success, name).toBe(expected.success)
      if (expected.success && actual.success) {
        expect(actual.data, name).toEqual(expected.data)
      } else if (!expected.success && !actual.success) {
        expect(pathsOf(actual.error.issues), name).toBe(pathsOf(expected.error.issues))
      }
    }
  })

  it('round-trips a created transfer and refuses a tampered payload', () => {
    const created = createLeagueTransfer(payload)
    const parsed = parseLeagueTransfer(JSON.stringify(created))
    expect(parsed.checksum).toBe(created.checksum)
    expect(parsed.payload.players[0]?.handle).toBe('ahmed')
    const tampered = { ...created, payload: { ...created.payload, players: [] } }
    expect(() => parseLeagueTransfer(tampered)).toThrow()
  })

  it('throws on an envelope at version two', () => {
    expect(() => leagueTransferSchema.parse({ ...envelope, v: 2 })).toThrow()
  })
})
