/**
 * Helpers shared by the task-import handlers (19.08) — not a route.
 */
import { type TaskItem } from '@learning-hub/core/tasks/shared'
import type { ExistingTask } from '@learning-hub/core/import/tasks'

/** Milliseconds per minute, for the one conversion between `task_items.estimate_ms` and a CSV's minutes. */
const MS_PER_MINUTE = 60_000

/** A stored task as the core's import rules see it: ids are strings there, days are `YYYY-MM-DD`. */
export function existingFromTasks(tasks: readonly TaskItem[]): ExistingTask[] {
  return tasks.map((t) => ({
    id: String(t.id),
    title: t.title,
    // A task with no due day never merges: the preview matches on title and day together.
    dueDate: (t.due ?? '').slice(0, 10),
    minutes: t.estimateMs === null ? null : Math.round(t.estimateMs / MS_PER_MINUTE),
    course: null,
    importBatchId: t.importBatchId ?? null,
  }))
}

/** A CSV minutes cell as the milliseconds the task store holds. */
export function minutesToMs(minutes: number): number {
  return minutes * MS_PER_MINUTE
}
