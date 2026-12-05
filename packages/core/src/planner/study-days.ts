/**
 * Learner-zone study-day bucketing (spec 19.4). A study day is the calendar day in the learner's planning
 * zone (setting `calendar.timezone`), shifted by the day-start hour (`calendar.day-start-hour`), so work done
 * at 01:00 with a 04:00 boundary still belongs to the previous study day. Every server and client total
 * for a study day goes through these functions, never through a UTC date prefix, so a Cairo learner's
 * 00:30 session is not counted on the wrong day.
 */
import { dayKeyInZone } from '../planning-zones/index'

/** The study day an instant belongs to, in the given IANA zone with the given day-start hour (0 to 23). */
export function studyDayInZone(
  instant: Date | string | number,
  zone: string,
  dayStartHour: number,
): string {
  const t = new Date(instant).getTime()
  const hour =
    Number.isInteger(dayStartHour) && dayStartHour >= 0 && dayStartHour <= 23 ? dayStartHour : 0
  return dayKeyInZone(t - hour * 3_600_000, zone)
}

export interface TimedAmount {
  /** ISO instant the work happened (a session start or a review time). */
  at: string
  amount: number
}

/** Sum amounts per study day. Rows with an unreadable instant or a non-finite amount are dropped, not guessed. */
export function totalsByStudyDay(
  rows: readonly TimedAmount[],
  zone: string,
  dayStartHour: number,
): Record<string, number> {
  const out: Record<string, number> = {}
  for (const r of rows) {
    if (!Number.isFinite(r.amount) || Number.isNaN(new Date(r.at).getTime())) continue
    const key = studyDayInZone(r.at, zone, dayStartHour)
    out[key] = (out[key] ?? 0) + r.amount
  }
  return out
}
