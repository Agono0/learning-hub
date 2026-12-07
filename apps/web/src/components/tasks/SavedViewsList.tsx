'use client'

/**
 * Saved views list (S3-17) — the named views a person saved, listed so they can
 * be applied or deleted. Rows come from `GET /api/tasks-views` (the same
 * `task_views` table `SaveViewBar` writes through `POST`), and delete is
 * `DELETE /api/tasks-views/:id`. Before this the sheet could only add: a saved
 * view was invisible and unremovable once the receipt cleared (S3-17).
 *
 * Applying hands the row back to the parent, which owns the list's settings;
 * this component never writes settings itself.
 */
import React from 'react'
import { Bookmark, Trash2 } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiSend } from '@/lib/transport'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useTasksText } from './use-tasks-text'

/** One persisted view as the API returns it (subset of `TaskViewRow`). */
export interface SavedTaskView {
  id: number
  name: string
  kind: string
  filter: Record<string, unknown>
  sortBy: string | null
  groupBy: string | null
}

/** Query key the save bar and this list share, so a new row shows up here. */
export const TASK_VIEWS_KEY = ['tasks-views'] as const

export interface SavedViewsListProps {
  /** The view currently applied to the list, if any. */
  activeId: number | null
  /** Apply this view to the list (the parent owns the settings). */
  onApply: (view: SavedTaskView) => void
}

export function SavedViewsList({ activeId, onApply }: SavedViewsListProps) {
  const { t } = useTasksText()
  const qc = useQueryClient()

  const views = useQuery({
    queryKey: TASK_VIEWS_KEY,
    queryFn: () => apiGet<{ views: SavedTaskView[] }>('/api/tasks-views'),
  })

  const remove = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks-views/${id}`, 'DELETE'),
    onError: (err) => reportWriteFailure(err, 'failure.what.savedView'),
    onSuccess: () => void qc.invalidateQueries({ queryKey: TASK_VIEWS_KEY }),
  })

  const rows = views.data?.views ?? []
  // A failed read is not "no saved views": say so rather than hiding the list.
  if (views.isError) {
    return (
      <p className="text-xs text-danger-text" role="alert">
        {writeFailureText(views.error, 'failure.what.savedView')}
      </p>
    )
  }
  if (rows.length === 0) return null

  return (
    <section className="space-y-2" aria-label={t('taskspanels.sv-list-title')}>
      <p className="label">{t('taskspanels.sv-list-title')}</p>
      <ul className="flex flex-wrap gap-2">
        {rows.map((view) => {
          const active = view.id === activeId
          return (
            <li
              key={view.id}
              className={`flex items-center gap-1 rounded-xl border px-2 py-1 text-xs ${
                active
                  ? 'border-indigo-400 bg-indigo-500/10 text-primary'
                  : 'border-subtle text-secondary'
              }`}
            >
              <button
                type="button"
                aria-pressed={active}
                className="flex items-center gap-1.5 rounded-lg px-1 py-0.5 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                onClick={() => onApply(view)}
              >
                <Bookmark className="size-3" aria-hidden />
                <span className="max-w-[14rem] truncate">{view.name}</span>
              </button>
              {/* Icon-only, so the coarse-pointer floor is set on both axes: the visible box stays
                  small for a pointer, and a thumb gets the 44px minimum. */}
              <button
                type="button"
                aria-label={t('taskspanels.sv-delete', { name: view.name })}
                className="inline-flex items-center justify-center rounded-lg p-0.5 min-h-6 min-w-6 text-tertiary hover:text-danger-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                disabled={remove.isPending && remove.variables === view.id}
                onClick={() => remove.mutate(view.id)}
              >
                <Trash2 className="size-3" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
      {remove.isError && (
        <p className="text-xs text-danger-text" role="alert">
          {writeFailureText(remove.error, 'failure.what.savedView')}
        </p>
      )}
    </section>
  )
}
