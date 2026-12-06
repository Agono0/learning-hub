/**
 * "Continue anyway" for a recommended pause (spec 16.89 RMP-003).
 *
 * A pause is advice, never a lock: the learner may always continue, and the panel must not nag them
 * again about the same concept for the rest of the day. The override is local, capped, and records
 * what the check said at the time (the weak prerequisite and its mastery) so a later review can see
 * what was known when the learner chose to go on.
 */

import type { Translate } from './remedial-verdict'
import '../ui/lane-catalogs/subsets/src-lib--remedial-panel'

/** How long a "continue anyway" choice hides the pause for that concept. */
export const OVERRIDE_TTL_MS = 24 * 60 * 60 * 1000

/** At most this many overrides are kept; the oldest go first. */
export const MAX_OVERRIDES = 100

export const OVERRIDE_STORAGE_KEY = 'learning-hub.remedial-overrides'

export interface RemedialOverride {
  concept: string
  /** The weakest prerequisite at the time, when the check named one. */
  prereq: string | null
  /** That prerequisite's mastery then, as the route reported it (a fraction, or null for no data). */
  masteryPct: number | null
  /** Epoch ms when the learner chose to continue. */
  at: number
  /** Epoch ms when the override stops hiding the pause. */
  until: number
}

export type OverrideMap = Record<string, RemedialOverride>

/** Drop the entries whose 24 hours are up. */
export function pruneOverrides(map: OverrideMap, now: number): OverrideMap {
  const next: OverrideMap = {}
  for (const [concept, entry] of Object.entries(map)) {
    if (entry && entry.until > now) next[concept] = entry
  }
  return next
}

/**
 * Record a "continue anyway" choice and return the new map: expired entries dropped, this concept
 * replaced, and the map capped so local storage cannot grow without bound.
 */
export function addOverride(
  map: OverrideMap,
  input: {
    concept: string
    prereq?: string | null
    masteryPct?: number | null
    now: number
  },
): OverrideMap {
  const next = pruneOverrides(map, input.now)
  next[input.concept] = {
    concept: input.concept,
    prereq: input.prereq ?? null,
    masteryPct: input.masteryPct ?? null,
    at: input.now,
    until: input.now + OVERRIDE_TTL_MS,
  }
  const entries = Object.values(next).sort((a, b) => b.at - a.at)
  const capped: OverrideMap = {}
  for (const entry of entries.slice(0, MAX_OVERRIDES)) capped[entry.concept] = entry
  return capped
}

/** The override hiding the pause for this concept right now, if there is one. */
export function activeOverride(
  map: OverrideMap,
  concept: string,
  now: number,
): RemedialOverride | null {
  const entry = map[concept]
  if (!entry) return null
  return entry.until > now ? entry : null
}

/** Remove one concept's override (the panel's Undo). */
export function clearOverride(map: OverrideMap, concept: string): OverrideMap {
  const next = { ...map }
  delete next[concept]
  return next
}

/** "Hidden for another 5 hours." / "Hidden for another hour." — never a raw timestamp. */
export function overrideRemainingText(until: number, now: number, t: Translate): string {
  const hours = Math.max(1, Math.ceil(Math.max(0, until - now) / (60 * 60 * 1000)))
  return t('curriculum.remedial.hidden', { hours })
}

/** Parse the stored map defensively: a corrupt or foreign value yields an empty map. */
export function parseOverrides(raw: string | null, now = 0): OverrideMap {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const map: OverrideMap = {}
    for (const [concept, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue
      const entry = value as Partial<RemedialOverride>
      if (typeof entry.until !== 'number' || typeof entry.at !== 'number') continue
      map[concept] = {
        concept,
        prereq: typeof entry.prereq === 'string' ? entry.prereq : null,
        masteryPct: typeof entry.masteryPct === 'number' ? entry.masteryPct : null,
        at: entry.at,
        until: entry.until,
      }
    }
    return pruneOverrides(map, now)
  } catch {
    return {}
  }
}

export function serializeOverrides(map: OverrideMap): string {
  return JSON.stringify(map)
}
