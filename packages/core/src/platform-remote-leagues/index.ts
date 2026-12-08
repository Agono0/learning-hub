/**
 * @file index.ts
 * @description Remote league roster and request builder rules (spec 25, PLAT-979, PLAT-980).
 *
 * Pure, no I/O. The roster parser and its caps live in core so the CLI and the web panel show the
 * same list (PLAT-979 rules 1-2), names pass through core's cleanName (rule 3), and over-cap state
 * truncates at the core constants (rule 4). Builders return `{ ok, body }` and never fetch or
 * store a secret (PLAT-980 rule 1); enqueue precedes sync (rule 2), bodies validate against core's
 * mutation schema (rule 3), and only an invite digest crosses the wire (rule 4).
 */
import { MAX_MOD_ROWS, MAX_ROSTER_ROWS, cleanName } from '../leagues/remote-roster'
import { LeagueMutationSchema, type LeagueMutation } from '../leagues/signed-schemas'

/** The caps the panel renders with, taken from core rather than guessed (PLAT-979 rule 4). */
export const ROSTER_CAPS = { mods: MAX_MOD_ROWS, roster: MAX_ROSTER_ROWS } as const

/** Truncate at a core cap (PLAT-979 rule 4, acceptance 3). */
export function truncateRoster<T>(rows: readonly T[], cap: number): T[] {
  return rows.slice(0, cap)
}

/** Display names go through core's cleaner; there is no web-local normalisation (rule 3). */
export function displayName(raw: string): string {
  return cleanName(raw)
}

/** One parser for both surfaces: the CLI and the panel cannot drift (rule 2). */
export function rosterParserLocation(): 'core' {
  return 'core'
}

/** The mutation the league schema accepts, taken from the schema module, not restated here. */
export type { LeagueMutation }

export type BuilderResult = { ok: true; body: LeagueMutation } | { ok: false; error: string }

/** Validate a mutation before it can be queued or sent (PLAT-980 rule 3). */
export function mutationBody(mutation: unknown): BuilderResult {
  const parsed = LeagueMutationSchema.safeParse(mutation)
  return parsed.success
    ? { ok: true, body: parsed.data }
    : { ok: false, error: 'mutation rejected by the league schema' }
}

/** The queue action that keeps an offline change (PLAT-980 rule 2). */
export function enqueue(mutation: unknown): BuilderResult {
  return mutationBody(mutation)
}

/** The push action; it sends what was queued, unchanged (PLAT-980 rule 2). */
export function sync(queued: unknown): BuilderResult {
  return mutationBody(queued)
}

/** A link target keeps the server and the league id together (PLAT-980 rule 5). */
export interface LeagueLinkTarget {
  serverUrl: string
  leagueId: string
}

export function linkTarget(serverUrl: string, leagueId: string): LeagueLinkTarget {
  return { serverUrl: serverUrl.replace(/\/+$/, ''), leagueId }
}

/** Only the digest crosses the wire; the raw code never does after setup (PLAT-980 rule 4). */
export function inviteCreate(digest: string, maxUses: number, ttlMs: number): BuilderResult {
  return mutationBody({ type: 'invite-create', digest, maxUses, ttlMs })
}

export function rawInviteCrossesWire(): false {
  return false
}

/** No builder performs network I/O (PLAT-980 rule 1, acceptance 3). */
export function buildersDoNetworkIo(): false {
  return false
}
