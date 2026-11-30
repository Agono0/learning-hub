/**
 * The date watcher (spec 14.116 ADT-001, ADT-002): fire a rule a stated number of whole days
 * before or after a date inside a form response.
 *
 * All the decisions are here and are pure, so the rules are testable without a database:
 * - The instant is that calendar day, shifted by the offset, at the stated hour, IN THE
 *   FORM'S ZONE (rule 1). "3 days before" is a midnight and the midnight lives somewhere.
 * - Once per row per date (rule 2): the fired key is `responseId|date`, so a rescan never
 *   repeats it, and an edited date is a new key that re-arms forward only (rule 3).
 * - Future only (rule 5): an instant before the rule existed never fires, so creating a rule
 *   never backfires a hundred stale reminders.
 * - Never late: an instant older than the catch-up window is skipped, because a reminder
 *   that arrives days after its moment is worse than none.
 * - A deleted response is simply not in `rows`, so its pending fire never happens (rule 4).
 */
import type { DateFieldTrigger } from './model'
import { zonedToUtc } from './triggers'

/** How long after its moment a fire may still run (an outage grace, not a backlog). */
export const DATE_CATCHUP_MS = 24 * 3_600_000

export interface DateRow {
  /** Stable response id. */
  id: string
  /** The raw date answer. Only a leading `YYYY-MM-DD` is read. */
  value: unknown
}

/** The calendar day of an answer, or null when it is not a date we can read. */
export function dayOf(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  // Reject 2026-02-31: Date rolls it forward, a real day does not.
  const check = new Date(Date.UTC(y, mo - 1, d))
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d)
    return null
  return `${m[1]}-${m[2]}-${m[3]}`
}

/** The UTC instant a fire is aimed at for one date answer, or null for an unreadable date. */
export function fireInstant(
  value: unknown,
  t: Pick<DateFieldTrigger, 'offsetDays' | 'direction' | 'hour'>,
  zone: string,
): number | null {
  const day = dayOf(value)
  if (day === null) return null
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  const shift = (t.direction === 'before' ? -1 : 1) * t.offsetDays
  // Date.UTC normalises overflow, so day arithmetic crosses month and year ends correctly.
  const shifted = new Date(Date.UTC(y, m - 1, d + shift))
  return zonedToUtc(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
    t.hour,
    0,
    zone,
  )
}

/** The key that records a fire. A new date on the same response is a new key (rule 3). */
export function fireKey(rowId: string, value: unknown): string {
  return `${rowId}|${dayOf(value) ?? ''}`
}

export interface DueFire {
  rowId: string
  day: string
  at: number
  key: string
}

/** Rows whose fire is due now and has not fired, oldest first. */
export function dueDateFires(input: {
  trigger: Pick<DateFieldTrigger, 'offsetDays' | 'direction' | 'hour'>
  zone: string
  rows: readonly DateRow[]
  fired: ReadonlySet<string>
  /** When the rule started watching. Earlier instants never fire (rule 5). */
  watchingSince: number
  now: number
}): DueFire[] {
  const out: DueFire[] = []
  for (const row of input.rows) {
    const at = fireInstant(row.value, input.trigger, input.zone)
    const day = dayOf(row.value)
    if (at === null || day === null) continue
    const key = fireKey(row.id, row.value)
    if (input.fired.has(key)) continue
    if (at < input.watchingSince) continue
    if (at > input.now) continue
    if (input.now - at > DATE_CATCHUP_MS) continue
    out.push({ rowId: row.id, day, at, key })
  }
  return out.sort((a, b) => a.at - b.at || a.rowId.localeCompare(b.rowId))
}

/** The next pending fires, soonest first, so a quiet rule can be checked (ADT-002). */
export function upcomingDateFires(
  input: Omit<Parameters<typeof dueDateFires>[0], 'now'> & { now: number; limit?: number },
): { rowId: string; day: string; at: number }[] {
  const out: { rowId: string; day: string; at: number }[] = []
  for (const row of input.rows) {
    const at = fireInstant(row.value, input.trigger, input.zone)
    const day = dayOf(row.value)
    if (at === null || day === null) continue
    if (input.fired.has(fireKey(row.id, row.value))) continue
    if (at <= input.now || at < input.watchingSince) continue
    out.push({ rowId: row.id, day, at })
  }
  return out.sort((a, b) => a.at - b.at).slice(0, input.limit ?? 10)
}
