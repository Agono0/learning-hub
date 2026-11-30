/**
 * The study day ledger (spec 19.4): one snapshot per study day from `trackingSince` through today, built on
 * the server so a day the planner was never opened still counts. For each day:
 *  - planned minutes: the stored row's number if it has one, else the saved weekly template for that weekday
 *    (0 on the rest day);
 *  - done minutes and reviews: the zone-bucketed totals recomputed from the work tables, so an undone review
 *    or a session synced in later moves the day either way. Stored numbers do not override them.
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
      // Recomputed from the work tables, never raised by the stored copy: a review undone later must lower the
      // day. The stored row is a record for sync, not the source of truth for these two numbers.
      doneMinutes: Math.round(input.focusByDay[day] ?? 0),
      reviewsDone: input.reviewsByDay[day] ?? 0,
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

/** The synced shape of one study_days row, snake case as stored. */
export interface StudyDayRecord {
  day: string
  planned_minutes: number
  done_minutes: number
  reviews_done: number
  close_status: string | null
  close_prompt: string | null
  close_answer: string | null
  closed_at: string | null
  created_at: string
  updated_at: string
}

const num = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0
const txt = (v: unknown): string | null =>
  v === null || v === undefined || v === '' ? null : String(v)

/**
 * Merge two copies of the same study day from two devices. It is commutative, associative and idempotent, so
 * both devices end on the same row whatever order the snapshots arrive in:
 *  - numbers take the larger value (work already done is never lowered by a stale copy);
 *  - the close-out is finalized once: the copy that closed first (earlier `closed_at`, then the smaller status
 *    text) keeps all of its close fields, and a copy with no close never erases one;
 *  - `created_at` is the earlier, `updated_at` the later, so the sync clock still moves forward.
 */
export function mergeStudyDay(a: StudyDayRecord, b: StudyDayRecord): StudyDayRecord {
  const aClosed = txt(a.close_status) !== null
  const bClosed = txt(b.close_status) !== null
  let closeFrom: StudyDayRecord | null = null
  if (aClosed && bClosed) {
    const ak = `${txt(a.closed_at) ?? ''}|${txt(a.close_status)}|${txt(a.close_prompt) ?? ''}|${txt(a.close_answer) ?? ''}`
    const bk = `${txt(b.closed_at) ?? ''}|${txt(b.close_status)}|${txt(b.close_prompt) ?? ''}|${txt(b.close_answer) ?? ''}`
    closeFrom = ak <= bk ? a : b
  } else if (aClosed) closeFrom = a
  else if (bClosed) closeFrom = b
  const created = [a.created_at, b.created_at].filter(Boolean).sort()[0] ?? ''
  const updated = [a.updated_at, b.updated_at].filter(Boolean).sort().reverse()[0] ?? ''
  return {
    day: a.day,
    planned_minutes: Math.max(num(a.planned_minutes), num(b.planned_minutes)),
    done_minutes: Math.max(num(a.done_minutes), num(b.done_minutes)),
    reviews_done: Math.max(num(a.reviews_done), num(b.reviews_done)),
    close_status: closeFrom ? txt(closeFrom.close_status) : null,
    close_prompt: closeFrom ? txt(closeFrom.close_prompt) : null,
    close_answer: closeFrom ? txt(closeFrom.close_answer) : null,
    closed_at: closeFrom ? txt(closeFrom.closed_at) : null,
    created_at: created,
    updated_at: updated,
  }
}
