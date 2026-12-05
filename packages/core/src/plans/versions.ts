/**
 * Limit versions (LIM-001, spec 15.10): every change to a limit is a row with
 * an effective date, never an edit, so the product can answer "what was the
 * limit on this date" for any date.
 *
 * Invariants kept here:
 * - A version row carries `effectiveFrom` and is closed by the next row's
 *   `effectiveFrom` (its `effectiveTo`); the old value is never overwritten
 *   (rule 1). A change without an effective date is refused at write time
 *   (rule 10), never defaulted to today.
 * - Reads resolve the value in force at the requested instant, not the newest
 *   value (rule 6), so a scheduled change cannot apply early because of one
 *   server's clock. The resolver (ENT-002) is the only caller in product
 *   code; this module is the one code path that interprets history (rule 7).
 * - A change to a limit's unit is a new limit key, never a version row on the
 *   existing key (rule 5, ENT-001 rule 4); {@link insertVersion} refuses a
 *   row whose unit differs from the key's current unit.
 *
 * The audit of who changed what and why lives in the `limit_changes` table
 * (ENT-001 rule 9); this table answers the temporal question. Both are
 * written by the same db-level call so they cannot drift apart.
 */

import type { LimitValue } from './limits'
import { deserializeLimitValue, serializeLimitValue } from './limits'

/** One versioned value of one limit key. */
export interface LimitVersion {
  limitKey: string
  /** Serialized with the named sentinel; never raw Infinity (ENT-001 rule 7). */
  value: LimitValue
  /** Unit must match the key's unit; a unit change is a new key (rule 5). */
  unit: string
  /** ISO instant from which this value is in force. Required (rule 10). */
  effectiveFrom: string
  /** ISO instant at which the next value takes over; null while open-ended. */
  effectiveTo: string | null
  /** Plain-words note shown in the history views (rule 9). */
  note: string
}

/** What {@link insertVersion} needs; `effectiveTo` is derived, never taken. */
export type LimitVersionInput = Omit<LimitVersion, 'effectiveTo'>

/**
 * Validate a new version row against the key's current unit. Pure so the db
 * layer and tests share it. Throws on the two refused shapes (rule 10,
 * rule 5); returns the input unchanged on success.
 */
export function validateVersionInput(
  input: LimitVersionInput,
  currentUnit: string,
): LimitVersionInput {
  if (!input.effectiveFrom || Number.isNaN(Date.parse(input.effectiveFrom))) {
    throw new Error(`limit version for "${input.limitKey}" has no valid effective date (rule 10)`)
  }
  if (input.unit !== currentUnit) {
    throw new Error(
      `unit change on "${input.limitKey}" (${currentUnit} -> ${input.unit}) is a new limit key, ` +
        'not a version row (rule 5)',
    )
  }
  return input
}

/**
 * Close the previously open row when a new one starts: the old row's
 * `effectiveTo` becomes the new row's `effectiveFrom` (rule 1). Rows must be
 * passed sorted by effectiveFrom ascending; returns a new array.
 */
export function closeOpenVersion(rows: LimitVersion[]): LimitVersion[] {
  const sorted = [...rows].sort((a, b) => Date.parse(a.effectiveFrom) - Date.parse(b.effectiveFrom))
  return sorted.map((row, i) => ({
    ...row,
    effectiveTo: i + 1 < sorted.length ? sorted[i + 1]!.effectiveFrom : null,
  }))
}

/**
 * The value in force at `at` (rule 6). Rows are expected open/closed via
 * {@link closeOpenVersion}; a row covers the half-open interval
 * [effectiveFrom, effectiveTo) so the boundary instant belongs to the new
 * value. Returns null when no row covers the instant (before the first
 * version), letting the caller fall back to the seed table value.
 */
export function valueInForceAt(rows: LimitVersion[], at: string): LimitValue | null {
  const t = Date.parse(at)
  if (Number.isNaN(t)) throw new Error(`valueInForceAt: unparseable instant "${at}"`)
  for (const row of closeOpenVersion(rows)) {
    const from = Date.parse(row.effectiveFrom)
    const to = row.effectiveTo === null ? null : Date.parse(row.effectiveTo)
    if (t >= from && (to === null || t < to)) return row.value
  }
  return null
}

/**
 * The version row in force at `at`, for callers that need the note and dates
 * (the history view and the refusal explanation, rule 2).
 */
export function versionInForceAt(rows: LimitVersion[], at: string): LimitVersion | null {
  const t = Date.parse(at)
  if (Number.isNaN(t)) throw new Error(`versionInForceAt: unparseable instant "${at}"`)
  for (const row of closeOpenVersion(rows)) {
    const from = Date.parse(row.effectiveFrom)
    const to = row.effectiveTo === null ? null : Date.parse(row.effectiveTo)
    if (t >= from && (to === null || t < to)) return row
  }
  return null
}

/**
 * A clock-skew-safe "now" read (rule 6): the caller passes its own clock and
 * the worst-case offset it tolerates; a scheduled row inside the offset
 * window is reported separately so the operator can see a change that is
 * about to apply without letting it apply early.
 */
export function scheduledWithin(
  rows: LimitVersion[],
  now: string,
  offsetSeconds: number,
): LimitVersion[] {
  const t = Date.parse(now)
  return closeOpenVersion(rows).filter((row) => {
    const from = Date.parse(row.effectiveFrom)
    return from > t && from <= t + offsetSeconds * 1000
  })
}

/** Serialize a row for the API/history views (sentinel-safe, rule 9). */
export function serializeVersion(row: LimitVersion): Omit<LimitVersion, 'value'> & {
  value: number | string
} {
  return { ...row, value: serializeLimitValue(row.value) }
}

/** Parse a row read back from storage; throws on a corrupt sentinel. */
export function parseVersionRow(
  row: Omit<LimitVersion, 'value'> & { value: unknown },
): LimitVersion {
  return { ...row, value: deserializeLimitValue(row.value) }
}
