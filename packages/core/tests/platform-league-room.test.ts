import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  criticalSectionSerialized,
  durableObjectsPerLeague,
  ENVELOPE_STEPS,
  envelopeDecision,
  leaguesRouteEnabled,
  swapsMemoryBeforePersist,
} from '../src/platform-league-room'

const workerIndex = readFileSync(
  new URL('../../../apps/worker/src/index.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1006 LeagueRoom Durable Object contract', () => {
  it('acceptance 1: unset or non-exact values leave the route closed', () => {
    const binding = { idFromName: () => ({}) }
    expect(leaguesRouteEnabled({ LEAGUE_ROOM: binding })).toBe(false)
    expect(leaguesRouteEnabled({ LEAGUES_ENABLED: 'false', LEAGUE_ROOM: binding })).toBe(false)
    expect(leaguesRouteEnabled({ LEAGUES_ENABLED: 'TRUE', LEAGUE_ROOM: binding })).toBe(false)
    expect(leaguesRouteEnabled({ LEAGUES_ENABLED: 'true' })).toBe(false)
    expect(leaguesRouteEnabled({ LEAGUES_ENABLED: 'true', LEAGUE_ROOM: binding })).toBe(true)
  })

  it('rule 1: the router gate in the shipped entry matches this one', () => {
    expect(workerIndex).toContain("env.LEAGUES_ENABLED !== 'true' || !env.LEAGUE_ROOM")
  })

  it('rule 2: persist happens before the memory swap', () => {
    expect(ENVELOPE_STEPS).toEqual(['verify', 'reduce', 'persist', 'swap-memory'])
    expect(swapsMemoryBeforePersist()).toBe(false)
  })

  it('acceptance 2: a replayed envelope is rejected after the first commit', () => {
    const history = { lastSequence: 4, seenNonces: ['n-4'] }
    expect(envelopeDecision(history, { sequence: 4, nonce: 'n-4' })).toBe('replay')
    expect(envelopeDecision(history, { sequence: 5, nonce: 'n-4' })).toBe('replay')
    expect(envelopeDecision(history, { sequence: 5, nonce: 'n-5' })).toBe('accept')
  })

  it('rule 2: an older sequence with a fresh nonce is refused as stale', () => {
    expect(envelopeDecision({ lastSequence: 4, seenNonces: [] }, { sequence: 3, nonce: 'x' })).toBe(
      'stale-sequence',
    )
  })

  it('rules 3 and 5: one serialized section, one object per league', () => {
    expect(criticalSectionSerialized()).toBe(true)
    expect(durableObjectsPerLeague()).toBe(1)
  })
})
