'use client'

/**
 * Task summary table (S3-46) — per-task tracked totals plus the per-project
 * rollup, fed by the S3-88 core math (`rollupByTask` keeps SP's leaf-only
 * rule so parent rows are never double counted). Presentation only: the
 * caller supplies the window's logs and the id→name maps.
 */
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatDurationMs } from '@/lib/interval-label'
import './tasks-lane-catalogs'
import React from 'react'
import {
  rollupByTask,
  totalTracked,
  type WorklogLogRow,
  type WorklogTaskTotal,
} from '@learning-hub/core/tasks/worklog'

/** Minimal task shape the table needs (id → title / project mapping). */
export interface SummaryTask {
  id: number
  title: string
  projectId: number | null
  /** Parent id for the leaf-only rollup (null = leaf itself). */
  parentId: number | null
}

/** Per-project rollup: sum the per-task totals by `projectId` (null bucket). */
export function sumByProject(
  taskTotals: WorklogTaskTotal[],
  tasks: Pick<SummaryTask, 'id' | 'projectId'>[],
): Array<{ projectId: number | null; totalMs: number; tasks: number }> {
  const projectOf = new Map(tasks.map((t) => [t.id, t.projectId]))
  const byProject = new Map<
    number | null,
    { projectId: number | null; totalMs: number; tasks: number }
  >()
  for (const total of taskTotals) {
    const projectId = projectOf.get(total.taskId) ?? null
    const bucket = byProject.get(projectId) ?? { projectId, totalMs: 0, tasks: 0 }
    bucket.totalMs += total.totalMs
    bucket.tasks += 1
    byProject.set(projectId, bucket)
  }
  return [...byProject.values()].sort((a, b) => b.totalMs - a.totalMs)
}

/** Parent ids that HAVE children (the leaf-only rollup input). */
export function parentIdsOf(tasks: Pick<SummaryTask, 'id' | 'parentId'>[]): Set<number> {
  return new Set(tasks.filter((t) => t.parentId !== null).map((t) => t.parentId as number))
}

export interface TaskSummaryTableProps {
  tasks: SummaryTask[]
  /** The window's session rows; a rollup reads task, day and length only. */
  logs: readonly WorklogLogRow[]
  /** Project id → display name (page-resolved; null bucket labeled). */
  projectNames: Map<number, string>
}

/**
 * Two stacked tables: per-task totals (leaf-only, largest first, with each
 * row's share of the window total) and the per-project rollup over them.
 * Honest empty state when the window has no tracked sessions.
 */
export function TaskSummaryTable({ tasks, logs, projectNames }: TaskSummaryTableProps) {
  const { t } = useAppTranslator()
  const parentIds = parentIdsOf(tasks)
  const taskTotals = rollupByTask(logs, parentIds)
  const projectTotals = sumByProject(taskTotals, tasks)
  const windowTotal = totalTracked(logs)

  return (
    <div className="space-y-4">
      <div className="scroll-x">
        <table className="w-full min-w-[320px] text-sm">
          <caption className="sr-only">{t('taskspanels.summary.tasksCaption')}</caption>
          <thead>
            <tr className="text-start text-xs text-tertiary">
              <th scope="col" className="pb-1 pe-3 font-medium">
                {t('taskspanels.summary.task')}
              </th>
              <th scope="col" className="pb-1 pe-3 font-medium">
                {t('taskspanels.summary.sessions')}
              </th>
              <th scope="col" className="pb-1 pe-3 font-medium">
                {t('taskspanels.summary.tracked')}
              </th>
              <th scope="col" className="pb-1 font-medium">
                {t('taskspanels.summary.share')}
              </th>
            </tr>
          </thead>
          <tbody>
            {taskTotals.map((row) => {
              const task = tasks.find((x) => x.id === row.taskId)
              const share = windowTotal > 0 ? Math.round((row.totalMs / windowTotal) * 100) : 0
              return (
                <tr
                  key={row.taskId}
                  className="border-t border-neutral-200 dark:border-(--hub-border)"
                >
                  <td className="py-1.5 pe-3 text-neutral-700 dark:text-neutral-200">
                    {task?.title ?? t('taskspanels.summary.taskFallback', { id: row.taskId })}
                  </td>
                  <td className="py-1.5 pe-3 text-tertiary">{row.sessions}</td>
                  <td className="py-1.5 pe-3 tabular-nums">{formatDurationMs(row.totalMs, t)}</td>
                  <td className="py-1.5 tabular-nums text-tertiary">{share}%</td>
                </tr>
              )
            })}
            {taskTotals.length === 0 && (
              <tr>
                <td colSpan={4} className="py-2 text-xs text-tertiary">
                  {t('taskspanels.summary.empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="scroll-x">
        <table className="w-full min-w-[280px] text-sm">
          <caption className="sr-only">{t('taskspanels.summary.projectsCaption')}</caption>
          <thead>
            <tr className="text-start text-xs text-tertiary">
              <th scope="col" className="pb-1 pe-3 font-medium">
                {t('taskspanels.summary.project')}
              </th>
              <th scope="col" className="pb-1 pe-3 font-medium">
                {t('taskspanels.summary.taskCount')}
              </th>
              <th scope="col" className="pb-1 font-medium">
                {t('taskspanels.summary.tracked')}
              </th>
            </tr>
          </thead>
          <tbody>
            {projectTotals.map((p) => (
              <tr
                key={String(p.projectId)}
                className="border-t border-neutral-200 dark:border-(--hub-border)"
              >
                <td className="py-1.5 pe-3 text-neutral-700 dark:text-neutral-200">
                  {p.projectId !== null
                    ? (projectNames.get(p.projectId) ??
                        t('taskspanels.summary.projectFallback', { id: p.projectId }))
                    : t('taskspanels.summary.noProject')}
                </td>
                <td className="py-1.5 pe-3 text-tertiary">{p.tasks}</td>
                <td className="py-1.5 tabular-nums">{formatDurationMs(p.totalMs, t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default TaskSummaryTable
