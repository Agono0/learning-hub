/**
 * Closing a day, carrying what was left and replanning the rest (spec 08
 * AMB-503). Pure rules over one day's plan items.
 *
 * Carrying moves the plan reference and never the task: an item keeps its id and
 * its task id, so the same piece of work cannot appear twice (rule 3). A paused
 * habit or an archived task is never brought back by a carry (rule 7), and a day
 * with no plan has no adherence figure at all rather than zero percent (rule 6).
 */

export const ITEM_STATES = ['planned', 'done', 'partial', 'carried', 'dropped'] as const
export type ItemState = (typeof ITEM_STATES)[number]

/** Rule 2: after three carries the item is flagged for splitting or dropping. */
export const CARRY_FLAG_AFTER = 3

export interface PlanItem {
  id: string
  /** The task this item points at. Carrying never changes it. */
  taskId: string
  /** The day the item was planned for, as a local date key. Carrying keeps it (rule 2). */
  date: string
  state: ItemState
  plannedMinutes: number
  /** Rule 1: partial work records the minutes actually spent. */
  spentMinutes?: number
  carryCount: number
  /** A paused habit is not carried (rule 7). */
  paused?: boolean
  /** An archived task is not carried (rule 7). */
  archived?: boolean
}

export interface CloseDayResult {
  done: PlanItem[]
  partial: PlanItem[]
  carried: PlanItem[]
  dropped: PlanItem[]
}

/** Rules 1 and 2: what the close-day sheet lists, grouped by what happened. */
export function closeDay(items: readonly PlanItem[]): CloseDayResult {
  const group = (state: ItemState) => items.filter((item) => item.state === state)
  return {
    done: group('done'),
    partial: group('partial'),
    carried: group('carried'),
    dropped: group('dropped'),
  }
}

export interface CarryResult {
  /** The items as they stand after the carry, same ids and same task ids. */
  items: PlanItem[]
  /** The ids that were carried this time. */
  carried: string[]
  /** Ids that reached three carries and need splitting or dropping (rule 2). */
  flagged: string[]
  /** Ids left alone because they are paused, archived or already settled (rule 7). */
  skipped: string[]
}

/**
 * Rule 2 and 3: every unfinished item is carried by counting the carry and
 * leaving everything else alone. Nothing is duplicated and nothing is recreated,
 * so a task carried four times is still one task. Paused and archived items are
 * skipped rather than resurrected (rule 7), and an item that reached the flag
 * threshold is reported so the sheet can ask for a decision instead of carrying
 * it forever.
 */
export function carryForward(items: readonly PlanItem[]): CarryResult {
  const carried: string[] = []
  const flagged: string[] = []
  const skipped: string[] = []
  const next = items.map((item) => {
    const unfinished = item.state === 'planned' || item.state === 'partial'
    if (!unfinished) {
      skipped.push(item.id)
      return item
    }
    if (item.paused || item.archived) {
      skipped.push(item.id)
      return item
    }
    const carryCount = item.carryCount + 1
    carried.push(item.id)
    if (carryCount >= CARRY_FLAG_AFTER) flagged.push(item.id)
    return { ...item, state: 'carried' as ItemState, carryCount }
  })
  return { items: next, carried, flagged, skipped }
}

export interface PlanAdherence {
  plannedMinutes: number
  completedMinutes: number
  /** Completed against planned, 0 to 100, rounded down so it never overstates. */
  percent: number
}

/**
 * Rule 5: planned minutes against completed minutes, both numbers. Rule 6: a day
 * with no plan has no figure, and a plan with no planned minutes has none either,
 * because a percentage of nothing is not a measurement.
 */
export function adherence(items: readonly PlanItem[]): PlanAdherence | null {
  if (items.length === 0) return null
  const plannedMinutes = items.reduce((sum, item) => sum + Math.max(0, item.plannedMinutes), 0)
  if (plannedMinutes === 0) return null
  const completedMinutes = items.reduce((sum, item) => {
    if (item.state === 'done') return sum + Math.max(0, item.plannedMinutes)
    if (item.state === 'partial') return sum + Math.max(0, item.spentMinutes ?? 0)
    return sum
  }, 0)
  const percent = Math.min(100, Math.floor((completedMinutes / plannedMinutes) * 100))
  return { plannedMinutes, completedMinutes, percent }
}

export interface ReplanResult {
  /** The unfinished items in their new order, fitting the remaining capacity. */
  order: PlanItem[]
  /** Minutes the new order uses. */
  usedMinutes: number
  /** Items that did not fit and stay for the next day. */
  leftOut: PlanItem[]
  /** Rule 4: the previous order, so the replan can be undone in one step. */
  undo: PlanItem[]
}

/**
 * Rule 4: one action takes the unfinished items and the capacity that is left and
 * gives back an order, with the previous order kept for undo. Paused and archived
 * items are not part of a replan (rule 7), and the capacity is never exceeded.
 */
export function replan(items: readonly PlanItem[], remainingMinutes: number): ReplanResult {
  const previous = [...items]
  const candidates = items.filter(
    (item) =>
      (item.state === 'planned' || item.state === 'partial') && !item.paused && !item.archived,
  )
  const order: PlanItem[] = []
  const leftOut: PlanItem[] = []
  let usedMinutes = 0
  for (const item of candidates) {
    const remaining =
      item.state === 'partial'
        ? Math.max(0, item.plannedMinutes - (item.spentMinutes ?? 0))
        : item.plannedMinutes
    if (usedMinutes + remaining > remainingMinutes) {
      leftOut.push(item)
      continue
    }
    usedMinutes += remaining
    order.push(item)
  }
  return { order, usedMinutes, leftOut, undo: previous }
}
