/**
 * Lock end time for the extension surfaces (LOK-602 rule 3).
 *
 * The popup used `toLocaleTimeString()` with no date, so a lock that ends after
 * midnight showed only a clock time and read as if it ended today. A focus lock
 * is capped at four hours, so crossing midnight is rare but real, and the one
 * time it happens the user is told the wrong day.
 *
 * The rule here: same day shows the time, any other day shows the date and the
 * time. Everything is a pure function of the two instants and the locale, so it
 * is tested in Node.
 */

/** True when both instants fall on the same calendar day in local time. */
export function isSameLocalDay(a: number, b: number): boolean {
  const first = new Date(a)
  const second = new Date(b)
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  )
}

/**
 * Formats a lock's end for display: the clock time when it ends today, the date
 * and the clock time otherwise. An invalid instant returns an empty string
 * rather than "Invalid Date".
 */
export function formatLockEnd(endsAt: number, now: number, locale: string): string {
  if (!Number.isFinite(endsAt)) return ''
  const end = new Date(endsAt)
  if (Number.isNaN(end.getTime())) return ''
  const time = end.toLocaleTimeString(locale)
  if (isSameLocalDay(endsAt, now)) return time
  return `${end.toLocaleDateString(locale)} ${time}`
}
