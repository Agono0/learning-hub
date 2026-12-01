/**
 * Date math for exam dates (spec 24/06 ARE-080 to ARE-082).
 *
 * An exam date is stored as an ISO day key plus an optional zone. The day key
 * is the whole value: an all-day exam date renders the same day no matter
 * which zone the reader is in (ARE-080 rule 1), because the key is never
 * derived from an instant. Days-left is the difference between the stored key
 * and today in the reader's zone (ARE-082 rule 1).
 */

/** True when `zone` is a zone this runtime can format in. */
export function isValidZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** The ISO day key (YYYY-MM-DD) of an instant read in a zone. */
export function dayKeyInZone(instantMs: number, zone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(instantMs))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

const DAY_MS = 86_400_000

/** UTC midnight ms of an ISO day key; the key is interpreted as a plain day, never zoned. */
function keyToMs(dateKey: string): number {
  return Date.parse(`${dateKey}T00:00:00.000Z`)
}

/** True for a real calendar day in YYYY-MM-DD form. */
export function isIsoDayKey(dateKey: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false
  const ms = keyToMs(dateKey)
  if (Number.isNaN(ms)) return false
  return new Date(ms).toISOString().slice(0, 10) === dateKey
}

/** True for an HH:MM wall clock (00:00 to 23:59). */
export function isWallClock(time: string): boolean {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return false
  return true
}

/**
 * Whole days from today (in `zone`) to `dateKey`: 0 for today, negative once
 * the day has passed. Both sides are plain day keys, so zone changes move
 * neither the exam day nor the comparison day mid-count.
 */
export function daysUntil(dateKey: string, nowMs: number, zone: string): number {
  const todayKey = dayKeyInZone(nowMs, zone)
  return Math.round((keyToMs(dateKey) - keyToMs(todayKey)) / DAY_MS)
}

/** One exam date with its days-left, sorted ascending by date (ARE-082 rule 1). */
export interface ExamDateWithCountdown<T extends { date: string }> {
  entry: T
  daysLeft: number
}

/** Order dates ascending and attach each one's days-left in the reader's zone. */
export function withCountdown<T extends { date: string }>(
  dates: readonly T[],
  nowMs: number,
  zone: string,
): ExamDateWithCountdown<T>[] {
  return dates
    .map((entry) => ({ entry, daysLeft: daysUntil(entry.date, nowMs, zone) }))
    .sort(
      (a, b) =>
        a.entry.date.localeCompare(b.entry.date) ||
        (a.entry as { title?: string }).title?.localeCompare(
          (b.entry as { title?: string }).title ?? '',
        ) ||
        0,
    )
}

/** The period containing `dateKey`, or null (lexicographic compare: keys are ISO days). */
export function periodFor<P extends { startDate: string; endDate: string }>(
  periods: readonly P[],
  dateKey: string,
): P | null {
  return periods.find((p) => p.startDate <= dateKey && dateKey <= p.endDate) ?? null
}

/** True when two periods' day ranges touch or overlap. */
export function periodsOverlap(
  a: { startDate: string; endDate: string },
  b: { startDate: string; endDate: string },
): boolean {
  return a.startDate <= b.endDate && b.startDate <= a.endDate
}
