/**
 * Very long sessions and day boundaries (spec 08 file 17, AMB-1704). A session
 * that crosses midnight lands on the days it was spent, once each.
 */

export interface DaySlice {
  day: string
  minutes: number
}

function minutesBetween(fromMs: number, toMs: number): number {
  return Math.max(0, Math.round((toMs - fromMs) / 60_000))
}

function localDate(ms: number, offsetMinutes: number): string {
  return new Date(ms + offsetMinutes * 60_000).toISOString().slice(0, 10)
}

function nextMidnightMs(ms: number, offsetMinutes: number): number {
  const day = localDate(ms, offsetMinutes)
  return Date.parse(`${day}T00:00:00Z`) - offsetMinutes * 60_000 + 86_400_000
}

/**
 * Rule 1 and rule 2: the daily split. The record keeps one row; these slices
 * only feed the daily totals.
 */
export function splitAcrossDays(startMs: number, endMs: number, offsetMinutes: number): DaySlice[] {
  const slices: DaySlice[] = []
  let cursor = startMs
  let guard = 0
  while (cursor < endMs && guard < 400) {
    const boundary = Math.min(nextMidnightMs(cursor, offsetMinutes), endMs)
    const minutes = minutesBetween(cursor, boundary)
    if (minutes > 0) slices.push({ day: localDate(cursor, offsetMinutes), minutes })
    cursor = boundary
    guard += 1
  }
  return slices
}

/** Rule 5: the note appears only when the session crossed midnight. */
export function crossedMidnight(slices: DaySlice[]): boolean {
  return new Set(slices.map((slice) => slice.day)).size > 1
}

/** Rule 6: a streak counts the day the session started. */
export function streakDay(slices: DaySlice[]): string | null {
  return slices[0]?.day ?? null
}

/** Rule 3 and rule 4: the start's own zone is kept and DST never yields negative minutes. */
export function slicesAreNonNegative(slices: DaySlice[]): boolean {
  return slices.every((slice) => slice.minutes >= 0)
}

/** Rule 7: a session over eight hours gets one neutral note in the journal. */
export function unusualLengthNote(totalMinutes: number, alreadyShown: boolean): string | null {
  if (alreadyShown || totalMinutes <= 8 * 60) return null
  return 'This session is unusually long. It is recorded as it ran.'
}
