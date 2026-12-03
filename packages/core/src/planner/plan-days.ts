/**
 * Calendar-day arithmetic for the planner modules (spec 19). A plan day is a `YYYY-MM-DD` key in the
 * learner's planning zone. Arithmetic here is on the key itself, through UTC noon, so it never moves
 * with the server's zone or a daylight-saving change: adding one day to `2026-03-28` is always
 * `2026-03-29`, whatever the zone does at midnight.
 */

const KEY = /^(\d{4})-(\d{2})-(\d{2})$/

/** True when `value` is a real calendar day key (rejects `2026-02-30`). */
export function isPlanDay(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const m = KEY.exec(value)
  if (!m) return false
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12))
  return (
    d.getUTCFullYear() === Number(m[1]) &&
    d.getUTCMonth() === Number(m[2]) - 1 &&
    d.getUTCDate() === Number(m[3])
  )
}

function toNoonUtc(key: string): number {
  if (!isPlanDay(key)) throw new RangeError(`not a plan day key: ${String(key)}`)
  const m = KEY.exec(key)!
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12)
}

/** The day key `days` after `key` (negative goes back). */
export function planDayAdd(key: string, days: number): string {
  if (!Number.isInteger(days)) throw new RangeError('days must be an integer')
  const d = new Date(toNoonUtc(key) + days * 86_400_000)
  return d.toISOString().slice(0, 10)
}

/** Whole days from `a` to `b` (positive when `b` is later). */
export function planDayDiff(a: string, b: string): number {
  return Math.round((toNoonUtc(b) - toNoonUtc(a)) / 86_400_000)
}

/** 0 = Sunday … 6 = Saturday, the convention of `PlanBlock.day`. */
export function planDayWeekday(key: string): number {
  return new Date(toNoonUtc(key)).getUTCDay()
}

/** Inclusive list of day keys from `from` to `to`; empty when `to` is before `from`. */
export function planDayRange(from: string, to: string): string[] {
  const n = planDayDiff(from, to)
  const out: string[] = []
  for (let i = 0; i <= n; i++) out.push(planDayAdd(from, i))
  return out
}

/** The first day of the week containing `key`, for a week that starts on `weekStart` (0 = Sunday). */
export function planWeekStart(key: string, weekStart: number): string {
  if (!Number.isInteger(weekStart) || weekStart < 0 || weekStart > 6)
    throw new RangeError('weekStart must be 0 to 6')
  const back = (planDayWeekday(key) - weekStart + 7) % 7
  return planDayAdd(key, -back)
}
