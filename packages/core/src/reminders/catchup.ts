/**
 * Reminder catch-up (RMD-005): what a person sees on the next open after
 * reminders came due while the app was closed.
 *
 * The window, the acknowledgement rule and the time-critical split live in
 * `./schedule` (`planMissed`, `acknowledgeGroup`). This module turns the rows a
 * store returns into that shape and keeps the reminder key format in one place,
 * so a repository, a route and a screen cannot disagree about what "the same
 * reminder" means.
 *
 * Nothing here reads a clock: `nowMs` is passed in, so the window is testable
 * and a device whose clock is wrong fails the same way everywhere.
 */
import { MISSED_WINDOW_HOURS, planMissed } from './schedule'


/** The classes a reminder can belong to. NTF-005 decides which one is time-critical. */
export const REMINDER_CLASSES = ['task', 'habit', 'exam', 'study'] as const
export type ReminderClass = (typeof REMINDER_CLASSES)[number]

export function isReminderClass(value: unknown): value is ReminderClass {
  return typeof value === 'string' && (REMINDER_CLASSES as readonly string[]).includes(value)
}

/**
 * Only an exam milestone is time-critical (NTF-005 class list), so only it
 * shows on its own instead of joining the group. A task reminder keeps its
 * meaning for the rest of the day; an exam that started is worth one line.
 */
export function isTimeCritical(kind: ReminderClass): boolean {
  return kind === 'exam'
}

/** The stable key a reminder is remembered (and acknowledged) by. */
export function reminderKey(kind: ReminderClass, sourceId: number): string {
  return `${kind}:${sourceId}`
}

/** Inverse of {@link reminderKey}; null when the key was not written by it. */
export function parseReminderKey(key: string): { kind: ReminderClass; sourceId: number } | null {
  const at = key.indexOf(':')
  if (at <= 0) return null
  const kind = key.slice(0, at)
  const rest = key.slice(at + 1)
  if (!isReminderClass(kind) || !/^\d+$/.test(rest)) return null
  return { kind, sourceId: Number(rest) }
}

/** One reminder the store says came due. */
export interface DueReminder {
  /** `reminderKey(kind, sourceId)`, or any stable id for a source without a row. */
  id: string
  kind: ReminderClass
  /** The words the surface shows for this reminder (a task title, an exam name). */
  title: string
  /** Epoch milliseconds the reminder was due. */
  dueAt: number
  sourceId: number | null
  /** True when it was already dismissed on this device. */
  acknowledged?: boolean
}

/** A due reminder as the surface receives it. */
export interface CatchupItem extends DueReminder {
  timeCritical: boolean
  /** `dueAt` as ISO, so the client never re-derives a timestamp from a number. */
  dueIso: string
}

export interface ReminderCatchupPlan {
  /** Time-critical reminders, one by one. */
  individual: CatchupItem[]
  /** Everything else, as one grouped item. */
  group: CatchupItem[]
  total: number
  windowHours: number
  /** True when there is nothing to show and the surface stays hidden. */
  empty: boolean
}

/**
 * The plan for the next open. Anything older than the window, still in the
 * future or already acknowledged is dropped; the rest splits into the
 * time-critical ones and the group (RMD-005 rules 1 and 2).
 */
export function buildCatchup(
  due: readonly DueReminder[],
  nowMs: number,
  windowHours = MISSED_WINDOW_HOURS,
): ReminderCatchupPlan {
  const items = new Map<string, CatchupItem>()
  for (const reminder of due) {
    // A duplicate id means two rows claim the same reminder; the first wins so a
    // double-count can never show the same reminder twice.
    if (items.has(reminder.id)) continue
    items.set(reminder.id, {
      ...reminder,
      timeCritical: isTimeCritical(reminder.kind),
      dueIso: new Date(reminder.dueAt).toISOString(),
    })
  }
  const plan = planMissed(
    [...items.values()].map((item) => ({
      id: item.id,
      dueAt: item.dueAt,
      timeCritical: item.timeCritical,
      acknowledged: item.acknowledged,
    })),
    nowMs,
    windowHours,
  )
  const pick = (ids: readonly string[]): CatchupItem[] =>
    ids.map((id) => items.get(id)).filter((item): item is CatchupItem => item !== undefined)
  const individual = pick(plan.individual.map((entry) => entry.id))
  const group = pick(plan.group.map((entry) => entry.id))
  return {
    individual,
    group,
    total: individual.length + group.length,
    windowHours,
    empty: individual.length + group.length === 0,
  }
}

/** What a dismiss targets: the group, one item, or the whole surface. */
export type DismissTarget = { kind: 'group' } | { kind: 'item'; id: string } | { kind: 'all' }

/**
 * The ids a dismiss acknowledges. Dismissing the group acknowledges everything
 * it lists (rule 4); an individual item acknowledges only itself; `all` covers
 * both surfaces.
 */
export function dismissIds(plan: ReminderCatchupPlan, target: DismissTarget): string[] {
  if (target.kind === 'all') return [...plan.individual, ...plan.group].map((item) => item.id)
  if (target.kind === 'group') return plan.group.map((item) => item.id)
  const known = [...plan.individual, ...plan.group].some((item) => item.id === target.id)
  return known ? [target.id] : []
}

/** Every id in the plan, for a caller that has to reason about the whole set. */
export function planIds(plan: ReminderCatchupPlan): string[] {
  return [...plan.individual, ...plan.group].map((item) => item.id)
}
