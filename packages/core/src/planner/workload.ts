/**
 * PLN-113 — planned versus actual study time, and the workload of a day and a week.
 *
 * Planned time is the sum of task estimates; actual time is what tracked sessions recorded. The day
 * header compares planned minutes with the study hours the learner has available and warns when planned
 * exceeds available. The warning is visible and never blocks (rule 3). Weekly totals use the week start
 * the learner chose and a named IANA zone, never a fixed minute offset, so a week that holds a daylight
 * saving change totals the same sessions on the same days (rule 4).
 */
import { dayKeyInZone } from '../planning-zones/index'
import { planWeekStart, planDayAdd, planDayRange } from './plan-days'

export interface WorkloadTask {
  id: number
  /** Estimate in minutes; null when the task has none (it counts as zero planned, and is reported). */
  estimateMinutes: number | null
  /** Tracked minutes for the day asked about. */
  trackedMinutes: number
  isDone?: boolean
}

export interface DayWorkload {
  date: string
  plannedMinutes: number
  actualMinutes: number
  availableMinutes: number
  /** Planned minus available, when positive. */
  overByMinutes: number
  /** True when planned exceeds available. The warning does not block anything. */
  overcommitted: boolean
  /** Tasks counted with no estimate: the screen says the planned figure is a floor. */
  unestimatedTasks: number
  /** Per task chips: planned and actual side by side. */
  chips: { id: number; plannedMinutes: number; actualMinutes: number; overrun: boolean }[]
}

/** Workload of one day from its tasks and the study minutes available that day. */
export function dayWorkload(
  date: string,
  tasks: readonly WorkloadTask[],
  availableMinutes: number,
): DayWorkload {
  const avail = Math.max(0, Math.round(availableMinutes))
  let planned = 0
  let actual = 0
  let unestimated = 0
  const chips: DayWorkload['chips'] = []
  for (const t of tasks) {
    const p = t.estimateMinutes == null ? 0 : Math.max(0, Math.round(t.estimateMinutes))
    const a = Math.max(0, Math.round(t.trackedMinutes))
    if (t.estimateMinutes == null) unestimated++
    planned += p
    actual += a
    chips.push({ id: t.id, plannedMinutes: p, actualMinutes: a, overrun: p > 0 && a > p })
  }
  const over = Math.max(0, planned - avail)
  return {
    date,
    plannedMinutes: planned,
    actualMinutes: actual,
    availableMinutes: avail,
    overByMinutes: over,
    overcommitted: over > 0,
    unestimatedTasks: unestimated,
    chips,
  }
}

/** One tracked session with real start and end instants. */
export interface TrackedSession {
  taskId: number
  /** ISO instants. */
  startedAt: string
  endedAt: string
}

export interface OverlapReport {
  /** Pairs of sessions that ran at the same time on different tasks. */
  overlaps: { a: number; b: number; minutes: number }[]
  /** Total minutes in which two or more tasks were tracked at once. */
  parallelMinutes: number
}

/** Find sessions for different tasks that overlap in time. Same-task overlap is a data fault and is ignored. */
export function findParallelTracking(sessions: readonly TrackedSession[]): OverlapReport {
  const rows = sessions
    .map((s) => ({ taskId: s.taskId, start: Date.parse(s.startedAt), end: Date.parse(s.endedAt) }))
    .filter((s) => Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start)
    .sort((x, y) => x.start - y.start)
  const overlaps: OverlapReport['overlaps'] = []
  const events: { at: number; delta: number }[] = []
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i]!
    events.push({ at: a.start, delta: 1 }, { at: a.end, delta: -1 })
    for (let j = i + 1; j < rows.length; j++) {
      const b = rows[j]!
      if (b.start >= a.end) break
      if (a.taskId === b.taskId) continue
      const minutes = Math.round((Math.min(a.end, b.end) - b.start) / 60_000)
      if (minutes > 0) overlaps.push({ a: a.taskId, b: b.taskId, minutes })
    }
  }
  events.sort((x, y) => x.at - y.at || x.delta - y.delta)
  let depth = 0
  let last = 0
  let parallelMs = 0
  for (const e of events) {
    if (depth >= 2) parallelMs += e.at - last
    depth += e.delta
    last = e.at
  }
  return { overlaps, parallelMinutes: Math.round(parallelMs / 60_000) }
}

export interface StartTrackingDecision {
  allowed: boolean
  /** The tasks already being tracked, when refused. */
  runningTaskIds: number[]
  reason: string | null
}

/** Rule 2: tracking a second task at the same time is refused unless the learner chose parallel work. */
export function canStartTracking(
  runningTaskIds: readonly number[],
  taskId: number,
  parallelEnabled: boolean,
): StartTrackingDecision {
  const others = runningTaskIds.filter((id) => id !== taskId)
  if (others.length === 0 || parallelEnabled)
    return { allowed: true, runningTaskIds: [...others], reason: null }
  return {
    allowed: false,
    runningTaskIds: [...others],
    reason: 'Another task is being tracked. Turn on parallel work to track two at once.',
  }
}

export interface WeekTotals {
  weekStart: string
  /** Seven day keys from the week start. */
  days: string[]
  perDayMinutes: Record<string, number>
  totalMinutes: number
}

/**
 * Weekly totals of tracked sessions, bucketed by the day key in `zone` (an IANA name) and the week start
 * the learner chose (0 = Sunday … 6 = Saturday). A session is counted on the day it started, in the zone,
 * so a week with a spring-forward or fall-back day has 23 or 25 hours and the same sessions on the same days.
 */
export function weekTotals(
  sessions: readonly { startedAt: string; minutes: number }[],
  anyDayInWeek: string,
  weekStart: number,
  zone: string,
): WeekTotals {
  const start = planWeekStart(anyDayInWeek, weekStart)
  const days = planDayRange(start, planDayAdd(start, 6))
  const perDay: Record<string, number> = Object.fromEntries(days.map((d) => [d, 0]))
  let total = 0
  for (const s of sessions) {
    if (!Number.isFinite(s.minutes) || s.minutes < 0 || Number.isNaN(Date.parse(s.startedAt)))
      continue
    const key = dayKeyInZone(s.startedAt, zone)
    if (key in perDay) {
      perDay[key]! += s.minutes
      total += s.minutes
    }
  }
  return { weekStart: start, days, perDayMinutes: perDay, totalMinutes: total }
}
