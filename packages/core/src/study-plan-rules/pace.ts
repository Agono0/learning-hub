/**
 * Learning HUB: slippage, catch-up mode, the daily ceiling, and defer or drop
 * (PLN-181, PLN-183, PLN-184, PLN-185). The planner says things early, never
 * exceeds a limit the person set, and does not undo a decision on a rebalance.
 */

export const MODEL_MAX_PER_DAY = 500

export interface DayResult {
  day: string
  target: number
  done: number
}

export type Slippage =
  | { kind: 'none'; reason: 'no-target' | 'not-enough-data' | 'on-pace' }
  | { kind: 'behind'; gapItems: number; gapDays: number; assumption: 'current-7-day-pace' }

/**
 * Items due against items done over the last 7 days. Needs 5 days of data and a
 * target. A single missed day is noise: two consecutive days under 50 percent
 * of target are needed. The figure is recomputed on every read.
 */
export function slippage(last7: readonly DayResult[]): Slippage {
  const days = last7.slice(-7)
  if (days.every((d) => d.target <= 0)) return { kind: 'none', reason: 'no-target' }
  const withTarget = days.filter((d) => d.target > 0)
  if (withTarget.length < 5) return { kind: 'none', reason: 'not-enough-data' }
  const tail = withTarget.slice(-2)
  const twoMisses = tail.length === 2 && tail.every((d) => d.done < d.target * 0.5)
  const due = withTarget.reduce((n, d) => n + d.target, 0)
  const done = withTarget.reduce((n, d) => n + Math.min(d.done, d.target), 0)
  const gap = due - done
  if (!twoMisses || gap <= 0) return { kind: 'none', reason: 'on-pace' }
  const perDay = due / withTarget.length
  return {
    kind: 'behind',
    gapItems: gap,
    gapDays: Math.round((gap / perDay) * 10) / 10,
    assumption: 'current-7-day-pace',
  }
}

/** Shown once per week unless the gap widens. A dismissal never hides a widening gap. */
export function showSlippageWarning(
  gapItems: number,
  lastShown: { at: number; gap: number } | null,
  dismissedGap: number | null,
  nowMs: number,
): boolean {
  if (dismissedGap !== null && gapItems <= dismissedGap) return false
  if (!lastShown) return true
  if (gapItems > lastShown.gap) return true
  return nowMs - lastShown.at >= 7 * 24 * 60 * 60 * 1000
}

export const CATCH_UP_LENGTHS = [3, 5, 7] as const
export type CatchUpLength = (typeof CATCH_UP_LENGTHS)[number]

export interface CatchUpPlan {
  newTarget: number
  appliedLimit: 'none' | 'model-cap' | 'user-ceiling'
  days: CatchUpLength
  startDay: string
  endDay: string
  returnTarget: number
}

export type CatchUpRefusal = 'already-active' | 'bad-length' | 'no-room'

function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/**
 * A higher daily target for 3, 5 or 7 days, never above the model cap or the
 * person's ceiling, and the screen says which one applied. A second catch-up
 * cannot start while one is active.
 */
export function planCatchUp(input: {
  currentTarget: number
  wantedTarget: number
  ceiling: number | null
  days: number
  startDay: string
  active: boolean
}): { ok: true; plan: CatchUpPlan } | { ok: false; reason: CatchUpRefusal } {
  if (input.active) return { ok: false, reason: 'already-active' }
  if (!(CATCH_UP_LENGTHS as readonly number[]).includes(input.days))
    return { ok: false, reason: 'bad-length' }
  const ceiling = input.ceiling ?? MODEL_MAX_PER_DAY
  const cap = Math.min(MODEL_MAX_PER_DAY, ceiling)
  const newTarget = Math.min(input.wantedTarget, cap)
  if (newTarget <= input.currentTarget) return { ok: false, reason: 'no-room' }
  const appliedLimit =
    input.wantedTarget <= cap ? 'none' : ceiling <= MODEL_MAX_PER_DAY ? 'user-ceiling' : 'model-cap'
  return {
    ok: true,
    plan: {
      newTarget,
      appliedLimit,
      days: input.days as CatchUpLength,
      startDay: input.startDay,
      endDay: addDays(input.startDay, input.days - 1),
      returnTarget: input.currentTarget,
    },
  }
}

/** The target for a day: the raised one inside the window, the previous one after it. Ending early keeps work done. */
export function catchUpTargetFor(
  plan: CatchUpPlan,
  day: string,
  endedEarlyOn: string | null,
): number {
  if (day < plan.startDay) return plan.returnTarget
  if (endedEarlyOn !== null && day >= endedEarlyOn) return plan.returnTarget
  return day <= plan.endDay ? plan.newTarget : plan.returnTarget
}

/** A first-day miss does not end the mode, and the warning shows once. */
export function firstDayMissWarning(missedFirstDay: boolean, alreadyWarned: boolean): boolean {
  return missedFirstDay && !alreadyWarned
}

export interface Ceiling {
  items: number
  minutes: number | null
}

/** The ceiling cannot be set above the model cap. */
export function validateCeiling(
  c: Ceiling,
): { ok: true } | { ok: false; error: 'above_model_cap' | 'not_positive' } {
  if (!(c.items > 0) || (c.minutes !== null && !(c.minutes > 0)))
    return { ok: false, error: 'not_positive' }
  return c.items > MODEL_MAX_PER_DAY ? { ok: false, error: 'above_model_cap' } : { ok: true }
}

export interface PlannedDay {
  day: string
  items: number
  minutes: number
}

export interface CeilingReport {
  full: string[]
  over: string[]
}

/** Days at the ceiling are marked full. Days over a lowered ceiling are flagged, and nothing is deleted. */
export function ceilingReport(days: readonly PlannedDay[], c: Ceiling): CeilingReport {
  const at = (d: PlannedDay) => d.items >= c.items || (c.minutes !== null && d.minutes >= c.minutes)
  const over = (d: PlannedDay) => d.items > c.items || (c.minutes !== null && d.minutes > c.minutes)
  return { full: days.filter(at).map((d) => d.day), over: days.filter(over).map((d) => d.day) }
}

/** What a day can still take. A plan that cannot fit says so instead of exceeding. */
export function roomLeft(day: PlannedDay, c: Ceiling): { items: number; minutes: number | null } {
  return {
    items: Math.max(0, c.items - day.items),
    minutes: c.minutes === null ? null : Math.max(0, c.minutes - day.minutes),
  }
}

export const DROP_REASONS = ['too-big', 'not-needed', 'no-time', 'done-elsewhere', 'other'] as const
export type DropReason = (typeof DROP_REASONS)[number]
export const REASON_TEXT_MAX = 280
export const RESTORE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000

export interface PlanItem {
  id: string
  plannedDay: string
  deferrals: number
  hardDeadline: string | null
  dropped?: { at: number; reason: DropReason; lastPlannedDay: string }
}

export type DeferResult =
  | { ok: true; item: PlanItem; offerDrop: boolean }
  | { ok: false; error: 'past_hard_deadline'; deadline: string }

/** Deferring past a hard deadline is refused with the deadline named. Three deferrals in a row offer a drop. */
export function defer(item: PlanItem, toDay: string): DeferResult {
  if (item.hardDeadline && toDay > item.hardDeadline)
    return { ok: false, error: 'past_hard_deadline', deadline: item.hardDeadline }
  const deferrals = item.deferrals + 1
  return { ok: true, item: { ...item, plannedDay: toDay, deferrals }, offerDrop: deferrals >= 3 }
}

export function drop(
  item: PlanItem,
  reason: DropReason,
  text: string | undefined,
  nowMs: number,
):
  | { ok: true; item: PlanItem; text: string | null }
  | { ok: false; error: 'text_too_long' | 'bad_reason' } {
  if (!DROP_REASONS.includes(reason)) return { ok: false, error: 'bad_reason' }
  if (text !== undefined && text.length > REASON_TEXT_MAX)
    return { ok: false, error: 'text_too_long' }
  return {
    ok: true,
    item: { ...item, dropped: { at: nowMs, reason, lastPlannedDay: item.plannedDay } },
    text: text ?? null,
  }
}

/** A dropped item is never re-added by a rebalance. */
export function rebalanceCandidates(items: readonly PlanItem[]): PlanItem[] {
  return items.filter((i) => !i.dropped)
}

/** Dropping is reversible for 30 days, and the restore puts the item back at its last planned day. */
export function restore(
  item: PlanItem,
  nowMs: number,
): { ok: true; item: PlanItem } | { ok: false; error: 'not_dropped' | 'window_closed' } {
  if (!item.dropped) return { ok: false, error: 'not_dropped' }
  if (nowMs - item.dropped.at > RESTORE_WINDOW_MS) return { ok: false, error: 'window_closed' }
  const { dropped, ...rest } = item
  return { ok: true, item: { ...rest, plannedDay: dropped.lastPlannedDay } }
}
