/**
 * Learning HUB — Scene task strip (AMB-040).
 *
 * The ambient screen shows a short strip of the user's own tasks: the same
 * tasks the task system owns, never a second list (AMB-040 acceptance: a task
 * created on the scene appears in the task system and the other way round).
 * This module is the pure part — what the strip shows, what "current task"
 * means, and what happens to the strip when one task is ticked off.
 *
 * Rules:
 * - The strip shows at most `maxRows` open tasks, in the task system's own
 *   order, so the scene never re-sorts the user's plan (AMB-040.1).
 * - One task may be marked current; it stays in its place in the list but the
 *   screen shows it under the timer (AMB-040.2). A current id that no longer
 *   matches an open task is dropped rather than shown stale.
 * - Ticking a task off hands "current" to the next open task in order, or
 *   clears it, so the timer never keeps pointing at something already done.
 * - Rows are 44 px tall on touch, which is why the limit is a constant here
 *   and not a number each surface picks (AMB-040.3).
 */

/** Limits shared by the strip, the picker and the tests. */
export const SCENE_TASK_LIMITS = {
  /** Rows in the strip before it stops being glanceable. */
  maxRows: 6,
  /** Minimum touch target height, in CSS pixels (AMB-040 acceptance). */
  touchTargetPx: 44,
  /** Title length the strip can show without truncating mid-word. */
  titleMax: 120,
} as const

/** The fields the strip needs; the task system's row is a superset. */
export interface SceneTaskLike {
  id: number
  title: string
  /** True when the task is completed or dropped out of the open list. */
  done?: boolean
  /** The task system's own completed flag (`isDone` on a TaskItem row). */
  isDone?: boolean
  /** Display order from the task system; ties break by id. */
  order?: number
}

export interface SceneTaskRow {
  id: number
  title: string
  /** The task shown under the timer. */
  current: boolean
}

export interface SceneTaskStrip {
  rows: SceneTaskRow[]
  /** The id shown under the timer, or null. */
  currentId: number | null
  /** Open tasks beyond the strip, so the UI can say "+3 more". */
  hidden: number
  /** Open and done counts for the header line. */
  open: number
  done: number
}

/** True when the row is finished: the scene's `done` or the task system's `isDone`. */
export function isTaskDone(task: SceneTaskLike): boolean {
  return task.done === true || task.isDone === true
}

/** Orders tasks the way the task system does: explicit order, then id. */
export function orderSceneTasks<T extends SceneTaskLike>(tasks: T[]): T[] {
  return tasks.slice().sort((a, b) => {
    const ao = a.order ?? 0
    const bo = b.order ?? 0
    if (ao !== bo) return ao - bo
    return a.id - b.id
  })
}

/**
 * Builds the strip. `currentId` is kept only when it still names an open task;
 * the strip never shows a completed task as the thing the user is working on.
 */
export function buildSceneTaskStrip(
  tasks: SceneTaskLike[],
  options: { currentId?: number | null; limit?: number } = {},
): SceneTaskStrip {
  const limit = Math.max(
    1,
    Math.min(options.limit ?? SCENE_TASK_LIMITS.maxRows, SCENE_TASK_LIMITS.maxRows),
  )
  const ordered = orderSceneTasks(tasks)
  const openTasks = ordered.filter((task) => !isTaskDone(task))
  const doneCount = ordered.length - openTasks.length
  const currentId =
    options.currentId != null && openTasks.some((task) => task.id === options.currentId)
      ? options.currentId
      : null
  const visible = openTasks.slice(0, limit)
  return {
    rows: visible.map((task) => ({
      id: task.id,
      title: truncateTitle(task.title),
      current: task.id === currentId,
    })),
    currentId,
    hidden: Math.max(0, openTasks.length - visible.length),
    open: openTasks.length,
    done: doneCount,
  }
}

/**
 * What "current" becomes when one task is ticked off: the next open task in
 * display order, or null when the list is done. Passing the completed id as
 * `completedId` keeps the rule honest even when the caller's list is stale.
 */
export function nextCurrentTask(
  tasks: SceneTaskLike[],
  completedId: number,
  currentId?: number | null,
): number | null {
  const openTasks = orderSceneTasks(tasks).filter(
    (task) => !isTaskDone(task) && task.id !== completedId,
  )
  if (openTasks.length === 0) return null
  if (currentId == null || currentId === completedId) return openTasks[0]!.id
  const index = openTasks.findIndex((task) => task.id === currentId)
  if (index >= 0) return currentId
  // The current task was the one completed, so hand it to the next row.
  return openTasks[0]!.id
}

/** Trims a title to the strip's width without cutting a word in half. */
export function truncateTitle(title: string, max: number = SCENE_TASK_LIMITS.titleMax): string {
  const clean = title.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}
