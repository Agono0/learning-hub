'use client'

/**
 * TaskRow (S3-20) — one open task in the Today/Inbox list.
 *
 * Row anatomy: select checkbox (multi-select), complete button, title
 * (opens the detail panel), tag chips, due/deadline badges (overdue and
 * past-deadline in the danger hue, S3-63), subtask checklist progress
 * (`3/5`, S3-69), estimate-vs-tracked + priority indicators (S3-45),
 * reorder controls (touch-visible; HTML5 drag on fine pointers), and the
 * kebab CONTEXT MENU (S3-71): open details, duplicate, schedule to today,
 * archive, delete.
 */
import React from 'react'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  ListChecks,
  ListMinus,
  MoreVertical,
  Play,
  Square,
  Trash2,
} from 'lucide-react'
import { Badge, IconButton, Menu } from '@/ui'
import { useQueryClient } from '@tanstack/react-query'
import { formatAppMinutes } from '@/lib/format'
import {
  startTrackedTask,
  stopTrackedTask,
  trackedElapsedMs,
  useTrackedTask,
} from '@/lib/tracked-task'
import { TrackedTaskIndicator, spentTodayMs, wholeMinutes } from './TrackedTaskIndicator'
import { cx } from '@/ui/cx'
import { formatCalendarDay } from '@/lib/app-locale'
import { DeadlineBadge, EstimateSpentBadge, PriorityBadge } from './TaskIndicators'
import { useTasksText } from './use-tasks-text'

/** The task shape the S3-16 handler returns (core TaskItem over JSON). */
export type TaskRowTask = {
  id: number
  title: string
  priority: 'none' | 'low' | 'medium' | 'high'
  estimateMs: number | null
  timeSpentOnDay: Record<string, number>
  due: string | null
  deadline: string | null
  tagIds: number[]
  projectId: number | null
}

/** Checklist progress of this task's subtasks (S3-69; page-computed). */
export interface SubtaskProgress {
  done: number
  total: number
}

export interface TaskRowProps {
  task: TaskRowTask
  /** Tag id → display name (page-resolved from /api/tasks-tags). */
  tagNames: Map<number, string>
  selected: boolean
  /** Today's `YYYY-MM-DD` for tracked/overdue math (client clock). */
  today: string
  /** The reader's language, for the due and deadline days (audit #3198). */
  locale: string
  /** The reader's numeral preference, or null when unset. */
  numerals: string | null
  onToggleSelect: (id: number) => void
  onComplete: (id: number) => void
  onOpen: (id: number) => void
  onDuplicate: (id: number) => void
  onDelete: (id: number) => void
  onMove: (id: number, direction: -1 | 1) => void
  /** Drag-reorder handlers; absent in views where the shown order is not the stored order. */
  onDragStart?: (id: number) => void
  onDropOnto?: (targetId: number) => void
  dragging?: boolean
  /** Present only for sectioned tasks — removes the section assignment. */
  onUnsection?: (id: number) => void
  /** S3-73: the keyboard cursor rests on this row (calm background tint). */
  cursor?: boolean
  /** S3-69: this task's subtask checklist progress (absent = no subtasks). */
  subtaskProgress?: SubtaskProgress
  /** S3-71 context-menu action: archive the task (young tier). */
  onArchive?: (id: number) => void
  /** S3-71 context-menu action: move the due date to today. */
  onScheduleToday?: (id: number) => void
}

/** Total tracked ms across days. */
function trackedTotal(task: TaskRowTask): number {
  return Object.values(task.timeSpentOnDay).reduce((a, b) => a + b, 0)
}

export function TaskRow({
  task,
  tagNames,
  selected,
  today,
  locale,
  numerals,
  onToggleSelect,
  onComplete,
  onOpen,
  onDuplicate,
  onDelete,
  onMove,
  onDragStart,
  onDropOnto,
  dragging,
  onUnsection,
  subtaskProgress,
  onArchive,
  onScheduleToday,
  cursor,
}: TaskRowProps) {
  const { t } = useTasksText()
  const trackedState = useTrackedTask()
  const queryClient = useQueryClient()
  const tracking = trackedState.taskId === task.id
  // The chip counts the session that is running right now, not just what the server has already
  // logged: a task tracked for ten minutes reads ten minutes before the stop flushes it.
  const liveMs =
    spentTodayMs(task.timeSpentOnDay, today) + (tracking ? trackedElapsedMs(trackedState) : 0)
  const overdue = task.due !== null && task.due.slice(0, 10) < today
  const tracked = trackedTotal(task)
  const hasTime = task.estimateMs !== null || tracked > 0

  const menuItems = [
    {
      label: t('taskspanels.row-open'),
      icon: <ExternalLink className="size-3.5" aria-hidden />,
      onSelect: () => onOpen(task.id),
    },
    {
      label: t('taskspanels.row-duplicate'),
      icon: <Copy className="size-3.5" aria-hidden />,
      onSelect: () => onDuplicate(task.id),
    },
    ...(onScheduleToday !== undefined
      ? [
          {
            label: t('taskspanels.row-today'),
            icon: <CalendarClock className="size-3.5" aria-hidden />,
            onSelect: () => onScheduleToday(task.id),
          },
        ]
      : []),
    ...(onArchive !== undefined
      ? [
          {
            label: t('taskspanels.row-archive'),
            icon: <Archive className="size-3.5" aria-hidden />,
            onSelect: () => onArchive(task.id),
          },
        ]
      : []),
    {
      label: t('taskspanels.row-delete'),
      icon: <Trash2 className="size-3.5" aria-hidden />,
      onSelect: () => onDelete(task.id),
      danger: true,
    },
  ]

  return (
    <li
      draggable={onDragStart !== undefined}
      onDragStart={onDragStart ? () => onDragStart(task.id) : undefined}
      onDragOver={onDragStart ? (e) => e.preventDefault() : undefined}
      onDrop={onDropOnto ? () => onDropOnto(task.id) : undefined}
      className={cx(
        'panel rounded-xl px-2 py-1.5',
        dragging && 'opacity-50',
        selected && 'ring-2 ring-(--ac-strong)',
        cursor && !selected && 'bg-neutral-100/70 dark:bg-(--hub-panel-2)',
      )}
    >
      {/*
        Three lines at phone width (#3198). On one line the title shared 328px with four 44px
        controls and measured 102px - twelve characters. A two-line version that kept the controls
        beside the title only reached 138px, because the controls and their gaps are most of the
        row. So the controls take the first line, the title gets a full-width line of its own, and
        the metadata sits under it. The title wraps to two lines and clamps there: at 286px a line
        carries about 24 characters, so one line still clipped an ordinary long title, and no line
        width can carry a pathological one. The whole title is one press away in the detail sheet.
        Measured widths are in the PR body.
      */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onToggleSelect(task.id)}
          aria-pressed={selected}
          aria-label={
            selected
              ? t('taskspanels.row-deselect', { title: task.title })
              : t('taskspanels.row-select', { title: task.title })
          }
          className={cx(
            'flex size-11 shrink-0 items-center justify-center rounded-lg border transition-colors',
            selected
              ? 'border-(--ac-strong) bg-(--ac-strong) text-white'
              : 'border-neutral-300 dark:border-(--hub-border)',
          )}
        >
          {selected && <Check className="size-4" aria-hidden />}
        </button>

        <IconButton
          label={t('taskspanels.row-done', { title: task.title })}
          size="sm"
          onClick={() => onComplete(task.id)}
          className="shrink-0 text-status-success-text"
        >
          <Check className="size-4" aria-hidden />
        </IconButton>

        {/* The task's own clock (#7698): the only control on the web that starts and stops it. */}
        <IconButton
          label={
            tracking
              ? t('taskspanels.row-untrack', { title: task.title })
              : t('taskspanels.row-track', { title: task.title })
          }
          size="sm"
          aria-pressed={tracking}
          onClick={() => {
            if (tracking) {
              void stopTrackedTask().then((result) => {
                // The row's spent minutes come from the server map, so a landed stop refetches it.
                if (result.ok) void queryClient.invalidateQueries({ queryKey: ['tasks'] })
              })
              return
            }
            startTrackedTask({ id: task.id, title: task.title, timeSpentOnDay: task.timeSpentOnDay })
          }}
          className={cx('shrink-0', tracking ? 'text-(--ac-strong)' : 'text-tertiary')}
        >
          {tracking ? (
            <Square className="size-3.5 fill-current" aria-hidden />
          ) : (
            <Play className="size-3.5" aria-hidden />
          )}
        </IconButton>

        <span className="ms-auto flex shrink-0 items-center gap-1">
          {onUnsection !== undefined && (
            <IconButton
              label={t('taskspanels.row-unsection', { title: task.title })}
              size="sm"
              onClick={() => onUnsection(task.id)}
              className="text-tertiary"
            >
              <ListMinus className="size-3.5" aria-hidden />
            </IconButton>
          )}
          <IconButton
            label={t('taskspanels.row-up', { title: task.title })}
            size="sm"
            onClick={() => onMove(task.id, -1)}
          >
            <ArrowUp className="size-3.5" aria-hidden />
          </IconButton>
          <IconButton
            label={t('taskspanels.row-down', { title: task.title })}
            size="sm"
            onClick={() => onMove(task.id, 1)}
          >
            <ArrowDown className="size-3.5" aria-hidden />
          </IconButton>
          <Menu
            label={t('taskspanels.row-actions', { title: task.title })}
            items={menuItems}
            className="shrink-0"
          >
            <MoreVertical className="size-3.5" aria-hidden />
          </Menu>
        </span>
      </div>

      <button
        type="button"
        onClick={() => onOpen(task.id)}
        className="mt-0.5 block w-full rounded-lg px-1 py-1 text-start"
      >
        <span dir="auto" className="line-clamp-2 text-sm font-medium text-strong">
          {task.title}
        </span>
      </button>

      <div className="mt-0.5 flex flex-wrap items-center gap-1 px-1">
        <TrackedTaskIndicator
          tracking={tracking}
          timeSpentOnDay={task.timeSpentOnDay}
          today={today}
          label={t('taskspanels.row-tracking', {
            minutes: formatAppMinutes(wholeMinutes(liveMs)),
          })}
        />
        <span className="flex flex-wrap items-center gap-1">
          {task.tagIds.map((id) => (
            <Badge key={id} tone="neutral">
              {tagNames.get(id) ?? `#${id}`}
            </Badge>
          ))}
          {subtaskProgress !== undefined && subtaskProgress.total > 0 && (
            <Badge tone={subtaskProgress.done === subtaskProgress.total ? 'success' : 'neutral'}>
              <ListChecks className="size-3" aria-hidden />
              <bdi dir="ltr">
                {subtaskProgress.done}/{subtaskProgress.total}
              </bdi>
            </Badge>
          )}
          {task.due !== null && (
            <Badge tone={overdue ? 'danger' : 'neutral'}>
              <CalendarClock className="size-3" aria-hidden />
              {overdue
                ? t('taskspanels.row-overdue', {
                    date: formatCalendarDay(task.due, locale, numerals),
                  })
                : formatCalendarDay(task.due, locale, numerals)}
            </Badge>
          )}
          {task.deadline !== null && (
            <DeadlineBadge
              deadline={task.deadline}
              today={today}
              locale={locale}
              numerals={numerals}
            />
          )}
          <PriorityBadge priority={task.priority} />
          {hasTime && <EstimateSpentBadge estimateMs={task.estimateMs} spentMs={tracked} />}
        </span>
      </div>
    </li>
  )
}
