'use client'

/**
 * Tag detail (S3-23) — /tasks/tags/[id].
 *
 * Rename + recolor (PATCH /api/tasks-tags/[id]; duplicate names 409),
 * the tag's TODAY time (S3-43 attribution), its open tasks, and delete
 * (unlinking every task — the repo owns that cascade).
 */
import React, { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useIdParam } from '@/lib/use-id-param'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { dayKeyInZone } from '@learning-hub/core/time-prefs/zone'
import { workContextTotals } from '@learning-hub/core/tasks'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge, Button, Skeleton, TextField } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { cx } from '@/ui/cx'
import { writeFailureText } from '@/lib/write-failure'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { useConfirm } from '@/components/ui/use-confirm'

interface TagResponse {
  tag: { id: number; name: string; color: string | null }
}
interface TasksResponse {
  tasks: Array<{
    id: number
    title: string
    projectId: number | null
    tagIds: number[]
    isDone: boolean
    due: string | null
    timeSpentOnDay: Record<string, number>
  }>
}

const PALETTE = ['neutral', 'indigo', 'teal', 'amber', 'rose', 'lime'] as const
type PaletteKey = (typeof PALETTE)[number]

function colorDot(color: string | null): string {
  const map: Record<string, string> = {
    neutral: 'bg-neutral-400',
    indigo: 'bg-indigo-500',
    teal: 'bg-teal-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    lime: 'bg-lime-500',
  }
  return map[color ?? 'neutral'] ?? 'bg-neutral-400'
}

export default function TagDetailPage() {
  // Static export cannot pre-render [id] segments — query params + Suspense
  // (house pattern: courses/course?id=). useSearchParams requires the boundary.
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4" aria-busy="true">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="mt-3 h-14 w-full rounded-lg" />
        </div>
      }
    >
      <TagDetailPageInner />
    </Suspense>
  )
}

function TagDetailPageInner() {
  const { t } = useAppTranslator()
  const router = useRouter()
  const qc = useQueryClient()
  const tagId = useIdParam() ?? 0
  const [today, setToday] = useState('')
  const [draft, setDraft] = useState<{ name: string; color: PaletteKey } | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  /** A name the server already holds (409) is shown on the field it belongs to, not at the foot of the page. */
  const [nameError, setNameError] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // The reader's calendar day, not the UTC date (#3143): `calendar.timezone`, else the device zone.
  const { zone } = useCalendarPrefs()
  useEffect(() => {
    setToday(dayKeyInZone(new Date(), zone))
  }, [zone])

  const tagQ = useQuery({
    queryKey: ['tasks-tags', 'one', tagId],
    queryFn: async () => {
      const { tags } = await apiGet<{ tags: TagResponse['tag'][] }>('/api/tasks-tags')
      const tag = tags.find((task) => task.id === tagId)
      if (!tag) throw new Error('Tag not found')
      return { tag }
    },
    enabled: Number.isInteger(tagId) && tagId > 0,
  })
  const tasksQ = useQuery({
    queryKey: ['tasks', 'all', 'tag-detail'],
    queryFn: () => apiGet<TasksResponse>('/api/tasks?parentId=any&includeDone=1'),
    enabled: Number.isInteger(tagId) && tagId > 0,
  })

  useEffect(() => {
    const tag = tagQ.data?.tag
    if (tag) {
      setDraft({
        name: tag.name,
        color: (PALETTE.includes(tag.color as PaletteKey) ? tag.color : 'indigo') as PaletteKey,
      })
    }
  }, [tagQ.data])

  // Save is only useful when something differs from what the server holds (2776).
  const savedTag = tagQ.data?.tag
  const savedUnchanged =
    !!savedTag &&
    !!draft &&
    draft.name.trim() === savedTag.name &&
    draft.color === (PALETTE.includes(savedTag.color as PaletteKey) ? savedTag.color : 'indigo')

  function invalidate(): void {
    void qc.invalidateQueries({ queryKey: ['tasks-tags'] })
    void qc.invalidateQueries({ queryKey: ['tasks'] })
  }

  const saveM = useMutation({
    mutationFn: () =>
      apiSend(`/api/tasks-tags/${tagId}`, 'PATCH', { name: draft?.name, color: draft?.color }),
    onMutate: () => {
      setNameError(null)
      setPageError(null)
    },
    onSuccess: () => {
      invalidate()
      setPageError(null)
      setStatusMsg(t('s4l.tasks-detail.saved'))
    },
    onError: (e) => {
      if ((e as { status?: number }).status === 409) setNameError(t('s4r.tags.nameTaken'))
      else setPageError(writeFailureText(e, 'failure.what.change'))
    },
  })

  const deleteM = useMutation({
    mutationFn: () => apiSend(`/api/tasks-tags/${tagId}`, 'DELETE'),
    onMutate: () => setPageError(null),
    onSuccess: () => {
      invalidate()
      router.push('/tasks/tags')
    },
    onError: (e) => {
      setPageError(writeFailureText(e, 'failure.what.change'))
    },
  })

  // Delete unlinks every task carrying the tag. It used to do that on the first click, with no
  // confirm and no undo; the question now comes first, the same gate the tags list uses.
  const { ask, confirmDialog } = useConfirm()

  async function confirmDelete() {
    const ok = await ask({
      title: t('s4r.tags.08', { name: draft?.name ?? '' }),
      description: tasksFailed
        ? t('s4l.tasks-detail.tagDeleteBodyNoCount')
        : t('s4l.tasks-detail.tagDeleteBody', {
            n: tasksQ.data?.tasks.filter((task) => task.tagIds.includes(tagId)).length ?? 0,
          }),
      confirmLabel: t('s4r.tags.10'),
      cancelLabel: t('s4r.tags.11'),
      destructive: true,
    })
    if (ok) deleteM.mutate()
  }

  const tasks = useMemo(
    () => (tasksQ.data?.tasks ?? []).filter((task) => task.tagIds.includes(tagId)),
    [tasksQ.data, tagId],
  )
  const totals = useMemo(
    () => workContextTotals(tasksQ.data?.tasks ?? [], today),
    [tasksQ.data, today],
  )
  // A failed tasks read is not a tag with no tasks: the count, the empty line and the number the
  // delete question quotes are all made from data that never arrived.
  const tasksFailed = tasksQ.isError
  const todayMs = totals.perTag.get(tagId) ?? 0

  const loading = tagQ.isLoading
  const failed = tagId > 0 && !tagQ.isLoading && tagQ.data === undefined && tagQ.error !== null
  const missing = tagId <= 0 || (!tagQ.isLoading && tagQ.data === undefined && tagQ.error === null)

  if (failed) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
        <LocalizedLoadFailure
          error={tagQ.error}
          what={t('s4.failure.what.tags')}
          onRetry={() => void tagQ.refetch()}
        />
      </div>
    )
  }

  if (missing) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
        <p role="alert" className="text-sm text-danger-text">
          {t('s4l.tasks-detail.tagMissing')}{' '}
          <Link href="/tasks/tags" className="underline">
            {t('s4l.tasks-detail.backTags')}
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
      {loading || draft === null ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span aria-hidden className={cx('size-3 rounded-full', colorDot(draft.color))} />
            <h1 className="min-w-0 flex-1 truncate text-2xl font-bold tracking-tight text-strong">
              {draft.name}
            </h1>
            {todayMs > 0 && (
              <Badge tone="neutral">
                {t('s4n.tasks.today', { n: Math.round(todayMs / 60_000) })}
              </Badge>
            )}
            {!tasksFailed && (
              <Badge tone="neutral">{t('s4n.tasks.count', { n: tasks.length })}</Badge>
            )}
          </div>

          <TextField
            label={t('s4r.tags.01')}
            className="mb-3"
            value={draft.name}
            error={nameError ?? undefined}
            onChange={(e) => {
              setNameError(null)
              setDraft({ ...draft, name: e.target.value })
            }}
          />
          <span className="label mb-1 block text-xs text-tertiary">{t('s4r.tags.03')}</span>
          <div className="mb-4 flex gap-1.5">
            {PALETTE.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={draft.color === key}
                aria-label={t('s4n.tasks.color', { name: t(`s4n.color.${key}`) })}
                onClick={() => setDraft({ ...draft, color: key })}
                className={cx(
                  'size-11 rounded-lg border-2 p-2.5 transition-colors',
                  draft.color === key ? 'border-(--ac-strong)' : 'border-transparent',
                )}
              >
                <span className={cx('block size-5 rounded-full', colorDot(key))} />
              </button>
            ))}
          </div>

          <div className="mb-6 flex flex-wrap gap-2">
            <Button
              className="min-h-[44px]"
              onClick={() => saveM.mutate()}
              loading={saveM.isPending}
              disabled={draft.name.trim().length === 0 || savedUnchanged}
            >
              {t('s4r.tags.04')}
            </Button>
            <Button
              variant="danger"
              disabled={deleteM.isPending}
              className="min-h-[44px]"
              onClick={() => void confirmDelete()}

              aria-label={t('s4r.tags.02')}
            >
              <Trash2 className="size-4" aria-hidden />
              {t('s4r.tags.05')}
            </Button>
          </div>

          {tasksFailed ? (
            <LocalizedLoadFailure
              error={tasksQ.error}
              what={t('failure.what.tagTasks')}
              onRetry={() => void tasksQ.refetch()}
            />
          ) : (
            <>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-tertiary">
                {t('s4n.tasks.tasksN', { n: tasks.length })}
              </h2>
              {tasks.length === 0 ? (
                <p className="text-sm text-tertiary">
                  {t('s4r.tags.06')} <code>#{draft.name}</code> {t('s4r.tags.07')}
                </p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {tasks.map((task) => (
                    <li key={task.id} className="flex items-center gap-2 text-sm">
                      <Badge tone={task.isDone ? 'success' : 'neutral'}>
                        {task.isDone ? t('s4n.tasks.done') : t('s4n.tasks.open')}
                      </Badge>
                      <span
                        className={cx(
                          'min-w-0 flex-1 truncate',
                          task.isDone ? 'text-tertiary line-through' : 'text-body',
                        )}
                      >
                        {task.title}
                      </span>
                      {task.due !== null && (
                        <span className="text-tertiary">{task.due.slice(0, 10)}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {statusMsg !== null && pageError === null && nameError === null && (
            <p dir="auto" role="status" className="mt-4 text-sm text-body">
              {statusMsg}
            </p>
          )}
          {pageError !== null && (
            <p dir="auto" role="alert" className="mt-4 text-sm text-danger-text">
              {pageError}
            </p>
          )}
        </>
      )}

      {confirmDialog}
    </div>
  )
}
