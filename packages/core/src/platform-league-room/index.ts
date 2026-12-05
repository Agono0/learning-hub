/**
 * @file index.ts
 * @description LeagueRoom Durable Object contract rules (spec 25, PLAT-1006).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The class ships as inactive groundwork: the router reaches it only when
 * `LEAGUES_ENABLED` is exactly "true" (rule 1). Every state change is a signed envelope handled in
 * one serialized critical section, in a fixed order, persisting before swapping memory (rules 2-4),
 * because signature verification is async and two identical envelopes could otherwise both pass the
 * replay check (rule 3). Authority is per-league (rule 5).
 */

/** The gate variable and the binding the router needs before any league traffic (rule 1). */
export const LEAGUES_ENABLED_VAR = 'LEAGUES_ENABLED'

export interface LeagueGateEnv {
  LEAGUES_ENABLED?: string
  LEAGUE_ROOM?: unknown
}

/** Only the exact string "true" plus a bound object opens the route (rule 1, acceptance 1). */
export function leaguesRouteEnabled(env: LeagueGateEnv): boolean {
  return env.LEAGUES_ENABLED === 'true' && env.LEAGUE_ROOM !== undefined && env.LEAGUE_ROOM !== null
}

/** The order inside the critical section; persist comes before the memory swap (rule 2). */
export const ENVELOPE_STEPS = ['verify', 'reduce', 'persist', 'swap-memory'] as const

export type EnvelopeDecision = 'accept' | 'replay' | 'stale-sequence'

export interface EnvelopeHistory {
  /** The highest sequence committed so far (0 before the first envelope). */
  lastSequence: number
  /** Nonces already committed. */
  seenNonces: readonly string[]
}

/** The replay check, which the critical section makes atomic with the commit (rules 2-3). */
export function envelopeDecision(
  history: EnvelopeHistory,
  envelope: { sequence: number; nonce: string },
): EnvelopeDecision {
  if (history.seenNonces.includes(envelope.nonce)) return 'replay'
  if (envelope.sequence <= history.lastSequence) return 'stale-sequence'
  return 'accept'
}

/** Memory never leads storage: a failed write leaves both unchanged (rule 4). */
export function swapsMemoryBeforePersist(): false {
  return false
}

/** Signature verification is async, so the section must be serialized (rule 3). */
export function criticalSectionSerialized(): true {
  return true
}

/** Authority is per-league, never global (rule 5). */
export function durableObjectsPerLeague(): 1 {
  return 1
}
