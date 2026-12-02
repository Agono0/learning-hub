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
  type TaskGroup,
  type TaskItem,
} from '@learning-hub/core'
import type { TaskViewSettings } from '@/lib/task-view-settings'

export type TaskGroupKey = TaskViewSettings['groupBy']

export interface GroupInputs<T extends TaskItem> {
  tasks: T[]
  groupBy: TaskGroupKey
  /** Day key (`YYYY-MM-DD`) for the due-day buckets; `''` before hydration. */
  today: string
  projectName: (projectId: number) => string
  tagName: (tagId: number) => string
}

const PRIORITY_ORDER = ['high', 'medium', 'low', 'none'] as const

/** Groups a list for display. Returns one group per key, the empty bucket last. */
export function groupTasks<T extends TaskItem>(input: GroupInputs<T>): TaskGroup<T>[] {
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
export function groupHeading(group: TaskGroup, emptyLabel: string): string {
  return group.label ?? emptyLabel
}

/** Total members across groups; a task with two tags appears in two groups, so this can exceed the list. */
export function groupedCount(groups: TaskGroup[]): number {
  return groups.reduce((sum, group) => sum + group.members.length, 0)
}
