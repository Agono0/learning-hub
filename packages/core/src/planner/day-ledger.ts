/**
 * The study day ledger (spec 19.4): one snapshot per study day from `trackingSince` through today, built on
 * the server so a day the planner was never opened still counts. For each day:
 *  - planned minutes: the stored row's number if it has one, else the saved weekly template for that weekday
 *    (0 on the rest day);
 *  - done minutes and reviews: the larger of the stored number and the zone-bucketed totals from the work
 *    tables, so a late sync or a session logged afterwards raises the day and nothing lowers it.
 * Days before `trackingSince` are not invented: the learner had no plan then, so nothing was missed.
 * This is the single place the planner cards get their per-day numbers from.
 */
import { addDayKeys } from '../planning-zones/index'
import type { CloseOutRecord, DaySnapshot } from './close-out'

export interface StoredDay {
  day: string
  plannedMinutes: number
  doneMinutes: number
  reviewsDone: number
  closeStatus: string | null
  closePrompt: string | null
  closeAnswer: string | null
  closedAt: string | null
}

export interface LedgerInput {
  trackingSince: string
  today: string
  stored: readonly StoredDay[]
  focusByDay: Readonly<Record<string, number>>
  reviewsByDay: Readonly<Record<string, number>>
  /** Template minutes per weekday, index 0 = Sunday. */
  plannedByWeekday: readonly number[]
  restDay: number | null
}

export interface Ledger {
  snapshots: DaySnapshot[]
  records: CloseOutRecord[]
}

const MAX_DAYS = 60

export function buildLedger(input: LedgerInput): Ledger {
  const byDay = new Map(input.stored.map((r) => [r.day, r]))
  const snapshots: DaySnapshot[] = []
  // Cap the walk so a very old trackingSince cannot make a large response.
  let start = input.trackingSince
  const floor = addDayKeys(input.today, -(MAX_DAYS - 1))
  if (start < floor) start = floor
  for (let day = start; day <= input.today; day = addDayKeys(day, 1)) {
    const row = byDay.get(day)
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
    const templated =
      input.restDay === weekday ? 0 : Math.max(0, input.plannedByWeekday[weekday] ?? 0)
    snapshots.push({
      dayKey: day,
      plannedMinutes: row ? row.plannedMinutes || templated : templated,
      doneMinutes: Math.max(row?.doneMinutes ?? 0, Math.round(input.focusByDay[day] ?? 0)),
      reviewsDone: Math.max(row?.reviewsDone ?? 0, input.reviewsByDay[day] ?? 0),
    })
  }
  const records: CloseOutRecord[] = input.stored
    .filter((r) => r.closeStatus === 'closed' || r.closeStatus === 'skipped')
    .map((r) => ({
      dayKey: r.day,
      status: r.closeStatus as 'closed' | 'skipped',
      promptId: r.closePrompt ?? '',
      ...(r.closeAnswer ? { answer: r.closeAnswer } : {}),
      at: r.closedAt ?? '',
    }))
    .sort((a, b) => (a.dayKey < b.dayKey ? 1 : -1))
  return { snapshots, records }
}
