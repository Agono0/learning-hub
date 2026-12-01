/**
 * Statistics accuracy rules (AMB-907): the ONE place day, week and month
 * boundaries are decided, so no two screens can disagree (the stats pages,
 * streak card and exports all import from here).
 *
 * Rules implemented:
 * 1. A session counts toward the local date of its start (records carry
 *    that date as `localDate`, captured at write time).
 * 2. A session that crosses midnight counts entirely toward its start
 *    date; callers disclose this on hover via `crossesMidnight`.
 * 3. Weeks use the configured first day and start at local midnight.
 * 4. Months use calendar months of the stored local date. (The Hijri
 *    calendar changes month GROUPING only via the UI's calendar choice;
 *    day counts are unaffected. Grouping here is proleptic Gregorian over
 *    the stored local dates.)
 * 5. Rounding to whole minutes happens at display, never in storage, and a
 *    total is summed from stored seconds before it is rounded.
 * 6. A report generated before the last correction is marked stale when reopened.
 */

export type DateKey = string // 'YYYY-MM-DD'

/** Day key a session counts toward (rules 1-2). */
export function sessionDayKey(record: { localDate: string }): DateKey {
  return record.localDate
}

/** Local date part of an ISO timestamp that carries its own offset, else null. */
function localDateOfIso(iso: string): DateKey | null {
  const match = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}/.exec(iso)
  // A bare `Z` timestamp is UTC, not the record's local zone, so it proves nothing here.
  if (!match || !/[+-]\d{2}:?\d{2}$/.test(iso)) return null
  return match[1]
}

/**
 * True when the session ran past local midnight (disclosed on hover, rule 2).
 *
 * The answer comes from the end timestamp's own offset when it carries one, so
 * a 23:30 to 00:20 session crosses even though it lasts under an hour. Records
 * stored without an offset fall back to the old duration test, which is only
 * right for sessions that run a whole day or more.
 */
export function crossesMidnight(record: {
  localDate: string
  endedAt: string
  startedAt: string
}): boolean {
  const endKey = localDateOfIso(record.endedAt)
  if (endKey) return endKey !== record.localDate
  const hours = (Date.parse(record.endedAt) - Date.parse(record.startedAt)) / 3_600_000
  return hours >= 24
}

/** The local date a session counts toward, taken from its own offset (rules 1 and 2). */
export function sessionLocalDate(record: {
  localDate?: string
  startedAt: string
}): DateKey | null {
  if (record.localDate) return record.localDate
  return localDateOfIso(record.startedAt)
}

/** Adds days to a date key, returning a new key. */
export function addDaysToKey(key: DateKey, days: number): DateKey {
  const d = new Date(`${key}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Days from a to b (b - a), whole days. */
export function daysBetweenKeys(a: DateKey, b: DateKey): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)
}

/** ISO weekday of a date key: 1 = Monday .. 7 = Sunday. */
export function isoWeekday(key: DateKey): number {
  const day = new Date(`${key}T00:00:00Z`).getUTCDay()
  return day === 0 ? 7 : day
}

/**
 * First day of the week containing `key`, given the user's configured first
 * day (1 = Monday .. 7 = Sunday, matching AMB-300 rule 4). Weeks start at
 * local midnight by construction because keys are local dates (rule 3).
 */
export function weekStartFor(key: DateKey, firstDayOfWeek: number): DateKey {
  const shift = (isoWeekday(key) - firstDayOfWeek + 7) % 7
  return addDaysToKey(key, -shift)
}

/**
 * Month bucket of a date key (rule 4). Gregorian by default; a caller whose UI
 * is set to another calendar passes its own month function, which changes the
 * grouping only and never the day counts.
 */
export function monthKeyFor(key: DateKey, calendarMonthOf?: (key: DateKey) => string): string {
  return calendarMonthOf ? calendarMonthOf(key) : key.slice(0, 7)
}

/** Display rounding: seconds in, whole minutes out (rule 5). */
export function secondsToDisplayMinutes(seconds: number): number {
  return Math.round(seconds / 60)
}

/**
 * Rule 5: totals are summed from stored seconds and rounded once at display,
 * so a day of three 40 second sessions shows 2 minutes, not 3.
 */
export function totalDisplayMinutes(seconds: readonly number[]): number {
  return secondsToDisplayMinutes(seconds.reduce((sum, value) => sum + value, 0))
}

/**
 * Rule 6: a report generated before the last correction is stale, and the
 * screen says so instead of showing numbers that no longer match.
 */
export function reportIsStale(report: {
  generatedAt: string
  lastCorrectionAt?: string | null
}): boolean {
  if (!report.lastCorrectionAt) return false
  const generated = Date.parse(report.generatedAt)
  const corrected = Date.parse(report.lastCorrectionAt)
  if (Number.isNaN(generated) || Number.isNaN(corrected)) return false
  return corrected > generated
}
