/**
 * Grouping the tasks list (S3-61), the piece the view settings were already asking for.
 *
 * `TaskViewSettings.groupBy` has offered project, tag, priority and due day since the settings
 * module landed, and the db stores `groupBy` on saved views, but the list never grouped: the setting
 * round-tripped and nothing read it. This is the read.
 *
 * The three grouping rules live in `@learning-hub/core` and are used as they are; priority has no
 * core helper, so it is grouped here with the same shape and the same policy (the empty bucket
 * last, members in the order the caller passed).
 */
import {
  groupByDueDay,
  groupByProject,
  groupByTag,
  type GroupableTask as CoreGroupableTask,
  type TaskGroup,
} from '@learning-hub/core/tasks/grouping'
import { type TaskPriority } from '@learning-hub/core/tasks/shared'
import type { TaskViewSettings } from '@/lib/task-view-settings'

export type TaskGroupKey = TaskViewSettings['groupBy']

/**
 * What a groupable list row carries: core's grouping minimum (id, project, tags, due) plus the
 * priority bucket key. The tasks page hands `TaskRowTask & { parentId }`, a structural subset of
 * the model, so the constraint is the minimum rather than `TaskItem`.
 */
export type GroupableTask = CoreGroupableTask & { priority: TaskPriority }

export interface GroupInputs<T extends GroupableTask> {
  tasks: T[]
  groupBy: TaskGroupKey
  /** Day key (`YYYY-MM-DD`) for the due-day buckets; `''` before hydration. */
  today: string
  projectName: (projectId: number) => string
  tagName: (tagId: number) => string
}

const PRIORITY_ORDER: readonly TaskPriority[] = ['high', 'medium', 'low', 'none']

/** Groups a list for display. Returns one group per key, the empty bucket last. */
export function groupTasks<T extends GroupableTask>(input: GroupInputs<T>): TaskGroup<T>[] {
  const { tasks, groupBy, today } = input
  if (tasks.length === 0) return []
  if (groupBy === 'project') return groupByProject(tasks, input.projectName)
  if (groupBy === 'tag') return groupByTag(tasks, input.tagName)
  if (groupBy === 'due') return groupByDueDay(tasks, today === '' ? '1970-01-01' : today)
  if (groupBy === 'priority') {
    const buckets = new Map<string, T[]>()
    for (const task of tasks) {
      const key = task.priority ?? 'none'
      const bucket = buckets.get(key)
      if (bucket) bucket.push(task)
      else buckets.set(key, [task])
    }
    const ordered = PRIORITY_ORDER.filter((key) => buckets.has(key)).map((key) => ({
      key,
      label: key === 'none' ? null : key[0].toUpperCase() + key.slice(1),
      members: buckets.get(key) ?? [],
    }))
    return ordered
  }
  return [{ key: 'all', label: null, members: tasks }]
}

/** The heading a group shows: its label, or the caller's word for the empty bucket. */
export function groupHeading(
  group: Pick<TaskGroup<GroupableTask>, 'label'>,
  emptyLabel: string,
): string {
  return group.label ?? emptyLabel
}

/** Total members across groups; a task with two tags appears in two groups, so this can exceed the list. */
export function groupedCount(groups: Array<Pick<TaskGroup<GroupableTask>, 'members'>>): number {
  return groups.reduce((sum, group) => sum + group.members.length, 0)
}
