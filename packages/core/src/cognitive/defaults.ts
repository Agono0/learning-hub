/**
 * Learning HUB — Recent values and form prefill (OBS-004).
 *
 * "Defaults and recognition over recall": a form should not ask a person to
 * type what they typed last time. This module owns the memory of recent
 * values per field and the two things a form does with it — prefill the
 * field, and offer the past values as a list instead of an empty box
 * (recognition beats recall; Nielsen 1993, "Response times and errors").
 *
 * Deliberately small and pure: the store is a plain record the host persists,
 * so the same rules run on web, native and CLI. Comparison is case- and
 * accent-folded through `foldCommandText` (the command palette's folder, so
 * "Cairo" and "cairo" are one recent value, not two), and Arabic tag forms
 * fold the same way they do everywhere else in the app.
 *
 * Reset is total by construction: `resetDefaults()` returns an empty store,
 * so there is no "default that cannot be cleared" state.
 */
import { foldCommandText } from '../commands/fuzzy'

/** How many past values a single field remembers. */
export const RECENT_VALUES_PER_FIELD = 5

export interface RecentValue {
  /** The value as the person last typed it (trimmed, original case). */
  value: string
  /** Epoch ms of the last use. */
  at: number
  /** How many times the value has been used, so a favourite outranks a one-off. */
  uses: number
}

/** Field id to its recent values, newest first. Persisted by the host. */
export type RecentStore = Record<string, RecentValue[]>

export interface Prefill {
  /** The value to put in the field, or null when there is nothing to reuse. */
  value: string | null
  source: 'recent' | 'none'
}

function sameValue(a: string, b: string): boolean {
  return foldCommandText(a) === foldCommandText(b)
}

/**
 * Records a value for a field. A repeat use moves the existing entry to the
 * front and bumps its count rather than adding a duplicate, so the list stays
 * a set of distinct choices. Empty input is ignored, never stored as a blank
 * default.
 */
export function recordRecentValue(
  store: RecentStore,
  field: string,
  value: string,
  now: number,
): RecentStore {
  const cleaned = value.trim()
  if (!cleaned) return store
  const previous = store[field] ?? []
  const match = previous.find((entry) => sameValue(entry.value, cleaned))
  const entry: RecentValue = match
    ? { value: cleaned, at: now, uses: match.uses + 1 }
    : { value: cleaned, at: now, uses: 1 }
  const rest = previous.filter((existing) => !sameValue(existing.value, cleaned))
  return { ...store, [field]: [entry, ...rest].slice(0, RECENT_VALUES_PER_FIELD) }
}

/** The remembered values for a field, newest first. */
export function recentValues(store: RecentStore, field: string): RecentValue[] {
  return store[field] ?? []
}

/** What a field should show before the person touches it. */
export function prefillField(field: string, store: RecentStore): Prefill {
  const [newest] = recentValues(store, field)
  return newest ? { value: newest.value, source: 'recent' } : { value: null, source: 'none' }
}

/** Prefills every field that has something to reuse; leaves the rest empty. */
export function prefillForm(
  fields: readonly string[],
  store: RecentStore,
): Record<string, string> {
  const filled: Record<string, string> = {}
  for (const field of fields) {
    const prefill = prefillField(field, store)
    if (prefill.value !== null) filled[field] = prefill.value
  }
  return filled
}

/**
 * The options a field offers instead of a blank box: recent values first, then
 * any suggestions the caller supplies, deduplicated the same folded way.
 */
export function choiceOptions(
  field: string,
  store: RecentStore,
  suggestions: readonly string[] = [],
): string[] {
  const seen = new Set<string>()
  const options: string[] = []
  const candidates = [...recentValues(store, field).map((entry) => entry.value), ...suggestions]
  for (const candidate of candidates) {
    const cleaned = candidate.trim()
    if (!cleaned) continue
    const key = foldCommandText(cleaned)
    if (seen.has(key)) continue
    seen.add(key)
    options.push(cleaned)
  }
  return options
}

/** Forgets one field's values (rule 3: clear defaults). */
export function clearFieldDefaults(store: RecentStore, field: string): RecentStore {
  const next = { ...store }
  delete next[field]
  return next
}

/** Forgets everything (rule 4: reset). */
export function resetDefaults(): RecentStore {
  return {}
}
