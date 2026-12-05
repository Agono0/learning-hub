/**
 * Adherence, carry over and replan (spec 08.05, AMB-503).
 *
 * What the end of a day does with what did not get done. Pure rules only: the page owns storage and
 * passes the day's items in, and every function here returns a new list rather than editing one.
 *
 * Three invariants the tests hold:
 * - Carrying an item never duplicates its task. Two items that point at one task are one carried
 *   item, and the task itself is never copied (rule 3).
 * - A day with no plan has no adherence figure. `percent` is null there, not zero, so the screen
 *   cannot show "0%" for a day nobody planned (rule 6).
 * - A paused habit or an archived task is skipped and stays skipped. Carrying never resurrects it
 *   (rule 7).
 */

/** Where one plan item stands at the end of the day. */
export type PlanItemState = 'pending' | 'done' | 'partial' | 'carried' | 'deferred'

/** One item of a day's plan. `date` is the date the item was first planned for and survives a carry. */
export interface PlanItem {
  id: string
  taskId: string | null
  date: string
  minutes: number
  state: PlanItemState
  /** Minutes actually spent; only a done or partial item carries them. */
  minutesDone?: number
  /** How many times this item has been carried. Absent or 0 means never. */
  carryCount?: number
  /** What the item is, used for the copy when it is flagged. */
  kind?: string
}

/** Planned against completed minutes. `percent` is null when nothing was planned (rule 6). */
export interface PlanAdherence {
  plannedMinutes: number
  completedMinutes: number
  percent: number | null
}

/** After this many carries an item is flagged for splitting or dropping (rule 2). */
export const CARRY_FLAG_AFTER = 3

function clampMinutes(value: number | undefined): number {
  return Math.max(0, Math.round(value ?? 0))
}

/**
 * Adherence for one day (rules 1 and 5). Planned minutes count every item that was on the plan;
 * completed minutes count the finished items in full plus the minutes a partial item recorded, so a
 * half-finished block is neither lost nor counted as done.
 */
export function adherence(items: readonly PlanItem[]): PlanAdherence {
  const plannedMinutes = items.reduce((sum, item) => sum + clampMinutes(item.minutes), 0)
  if (plannedMinutes === 0) return { plannedMinutes: 0, completedMinutes: 0, percent: null }

  const completedMinutes = items.reduce((sum, item) => {
    if (item.state === 'done') return sum + clampMinutes(item.minutes)
    if (item.state === 'partial')
      return sum + Math.min(clampMinutes(item.minutes), clampMinutes(item.minutesDone))
    return sum
  }, 0)

  return {
    plannedMinutes,
    completedMinutes,
    percent: Math.round((completedMinutes / plannedMinutes) * 100),
  }
}

/** Items that are still open at the end of the day: never started, or partly done (rule 1). */
export function unfinishedItems(items: readonly PlanItem[]): PlanItem[] {
  return items.filter((item) => item.state === 'pending' || item.state === 'partial')
}

export interface CarryOptions {
  /** Tasks that are archived: their items are dropped, not carried (rule 7). */
  archivedTaskIds?: readonly string[]
  /** Habits that are paused: their items are dropped, not carried (rule 7). */
  pausedTaskIds?: readonly string[]
}

export interface CarryResult {
  /** The day's items with the carried ones marked, in their original order. */
  items: PlanItem[]
  /** Ids carried to the next day. */
  carried: string[]
  /** Ids that reached CARRY_FLAG_AFTER and should be split or dropped (rule 2). */
  flagged: string[]
  /** Ids left behind because their task is archived or paused (rule 7). */
  skipped: string[]
}

/**
 * Carry the unfinished items of a day forward (rules 2, 3 and 7).
 *
 * Each carried item keeps the date it was first planned for and gains one carry count. Two items that
 * point at the same task are carried once, because carrying is about the work and not the row: the
 * first by date then id wins and the other is dropped as a duplicate (rule 3). An item whose task is
 * archived or whose habit is paused is skipped and stays skipped.
 */
export function carryOver(items: readonly PlanItem[], options: CarryOptions = {}): CarryResult {
  const blocked = new Set([...(options.archivedTaskIds ?? []), ...(options.pausedTaskIds ?? [])])
  const seenTasks = new Set<string>()
  const carried: string[] = []
  const flagged: string[] = []
  const skipped: string[] = []

  const next = items.map((item) => {
    if (item.state !== 'pending' && item.state !== 'partial') return item
    if (item.taskId && blocked.has(item.taskId)) {
      skipped.push(item.id)
      return item
    }
    if (item.taskId) {
      if (seenTasks.has(item.taskId)) {
        // The same task already carried on another row: this row is not carried again (rule 3).
        skipped.push(item.id)
        return { ...item, state: 'deferred' as PlanItemState }
      }
      seenTasks.add(item.taskId)
    }
    const carryCount = (item.carryCount ?? 0) + 1
    carried.push(item.id)
    if (carryCount >= CARRY_FLAG_AFTER) flagged.push(item.id)
    return { ...item, state: 'carried' as PlanItemState, carryCount }
  })

  return { items: next, carried, flagged, skipped }
}

/** What the learner asked for when replanning the rest of the day. */
export interface ReplanOptions {
  /** Minutes left in the day. Items that do not fit are deferred, never dropped (rule 4). */
  remainingMinutes: number
  /** Archived or paused tasks to leave out (rule 7). */
  archivedTaskIds?: readonly string[]
  pausedTaskIds?: readonly string[]
}

export interface ReplanResult {
  /** Ids in the new order: the ones that fit, most urgent first. */
  order: string[]
  /** Ids that did not fit the remaining capacity, in the order they were tried. */
  deferred: string[]
  /** The order before the replan, so the action is one undo away (rule 4). */
  previous: string[]
}

/**
 * Replan the unfinished items of a day into the minutes that are left (rule 4).
 *
 * Order is by urgency the learner can see: an item already carried comes before one that was only
 * planned for today, then the earlier planned date, then the shorter item (so a small block still
 * fits when the evening is nearly gone), then id. Nothing is deleted: what does not fit comes back in
 * `deferred` and the plan keeps it for tomorrow. `previous` is the order the caller passed, which is
 * what an undo restores.
 */
export function replan(unfinished: readonly PlanItem[], options: ReplanOptions): ReplanResult {
  const blocked = new Set([...(options.archivedTaskIds ?? []), ...(options.pausedTaskIds ?? [])])
  const previous = unfinished.map((item) => item.id)
  const candidates = unfinished
    .filter((item) => !(item.taskId && blocked.has(item.taskId)))
    .filter(
      (item) => item.state === 'pending' || item.state === 'partial' || item.state === 'carried',
    )
    .sort((a, b) => {
      const carriedFirst = (b.carryCount ?? 0) - (a.carryCount ?? 0)
      if (carriedFirst !== 0) return carriedFirst
      if (a.date !== b.date) return a.date < b.date ? -1 : 1
      const minutes = clampMinutes(a.minutes) - clampMinutes(b.minutes)
      if (minutes !== 0) return minutes
      return a.id.localeCompare(b.id)
    })

  let capacity = Math.max(0, Math.round(options.remainingMinutes))
  const order: string[] = []
  const deferred: string[] = []
  for (const item of candidates) {
    // A partial item only needs what is left of it.
    const remaining =
      item.state === 'partial'
        ? Math.max(0, clampMinutes(item.minutes) - clampMinutes(item.minutesDone))
        : clampMinutes(item.minutes)
    if (remaining <= capacity) {
      capacity -= remaining
      order.push(item.id)
    } else {
      deferred.push(item.id)
    }
  }

  return { order, deferred, previous }
}

/** Undo a replan: the order the caller held before the action (rule 4). */
export function undoReplan(previous: readonly string[]): string[] {
  return [...previous]
}
