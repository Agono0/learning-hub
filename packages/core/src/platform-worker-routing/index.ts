/**
 * @file index.ts
 * @description Worker routing and publish bounds (spec 25, PLAT-1010).
 *
 * Pure, no I/O. The Durable Object classes are exported from the entry as the runtime binding
 * requires (rule 1), the leagues route needs both the variable and the binding (rule 2, reusing the
 * gate from PLAT-1006 rather than restating it), publish bodies cap at 512 KiB (rule 3), and tags
 * parse defensively so a malformed field yields an empty list instead of a throw (rule 4).
 */
import { leaguesRouteEnabled, type LeagueGateEnv } from '../platform-league-room'

/** Largest accepted publish body: a share string plus metadata, an assumed limit (rule 3). */
export const PUBLISH_MAX_BYTES = 512 * 1024

/** The classes the entry must export for the runtime binding (rule 1). */
export const DURABLE_OBJECT_EXPORTS = [
  'StudyRoom',
  'BossRaid',
  'LeagueRoom',
  'PairingRoom',
] as const

/** The double gate: either the variable or the binding missing means no league traffic (rule 2). */
export function leaguesRouteOpen(env: LeagueGateEnv): boolean {
  return leaguesRouteEnabled(env)
}

/** Defensive tag parsing: non-array or non-string members drop out, a parse failure is an empty list. */
export function safeTags(raw: unknown): string[] {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw
    return Array.isArray(value) ? value.filter((tag): tag is string => typeof tag === 'string') : []
  } catch {
    return []
  }
}

/** A publish body over the cap is rejected before parsing (rule 3, acceptance 2). */
export function publishBodyOverCap(byteLength: number): boolean {
  return byteLength > PUBLISH_MAX_BYTES
}
