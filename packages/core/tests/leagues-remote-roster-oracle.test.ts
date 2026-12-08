import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { MAX_MOD_ROWS, describeRosterLines, parseRemoteRoster } from '../src/leagues/remote-roster'

/**
 * The oracle: the two schemas this module used to parse a remote league's state
 * with, kept verbatim. `parseRemoteRoster` answers null for anything the schema
 * refused, so the check below is acceptance for acceptance, plus the derived
 * roster (defaults filled, names cleaned, moderation newest first) for one
 * state the schema accepted.
 */
const oraclePlayer = z.object({
  handle: z.string().min(1).max(64),
  seasonPoints: z.number().int().nonnegative().max(10_000_000).default(0),
  duelsWon: z.number().int().nonnegative().default(0),
  duelsLost: z.number().int().nonnegative().default(0),
})

const oracleState = z.object({
  league: z.object({
    title: z.string().min(1).max(200),
    currentRound: z.number().int().nonnegative().default(0),
    players: z.array(oraclePlayer).max(1000),
  }),
  aliases: z.record(z.string(), z.string()).default({}),
  inviteOnly: z.boolean().default(false),
  liveInvites: z.number().int().nonnegative().max(10_000).default(0),
  blocked: z.array(z.string()).max(1000).default([]),
  modLog: z
    .array(
      z.object({
        at: z.number().int(),
        by: z.string(),
        action: z.enum(['remove', 'unblock', 'transfer']),
        target: z.string(),
      }),
    )
    .max(1000)
    .default([]),
})

const player = { handle: 'ahmed', seasonPoints: 40, duelsWon: 2, duelsLost: 1 }

const state = {
  league: { title: 'Cairo league', currentRound: 2, players: [player] },
  aliases: { ahmed: 'Ahmed' },
  inviteOnly: true,
  liveInvites: 3,
  blocked: ['ghost'],
  modLog: [{ at: 1_700_000_000_000, by: 'ahmed', action: 'remove', target: 'ghost' }],
}

const withLeague = (league: Record<string, unknown>) => ({ ...state, league })
const withPlayers = (players: unknown[]) => withLeague({ ...state.league, players })
const withMod = (modLog: unknown[]) => ({ ...state, modLog })

const cases: { name: string; input: unknown }[] = [
  { name: 'a complete state', input: state },
  {
    name: 'a state with every optional field absent',
    input: { league: { title: 'Cairo league', players: [player] } },
  },
  {
    name: 'a state whose player rows rely on their defaults',
    input: { league: { title: 'Cairo league', players: [{ handle: 'ahmed' }] } },
  },
  { name: 'a state with an empty title', input: withLeague({ ...state.league, title: '' }) },
  {
    name: 'a state with a 201-character title',
    input: withLeague({ ...state.league, title: 'x'.repeat(201) }),
  },
  { name: 'a state at a negative round', input: withLeague({ ...state.league, currentRound: -1 }) },
  {
    name: 'a state at a fractional round',
    input: withLeague({ ...state.league, currentRound: 1.5 }),
  },
  {
    name: 'a state whose players are not a list',
    input: withLeague({ ...state.league, players: 'none' }),
  },
  {
    name: 'a state with 1001 players',
    input: withPlayers(Array.from({ length: 1001 }, () => player)),
  },
  { name: 'a state with an empty player handle', input: withPlayers([{ ...player, handle: '' }]) },
  {
    name: 'a state with a fractional player score',
    input: withPlayers([{ ...player, seasonPoints: 4.5 }]),
  },
  {
    name: 'a state with a player score above the cap',
    input: withPlayers([{ ...player, seasonPoints: 10_000_001 }]),
  },
  { name: 'a state whose aliases are not an object', input: { ...state, aliases: [] } },
  { name: 'a state whose alias is not a string', input: { ...state, aliases: { ahmed: 7 } } },
  { name: 'a state with a non-boolean inviteOnly', input: { ...state, inviteOnly: 'yes' } },
  {
    name: 'a state with 1001 blocked handles',
    input: { ...state, blocked: Array.from({ length: 1001 }, () => 'x') },
  },
  {
    name: 'a state with an unknown moderation action',
    input: withMod([{ at: 1, by: 'a', action: 'mute', target: 'b' }]),
  },
  {
    name: 'a state with a moderation row missing its target',
    input: withMod([{ at: 1, by: 'a', action: 'remove' }]),
  },
  { name: 'a state that is not an object', input: 'Cairo league' },
  { name: 'a state that is null', input: null },
]

describe('leagues/remote-roster: the state schema against the reader that replaced it', () => {
  it('answers null for exactly the states the schema refused', () => {
    for (const { name, input } of cases) {
      const expected = oracleState.safeParse(input)
      const roster = parseRemoteRoster({ ok: true, remote: input })
      expect(roster === null, name).toBe(!expected.success)
    }
  })

  it('reads the same fields, with the defaults filled', () => {
    const oracle = oracleState.parse({ league: { title: 'Cairo league', players: [player] } })
    const bare = { league: { title: 'Cairo league', players: [player] } }
    const roster = parseRemoteRoster({ ok: true, remote: bare })
    expect(roster).not.toBeNull()
    expect(roster?.title).toBe(oracle.league.title)
    expect(roster?.round).toBe(oracle.league.currentRound)
    expect(roster?.inviteOnly).toBe(oracle.inviteOnly)
    expect(roster?.liveInvites).toBe(oracle.liveInvites)
    expect(roster?.blockedCount).toBe(oracle.blocked.length)
    expect(roster?.moderation).toEqual([])
    expect(roster?.members).toEqual([{ name: 'member', activityPoints: 40, duels: 3 }])
  })

  it('cleans names through the aliases and keeps the newest moderation rows first', () => {
    const rows = Array.from({ length: MAX_MOD_ROWS + 2 }, (_, index) => ({
      at: 1_700_000_000_000 + index,
      by: 'ahmed',
      action: 'remove' as const,
      target: 'ghost',
    }))
    const roster = parseRemoteRoster({ ok: true, remote: withMod(rows) })
    expect(roster?.moderation).toHaveLength(MAX_MOD_ROWS)
    expect(roster?.moderation[0]?.at).toBe(1_700_000_000_000 + MAX_MOD_ROWS + 1)
    expect(roster?.moderation[0]?.by).toBe('Ahmed')
    expect(roster?.moderation[0]?.target).toBe('a former member')
  })

  it('refuses the envelope when the route did not answer ok', () => {
    expect(parseRemoteRoster({ ok: false, remote: state })).toBeNull()
    expect(parseRemoteRoster(state)?.title).toBe('Cairo league')
  })

  it('describes the roster without ranking it', () => {
    const roster = parseRemoteRoster({ ok: true, remote: state })
    const lines = roster ? describeRosterLines(roster) : []
    expect(lines[0]).toBe('Cairo league · round 2')
    expect(lines.at(-1)).toBe('Listed alphabetically. Activity points are not a ranking.')
  })
})
