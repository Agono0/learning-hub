/**
 * Learning HUB: reminder schedule rules. Recurrence (RMD-002), zone modes
 * (RMD-001), date-relative offsets (RMD-003) and missed-reminder grouping
 * (RMD-005). Pure functions over `YYYY-MM-DD` day keys and epoch milliseconds;
 * nothing reads a clock. Wall time in a zone goes through `zonedToUtc`.
 */
import { zonedToUtc } from '../automations/triggers'

const DAY_MS = 86_400_000

function parseDay(day: string): { y: number; m: number; d: number } {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return { y, m, d }
}

function dayNumber(day: string): number {
  const { y, m, d } = parseDay(day)
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS)
}

function dayFromNumber(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10)
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

/** 0 is Sunday, as `Date#getUTCDay` says. */
function weekdayOf(n: number): number {
  return (((n + 4) % 7) + 7) % 7
}

export type Recurrence =
  | { kind: 'daily'; every: number }
  | { kind: 'weekly'; every: number; days: number[] }
  | { kind: 'monthly-date'; every: number; day: number }
  /** `nth` is 1 to 4, or -1 for the last such weekday of the month. */
  | { kind: 'monthly-weekday'; every: number; nth: 1 | 2 | 3 | 4 | -1; weekday: number }

export type RecurrenceEnd =
  { kind: 'never' } | { kind: 'until'; day: string } | { kind: 'count'; count: number }

export interface ReminderRule {
  /** First fire day. Every-N counts from here, not from creation (RMD-002 rule 3). */
  start: string
  recurrence: Recurrence
  end: RecurrenceEnd
  /** Sunday 0 to Saturday 6. The week-start setting (CAL-001). Default Sunday. */
  weekStart?: number
}

const HORIZON_DAYS = 3660

function positive(n: unknown): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1
}

/** The rule a reminder is saved with, or the reason it is not valid. */
export function validateRule(rule: ReminderRule): string | null {
  const r = rule.recurrence
  if (!positive(r.every)) return 'every must be a whole number of 1 or more'
  if (r.kind === 'weekly') {
    if (r.days.length === 0 || r.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
      return 'weekly needs weekdays from 0 to 6'
    }
  }
  if (r.kind === 'monthly-date' && (!Number.isInteger(r.day) || r.day < 1 || r.day > 31)) {
    return 'monthly day must be 1 to 31'
  }
  if (r.kind === 'monthly-weekday' && (r.weekday < 0 || r.weekday > 6))
    return 'weekday must be 0 to 6'
  if (rule.end.kind === 'count' && !positive(rule.end.count)) return 'count must be 1 or more'
  if (rule.end.kind === 'until' && rule.end.day < rule.start) return 'end is before the first fire'
  return null
}

/** True when a monthly-by-date rule moves to the last day of a short month (rule 2): say so at creation. */
export function clampsShortMonths(rule: ReminderRule): boolean {
  return rule.recurrence.kind === 'monthly-date' && rule.recurrence.day > 28
}

function matches(rule: ReminderRule, n: number, startN: number): boolean {
  const r = rule.recurrence
  const diff = n - startN
  if (r.kind === 'daily') return diff % r.every === 0
  if (r.kind === 'weekly') {
    if (!r.days.includes(weekdayOf(n))) return false
    const ws = rule.weekStart ?? 0
    const weekIndex = (day: number) => Math.floor((day - ((weekdayOf(day) - ws + 7) % 7)) / 7)
    return (weekIndex(n) - weekIndex(startN)) % r.every === 0
  }
  const cur = parseDay(dayFromNumber(n))
  const first = parseDay(dayFromNumber(startN))
  const monthDiff = (cur.y - first.y) * 12 + (cur.m - first.m)
  if (monthDiff < 0 || monthDiff % r.every !== 0) return false
  if (r.kind === 'monthly-date') return cur.d === Math.min(r.day, daysInMonth(cur.y, cur.m))
  if (weekdayOf(n) !== r.weekday) return false
  if (r.nth === -1) return cur.d + 7 > daysInMonth(cur.y, cur.m)
  return Math.ceil(cur.d / 7) === r.nth
}

/**
 * The next `limit` fire days from the first fire day, honouring the end
 * condition (rule 4). The first fire is the start day when it matches, else
 * the first day after it that does.
 */
export function fireDays(rule: ReminderRule, limit: number): string[] {
  if (validateRule(rule) !== null || limit < 1) return []
  const startN = dayNumber(rule.start)
  const out: string[] = []
  const max = rule.end.kind === 'count' ? Math.min(limit, rule.end.count) : limit
  for (let n = startN; n < startN + HORIZON_DAYS && out.length < max; n += 1) {
    const day = dayFromNumber(n)
    if (rule.end.kind === 'until' && day > rule.end.day) break
    if (matches(rule, n, startN)) out.push(day)
  }
  return out
}

/** The preview shown at creation: the next three fires, from the same evaluator (rule 4). */
export function previewFires(rule: ReminderRule): string[] {
  return fireDays(rule, 3)
}

/** Weekday numbers for the 'weekdays' and 'weekend' shortcuts. The weekend list comes from the setting (rule 1). */
export function weekdayShortcut(
  kind: 'weekdays' | 'weekend',
  weekend: readonly number[],
  weekStart = 0,
): number[] {
  const all = [0, 1, 2, 3, 4, 5, 6].map((i) => (weekStart + i) % 7)
  return all.filter((d) => (kind === 'weekend') === weekend.includes(d))
}

export type ZoneMode = { kind: 'fixed'; zone: string } | { kind: 'device' }

/**
 * The instant a reminder fires on `day` at `time` ("HH:MM"). A fixed zone uses
 * its own wall time wherever the device is; a follows-device reminder uses the
 * device's current zone, so a zone change moves the instant and keeps the wall
 * time (RMD-001 rules 1 and 2).
 */
export function fireInstant(day: string, time: string, mode: ZoneMode, deviceZone: string): number {
  const { y, m, d } = parseDay(day)
  const [hh, mm] = time.split(':').map(Number) as [number, number]
  return zonedToUtc(y, m, d, hh, mm, mode.kind === 'fixed' ? mode.zone : deviceZone)
}

export interface ReminderTarget {
  /** False once the page, row, task or card set is gone. */
  exists: boolean
}

/** A reminder whose target is deleted is cleared with a note, never fired at a dead link (RMD-001 rule 4). */
export function targetOutcome(target: ReminderTarget): 'fire' | 'clear-with-note' {
  return target.exists ? 'fire' : 'clear-with-note'
}

/** Offsets are stored in minutes whatever unit the user picked (RMD-003 rule 1). */
export function offsetMinutes(amount: number, unit: 'minutes' | 'hours' | 'days'): number {
  const factor = unit === 'days' ? 1440 : unit === 'hours' ? 60 : 1
  return Math.round(amount * factor)
}

export type Anchor = { kind: 'instant'; ms: number } | { kind: 'day'; day: string }

/**
 * The instant for a reminder set relative to a date: the anchor minus the
 * offset. A date with no time anchors to the day-start hour (rule 3).
 */
export function relativeFireInstant(
  anchor: Anchor,
  offsetMin: number,
  zone: string,
  dayStartHour: number,
): number {
  const base =
    anchor.kind === 'instant'
      ? anchor.ms
      : (() => {
          const { y, m, d } = parseDay(anchor.day)
          return zonedToUtc(y, m, d, dayStartHour, 0, zone)
        })()
  return base - offsetMin * 60_000
}

export type DateChangeOutcome =
  { action: 'schedule'; at: number } | { action: 'fire-now'; note: 'moved' } | { action: 'clear' }

/**
 * What happens when the anchor date changes (rule 2 and 4). Deleting the date
 * clears the reminder. Moving it shifts the reminder by the same offset. If the
 * new time is already past, the user's saved choice says fire now with a
 * 'moved' note, or clear.
 */
export function onAnchorChange(
  anchor: Anchor | null,
  offsetMin: number,
  zone: string,
  dayStartHour: number,
  nowMs: number,
  ifPast: 'fire-now' | 'clear',
): DateChangeOutcome {
  if (anchor === null) return { action: 'clear' }
  const at = relativeFireInstant(anchor, offsetMin, zone, dayStartHour)
  if (at > nowMs) return { action: 'schedule', at }
  return ifPast === 'fire-now' ? { action: 'fire-now', note: 'moved' } : { action: 'clear' }
}

export interface MissedReminder {
  id: string
  /** When it should have fired. */
  dueAt: number
  /** Time-critical classes (an exam countdown milestone) show alone (RMD-005 rule 2). */
  timeCritical: boolean
  acknowledged?: boolean
}

export interface MissedPlan {
  individual: MissedReminder[]
  /** One in-app item that lists these. Empty means no group item. */
  group: MissedReminder[]
}

/** Missed in the last 24 hours group on next open (a proposal, rule 1). */
export const MISSED_WINDOW_HOURS = 24

/**
 * Plans the in-app surface for reminders missed while the device was off.
 * Anything older than the window or already acknowledged is dropped, and
 * nothing is re-posted to the OS (rule 3). Time-critical ones show one by one;
 * the rest become a single group, oldest first.
 */
export function planMissed(
  reminders: readonly MissedReminder[],
  nowMs: number,
  windowHours = MISSED_WINDOW_HOURS,
): MissedPlan {
  const floor = nowMs - windowHours * 3_600_000
  const live = reminders
    .filter((r) => r.acknowledged !== true && r.dueAt <= nowMs && r.dueAt >= floor)
    .sort((a, b) => a.dueAt - b.dueAt)
  return {
    individual: live.filter((r) => r.timeCritical),
    group: live.filter((r) => !r.timeCritical),
  }
}

/** Dismissing the group acknowledges everything it lists (rule 4). */
export function acknowledgeGroup(plan: MissedPlan): string[] {
  return plan.group.map((r) => r.id)
}
