'use client'

/**
 * Project detail (S3-22) — /tasks/projects/[id].
 *
 * Editable fields (title, notes with a live sanitized-Markdown preview via
 * the kit `Markdown` — rule 11, no raw HTML), backlog flag, palette color,
 * and the project's task list with per-project TODAY time (S3-43 math).
 * Destructive actions (duplicate / archive / restore / delete) sit in the
 * footer row; delete moves the tasks to the inbox (SP semantics).
 */
import React, { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useIdParam } from '@/lib/use-id-param'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, ArchiveRestore, Copy, Trash2 } from 'lucide-react'
import { dayKeyInZone } from '@learning-hub/core/time-prefs/zone'
import { workContextTotals } from '@learning-hub/core/tasks'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge, Button, IconButton, SelectField, Skeleton, TextArea, TextField } from '@/ui'
import { useConfirm } from '@/components/ui/use-confirm'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { Markdown } from '@/ui/Markdown'
import { cx } from '@/ui/cx'
import {
  addBookmark,
  bookmarkHref,
  loadBookmarks,
  NOT_A_WEB_LINK_TEXT,
  removeBookmark,
  type ProjectBookmark,
} from '@/lib/project-bookmarks'
import { writeFailureText } from '@/lib/write-failure'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'

interface ProjectRow {
  id: number
  title: string
  notes: string | null
  backlogFlag: boolean
  color: string | null
  archivedAt: string | null
}
interface ProjectResponse {
  project: ProjectRow
}
interface TasksResponse {
  tasks: Array<{
    id: number
    title: string
    projectId: number | null
    tagIds: number[]
    isDone: boolean
    wonthado: boolean
    due: string | null
    timeSpentOnDay: Record<string, number>
  }>
}

const PALETTE = ['neutral', 'indigo', 'teal', 'amber', 'rose', 'lime'] as const
type PaletteKey = (typeof PALETTE)[number]

const BOOKMARK_TYPE_KEY = {
  url: 's4r.projects.13',
  file: 's4r.projects.14',
  command: 's4r.projects.15',
} as const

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

export default function ProjectDetailPage() {
  // Static export cannot pre-render [id] segments — query params + Suspense
  // (house pattern: courses/course?id=). useSearchParams requires the boundary.
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4" aria-busy="true">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="mt-3 h-32 w-full rounded-lg" />
        </div>
      }
    >
      <ProjectDetailPageInner />
    </Suspense>
  )
}

function ProjectDetailPageInner() {
  const { t } = useAppTranslator()
  const router = useRouter()
  const qc = useQueryClient()
  const { ask, confirmDialog } = useConfirm()
  const projectId = useIdParam() ?? 0
  const [today, setToday] = useState('')
  const [draft, setDraft] = useState<{
    title: string
    notes: string | null
    backlogFlag: boolean
    color: PaletteKey
  } | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // The reader's calendar day, not the UTC date (#3143): `calendar.timezone`, else the device zone.
  const { zone } = useCalendarPrefs()
  useEffect(() => {
    setToday(dayKeyInZone(new Date(), zone))
  }, [zone])

  // S3-74: bookmarks are device-local (no project-attachment table yet).
  const [bookmarks, setBookmarks] = useState<ProjectBookmark[]>([])
  const [bookmarkType, setBookmarkType] = useState<'file' | 'url' | 'command'>('url')
  const [bookmarkValue, setBookmarkValue] = useState('')
  useEffect(() => {
    if (Number.isInteger(projectId) && projectId > 0) {
      setBookmarks(loadBookmarks(projectId))
    }
  }, [projectId])

  const projectQ = useQuery({
    queryKey: ['tasks-projects', projectId],
    queryFn: () => apiGet<ProjectResponse>(`/api/tasks-projects/${projectId}`),
    enabled: Number.isInteger(projectId) && projectId > 0,
  })
  const tasksQ = useQuery({
    queryKey: ['tasks', 'project', projectId],
    queryFn: () =>
      apiGet<TasksResponse>(`/api/tasks?projectId=${projectId}&parentId=any&includeDone=1`),
    enabled: Number.isInteger(projectId) && projectId > 0,
  })

  useEffect(() => {
    const p = projectQ.data?.project
    if (p) {
      setDraft({
        title: p.title,
        notes: p.notes,
        backlogFlag: p.backlogFlag,
        color: (PALETTE.includes(p.color as PaletteKey) ? p.color : 'indigo') as PaletteKey,
      })
    }
  }, [projectQ.data])

  function invalidate(): void {
    void qc.invalidateQueries({ queryKey: ['tasks-projects'] })
    void qc.invalidateQueries({ queryKey: ['tasks'] })
  }

  const saveM = useMutation({
    onMutate: () => setPageError(null),
    mutationFn: (body: Record<string, unknown>) =>
      apiSend(`/api/tasks-projects/${projectId}`, 'PATCH', body),
    onSuccess: () => {
      invalidate()
      setPageError(null)
      setStatusMsg(t('s4l.tasks-detail.saved'))
    },
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const duplicateM = useMutation({
    onMutate: () => setPageError(null),
    mutationFn: () => apiSend(`/api/tasks-projects/${projectId}/duplicate`, 'POST'),
    onSuccess: () => {
      invalidate()
      setPageError(null)
      setStatusMsg(t('s4l.tasks-detail.duplicated'))
    },
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const archiveM = useMutation({
    onMutate: () => setPageError(null),
    mutationFn: () => apiSend(`/api/tasks-projects/${projectId}/archive`, 'POST'),
    onSuccess: () => {
      invalidate()
      setPageError(null)
      setStatusMsg(t('s4l.tasks-detail.archived'))
    },
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const restoreM = useMutation({
    onMutate: () => setPageError(null),
    mutationFn: () => apiSend(`/api/tasks-projects/${projectId}/restore`, 'POST'),
    onSuccess: () => {
      invalidate()
      setPageError(null)
      setStatusMsg(t('s4l.tasks-detail.restored'))
    },
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const deleteM = useMutation({
    onMutate: () => setPageError(null),
    mutationFn: () => apiSend(`/api/tasks-projects/${projectId}`, 'DELETE'),
    onSuccess: () => {
      invalidate()
      router.push('/tasks/projects')
    },
    onError: (e) => {
      setPageError(writeFailureText(e, 'failure.what.change'))
    },
  })

  const tasks = tasksQ.data?.tasks ?? []
  const totals = useMemo(() => workContextTotals(tasks, today), [tasks, today])
  const todayMs = totals.perProject.get(projectId) ?? 0
  const openCount = tasks.filter((task) => !task.isDone && !task.wonthado).length
  // A failed tasks read is not a project with no tasks. The count in the header, the empty state
  // and the number the delete question quotes are all made from data that never arrived.
  const tasksFailed = tasksQ.isError

  const loading = projectQ.isLoading
  const failed =
    projectId > 0 && !projectQ.isLoading && projectQ.data === undefined && projectQ.error !== null
  const missing =
    projectId <= 0 ||
    (!projectQ.isLoading && projectQ.data === undefined && projectQ.error === null)

  if (failed) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
        <LocalizedLoadFailure
          error={projectQ.error}
          what={t('s4.failure.what.projects')}
          onRetry={() => void projectQ.refetch()}
        />
      </div>
    )
  }

  if (missing) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
        <p role="alert" className="text-sm text-danger-text">
          {t('s4l.tasks-detail.projectMissing')}{' '}
          <Link href="/tasks/projects" className="underline">
            {t('s4l.tasks-detail.backProjects')}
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
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span aria-hidden className={cx('size-3 rounded-full', colorDot(draft.color))} />
            <h1 className="min-w-0 flex-1 truncate text-2xl font-bold tracking-tight text-strong">
              {draft.title}
            </h1>
            {draft.backlogFlag && <Badge tone="warning">{t('s4r.projects.09')}</Badge>}
            {projectQ.data?.project.archivedAt != null && (
              <Badge tone="neutral">{t('s4r.projects.10')}</Badge>
            )}
            {todayMs > 0 && (
              <Badge tone="neutral">
                {t('s4n.tasks.today', { n: Math.round(todayMs / 60_000) })}
              </Badge>
            )}
            {!tasksFailed && <Badge tone="neutral">{t('s4n.tasks.openN', { n: openCount })}</Badge>}
          </div>

          <TextField
            label={t('s4r.projects.01')}
            className="mb-3"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <TextArea
            label={t('s4r.projects.02')}
            className="mb-2"
            value={draft.notes ?? ''}
            onChange={(e) =>
              setDraft({ ...draft, notes: e.target.value === '' ? null : e.target.value })
            }
            placeholder={t('s4r.projects.03')}
          />
          {draft.notes !== null && draft.notes.trim() !== '' && (
            <div className="panel mb-3 rounded-xl px-3 py-2">
              {/* Sanitized kit Markdown — untrusted notes never render raw HTML. */}
              <Markdown>{draft.notes}</Markdown>
            </div>
          )}

          {/* S3-74: project bookmarks — links, files and commands (device-local). */}
          <div className="panel mb-4 rounded-xl px-3 py-2.5">
            <span className="label mb-1.5 block text-xs font-semibold text-tertiary">
              {t('s4r.projects.11')}
            </span>
            <ul className="mb-2 flex flex-col gap-1">
              {bookmarks.map((b) => {
                // Only a web link becomes an href: a stored `javascript:` or `data:` value is text.
                const href = bookmarkHref(b)
                const label = b.title ?? b.value
                return (
                  <li key={b.id} className="flex items-center gap-2 text-sm">
                    <Badge tone="neutral">{t(BOOKMARK_TYPE_KEY[b.type])}</Badge>
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={b.value}
                        className="min-w-0 flex-1 truncate text-body underline"
                      >
                        {label}
                      </a>
                    ) : (
                      <span className="min-w-0 flex-1 truncate text-body" title={b.value}>
                        {label}
                        {b.type === 'url' && (
                          <span className="ms-1.5 text-xs text-tertiary">
                            {NOT_A_WEB_LINK_TEXT}
                          </span>
                        )}
                      </span>
                    )}
                    <IconButton
                      label={t('s4r.projects.04')}
                      size="sm"
                      onClick={() => {
                        setBookmarks(removeBookmark(projectId, b.id))
                      }}
                      className="text-danger-text"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </IconButton>
                  </li>
                )
              })}
              {bookmarks.length === 0 && (
                <li className="text-sm text-tertiary">{t('s4r.projects.12')}</li>
              )}
            </ul>
            <div className="flex flex-wrap items-end gap-2">
              <SelectField
                label={t('s4r.projects.05')}
                value={bookmarkType}
                onChange={(e) => setBookmarkType(e.target.value as 'file' | 'url' | 'command')}
              >
                <option value="url">{t('s4r.projects.13')}</option>
                <option value="file">{t('s4r.projects.14')}</option>
                <option value="command">{t('s4r.projects.15')}</option>
              </SelectField>
              <TextField
                label={t('s4r.projects.06')}
                className="min-w-48 flex-1"
                value={bookmarkValue}
                onChange={(e) => setBookmarkValue(e.target.value)}
                placeholder={t('s4r.projects.07')}
              />
              <Button
                variant="secondary"
                className="min-h-[44px]"
                disabled={bookmarkValue.trim().length === 0}
                onClick={() => {
                  // Keep the rows already on screen. The store appended this one; replacing the
                  // list with the new row alone hid every earlier bookmark until a reload.
                  setBookmarks((prev) => [
                    ...prev,
                    addBookmark({
                      projectId,
                      type: bookmarkType,
                      value: bookmarkValue.trim(),
                    }),
                  ])
                  setBookmarkValue('')
                }}
              >
                {t('s4r.projects.16')}
              </Button>
            </div>
          </div>

          <div className="mb-4 flex flex-col gap-2">
            <span className="label block text-xs text-tertiary">{t('s4r.projects.17')}</span>
            <div className="flex gap-1.5">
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
            <button
              type="button"
              aria-pressed={draft.backlogFlag}
              onClick={() => setDraft({ ...draft, backlogFlag: !draft.backlogFlag })}
              className={cx(
                'min-h-[44px] w-fit rounded-lg px-3 text-sm transition-colors',
                draft.backlogFlag
                  ? 'bg-amber-500/15 font-semibold text-status-warning-text'
                  : 'text-tertiary hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)',
              )}
            >
              {draft.backlogFlag ? t('s4n.tasks.inBacklog') : t('s4n.tasks.park')}
            </button>
          </div>

          <div className="mb-6 flex flex-wrap gap-2">
            <Button
              className="min-h-[44px]"
              onClick={() =>
                saveM.mutate({
                  title: draft.title.trim(),
                  notes: draft.notes,
                  backlogFlag: draft.backlogFlag,
                  color: draft.color,
                })
              }
              loading={saveM.isPending}
              disabled={draft.title.trim().length === 0}
            >
              {t('s4r.projects.18')}
            </Button>
            <Button
              variant="secondary"
              className="min-h-[44px]"
              onClick={() => duplicateM.mutate()}
              loading={duplicateM.isPending}
              disabled={duplicateM.isPending}
            >
              <Copy className="size-4" aria-hidden />
              {t('s4r.projects.19')}
            </Button>
            {projectQ.data?.project.archivedAt == null ? (
              <Button
                variant="secondary"
                className="min-h-[44px]"
                onClick={() => archiveM.mutate()}
                loading={archiveM.isPending}
                disabled={archiveM.isPending}
              >
                <Archive className="size-4" aria-hidden />
                {t('s4r.projects.20')}
              </Button>
            ) : (
              <Button
                variant="secondary"
                className="min-h-[44px]"
                onClick={() => restoreM.mutate()}
                loading={restoreM.isPending}
                disabled={restoreM.isPending}
              >
                <ArchiveRestore className="size-4" aria-hidden />
                {t('s4r.projects.21')}
              </Button>
            )}
            <Button
              variant="danger"
              disabled={deleteM.isPending}
              className="min-h-[44px]"
              onClick={() => {
                void ask({
                  title: t('s4l.tasks-detail.projectDeleteTitle'),
                  description: tasksFailed
                    ? t('s4l.tasks-detail.projectDeleteBodyNoCount')
                    : t('s4l.tasks-detail.projectDeleteBody', { n: tasks.length }),
                  confirmLabel: t('s4r.projects.22'),
                  cancelLabel: t('s4l.tasks-detail.cancel'),
                  destructive: true,
                }).then((ok) => {
                  if (ok) deleteM.mutate()
                })
              }}
              loading={deleteM.isPending}
              aria-label={t('s4r.projects.08')}
            >
              <Trash2 className="size-4" aria-hidden />
              {t('s4r.projects.22')}
            </Button>
          </div>

          {tasksFailed ? (
            <LocalizedLoadFailure
              error={tasksQ.error}
              what={t('failure.what.projectTasks')}
              onRetry={() => void tasksQ.refetch()}
            />
          ) : (
            <>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-tertiary">
                {t('s4n.tasks.tasksN', { n: tasks.length })}
              </h2>
              {tasks.length === 0 ? (
                <p className="text-sm text-tertiary">
                  {t('s4l.tasks-detail.projectEmptyLead')}{' '}
                  <Link href="/tasks" className="underline">
                    {t('s4r.projects.23')}
                  </Link>{' '}
                  {t('s4l.tasks-detail.projectEmptyTail')} <code dir="auto">+{draft.title}</code>.
                </p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {tasks.map((task) => (
                    <li key={task.id} className="flex items-center gap-2 text-sm">
                      <Badge tone={task.isDone ? 'success' : task.wonthado ? 'danger' : 'neutral'}>
                        {task.isDone
                          ? t('s4n.tasks.done')
                          : task.wonthado
                            ? t('s4n.tasks.wont')
                            : t('s4n.tasks.open')}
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

          {statusMsg !== null && pageError === null && (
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
