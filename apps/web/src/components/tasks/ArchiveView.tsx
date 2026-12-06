'use client'

/**
 * The archive browse (S3-11). Archive worked and had nowhere to look at what it archived: a task
 * left the lists when it was done and the tier row was the only trace. This reads
 * `GET /api/tasks/archive` and puts the two tiers on screen, with Restore posting the existing
 * `POST /api/tasks/[id]/restore` so an archived task goes back to the lists it came from.
 *
 * The tiers are two sections rather than a filter: one is a shelf and the other is storage, and a
 * filter would hide half the answer to "what did I archive".
 */
import React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, RotateCcw } from 'lucide-react'
import { type ArchiveTier } from '@learning-hub/core/tasks/archive'
import { apiGet, apiSend } from '@/lib/transport'
import { loadFailureText } from '@/lib/load-failure'
import { Badge, Button, EmptyState } from '@/ui'
import { writeFailureText } from '@/lib/write-failure'
import { useTasksText } from './use-tasks-text'

/** One row of `GET /api/tasks/archive`: the task content the list needs, plus its tier. */
export interface ArchivedTaskRow {
  task: { id: number; title: string; due: string | null; projectId: number | null }
  tier: ArchiveTier
  archivedAt: string
}

interface ArchiveResponse {
  tasks: ArchivedTaskRow[]
  counts: { young: number; old: number; total: number }
}

export interface ArchiveViewProps {
  /** Called after a restore, so the page can refetch the lists the task just returned to. */
  onRestored?: (taskId: number) => void
}

const TIER_TITLE_KEYS: Record<ArchiveTier, string> = {
  young: 'taskspanels.archive-young',
  old: 'taskspanels.archive-old',
}

/** `YYYY-MM-DD` from the archive timestamp; a date is enough to find a task by. */
export function archivedDay(iso: string): string {
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(iso)
  return m ? (m[1] ?? iso) : iso
}

export function ArchiveView({ onRestored }: ArchiveViewProps) {
  const { t } = useTasksText()
  const queryClient = useQueryClient()
  const archiveQ = useQuery({
    queryKey: ['tasks-archive'],
    queryFn: () => apiGet<ArchiveResponse>('/api/tasks/archive'),
  })

  const restore = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks/${id}/restore`, 'POST'),
    onSuccess: (_res, id) => {
      void queryClient.invalidateQueries({ queryKey: ['tasks-archive'] })
      onRestored?.(id)
    },
    // A row that is no longer archived (restored elsewhere) is stale, not broken: refetch so the
    // screen stops offering a restore that cannot happen.
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks-archive'] })
    },
  })

  if (archiveQ.isLoading)
    return <p className="text-xs text-tertiary">{t('taskspanels.archive-loading')}</p>
  if (archiveQ.isError) {
    return (
      <p className="text-xs text-danger-text" role="alert">
        {t('taskspanels.archive-error')}{' '}
        {loadFailureText(archiveQ.error, 'failure.what.archive')}{' '}
      </p>
    )
  }

  const rows = archiveQ.data?.tasks ?? []
  const counts = archiveQ.data?.counts ?? { young: 0, old: 0, total: 0 }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<Archive className="h-6 w-6" aria-hidden />}
        title={t('taskspanels.archive-empty-title')}
      >
        {t('taskspanels.archive-empty-body')}
      </EmptyState>
    )
  }

  return (
    <div className="space-y-4">
      {restore.isError && (
        <p className="text-xs text-danger-text" role="alert">
          {writeFailureText(restore.error, 'failure.what.change')}
        </p>
      )}
      {(['young', 'old'] as const).map((tier) => {
        const members = rows.filter((row) => row.tier === tier)
        if (members.length === 0) return null
        return (
          <section key={tier} className="space-y-2" aria-label={t(TIER_TITLE_KEYS[tier])}>
            <div className="flex items-center justify-between">
              <p className="label">{t(TIER_TITLE_KEYS[tier])}</p>
              <Badge tone="neutral">{counts[tier]}</Badge>
            </div>
            <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
              {members.map((row) => (
                <li key={row.task.id} className="flex items-center justify-between gap-2 py-1.5">
                  <span className="min-w-0 flex-1">
                    <span dir="auto" className="block truncate">
                      {row.task.title}
                    </span>
                    <span className="block text-xs text-tertiary">
                      {t('taskspanels.archive-archived', { day: archivedDay(row.archivedAt) })}
                    </span>
                  </span>
                  <Button
                    variant="ghost"
                    className="px-2 py-1 text-xs"
                    disabled={restore.isPending}
                    onClick={() => restore.mutate(row.task.id)}
                  >
                    <RotateCcw className="size-3.5" aria-hidden />{' '}
                    {t('taskspanels.archive-restore')}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {restore.isPending && (
        <p className="text-xs text-tertiary">{t('taskspanels.archive-restoring')}</p>
      )}
    </div>
  )
}
