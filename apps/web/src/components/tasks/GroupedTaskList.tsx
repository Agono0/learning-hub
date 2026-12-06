'use client'

/**
 * The tasks list when a grouping is chosen (S3-61).
 *
 * Sections are the list's own dividers and grouping is a view on top of the same rows, so a grouped
 * list does not show sections: the two would fight for the same heading line. Drag-reorder is off
 * here for the same reason it is off across sections — the ordinal is per list, and the order inside
 * a group is not the stored order.
 */
import React from 'react'
import { type TaskGroup } from '@learning-hub/core/tasks/grouping'
import { TaskRow, type TaskRowTask } from './TaskRow'

export interface GroupedTaskListProps<T extends TaskRowTask> {
  groups: TaskGroup<T>[]
  /** Word for the empty bucket (unassigned project, untagged, undated, no priority). */
  emptyLabel: string
  tagNames: Map<number, string>
  today: string
  /** The reader's language, for the due and deadline days (audit #3198). */
  locale: string
  /** The reader's numeral preference, or null when unset. */
  numerals: string | null
  selected: Set<number>
  onToggleSelect: (id: number) => void
  onComplete: (id: number) => void
  onOpen: (id: number) => void
  onDuplicate: (id: number) => void
  onDelete: (id: number) => void
  onMove: (id: number, direction: -1 | 1) => void
  onArchive?: (id: number) => void
  subtaskProgress: (id: number) => { done: number; total: number } | undefined
}

export function GroupedTaskList<T extends TaskRowTask>({
  groups,
  emptyLabel,
  tagNames,
  today,
  locale,
  numerals,
  selected,
  onToggleSelect,
  onComplete,
  onOpen,
  onDuplicate,
  onDelete,
  onMove,
  onArchive,
  subtaskProgress,
}: GroupedTaskListProps<T>) {
  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <section
          key={group.key}
          className="flex flex-col gap-2"
          aria-label={group.label ?? emptyLabel}
        >
          <h2 className="flex items-center gap-2 text-sm font-semibold text-body">
            <span className="truncate">{group.label ?? emptyLabel}</span>
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-tertiary dark:bg-(--hub-panel-2)">
              {group.members.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-2">
            {group.members.map((task) => (
              <TaskRow
                key={`${group.key}:${task.id}`}
                task={task}
                tagNames={tagNames}
                today={today}
                locale={locale}
                numerals={numerals}
                selected={selected.has(task.id)}
                onToggleSelect={onToggleSelect}
                onComplete={onComplete}
                onOpen={onOpen}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
                onMove={onMove}
                onArchive={onArchive}
                subtaskProgress={subtaskProgress(task.id)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
