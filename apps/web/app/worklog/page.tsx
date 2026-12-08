'use client'

/**
 * Worklog (S3-28) — tracked-time history: day/week rollups, per-task totals,
 * inline corrections, CSV export.
 *
 * Data lives in W1's S3-18 surface, read through the hub transport (rule 1):
 * `GET /api/tasks-worklog?from&to` for the rollups, `GET /api/tasks-time?
 * from&to` for the session rows (the correction targets), `DELETE
 * /api/tasks-time/[id]` for an inline correction (SP semantics: a wrong
 * session is deleted and the task's per-day map is re-derived server-side —
 * never hand-patched), and `GET /api/tasks-worklog/export` for the CSV
 * (through `apiDownload`, so native shells save with the dialog).
 *
 * Honest states: an empty range renders the empty state, not zeros dressed
 * up as activity. Corrections are two-tap (Delete → Confirm) — no modal
 * detour for a one-row undo-able-by-recreate action. SSR-safe: ranges are
 * client-only (effect-set), so server markup matches hydration.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Download, History, Trash2 } from 'lucide-react'
import { apiDownload, apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, EmptyState, PageHeader, Panel, Skeleton } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppFormatters } from '@/lib/format'
import { addDaysToDayKey, dayKeyInZone } from '@learning-hub/core/time-prefs/zone'
import { readerZone } from '@/lib/reader-day'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'
import { TaskSummaryTable, type SummaryTask } from '@/components/tasks/TaskSummaryTable'
import { useWorklogTranslator } from './worklog-locale'
import './worklog-lane-catalogs'

/** The `GET /api/tasks-worklog` rollup shape (S3-18). */
export interface WorklogRollup {
  from: string
  to: string
  totalMs: number
  perDay: Array<{ day: string; totalMs: number }>
  perTask: Array<{
    taskId: number
    title: string | null
    projectId: number | null
    parentId: number | null
    totalMs: number
  }>
  logCount: number
}

/** One session row (`GET /api/tasks-time` → `logs`, mirrors core TimeLog). */
export interface SessionLog {
  id: number
  taskId: number
  day: string
  sessionMs: number
  startedAt: string | null
  source: 'manual' | 'focus' | 'idle'
}

/** Range keys the tabs switch between. */
type RangeKey = 'day' | 'week'

/**
 * Local `YYYY-MM-DD` (client-only; SSR renders the pending shell), stepped in calendar days.
 *
 * A day is a day: the step runs on the day key itself, in the reader's zone, so an hour lost to a
 * spring-forward cannot push the result onto the day before. Stepping by 24-hour slices did exactly
 * that - six of them reach an hour earlier in local time once the clock has moved, which lands before
 * midnight and makes the week tab start seven calendar days back instead of six.
 */
export function localDayKey(
  offsetDays = 0,
  zone: string = readerZone(),
): string {
  return addDaysToDayKey(dayKeyInZone(new Date(), zone), offsetDays)
}

type Translate = (key: string, params?: Record<string, string | number>) => string

/** Calm duration text: minutes under an hour, otherwise hours and minutes, in the reader's units. */
export function durationText(ms: number, t: Translate): string {
  const minutes = Number.isFinite(ms) && ms > 0 ? Math.round(ms / 60_000) : 0
  if (minutes < 60) return t('worklog.duration.minutes', { minutes })
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0
    ? t('worklog.duration.hours', { hours })
    : t('worklog.duration.hoursMinutes', { hours, minutes: rest })
}

/** How a session was recorded, in the reader's words; the stored value if it is a new one. */
export function sourceText(source: SessionLog['source'], t: Translate): string {
  switch (source) {
    case 'manual':
      return t('worklog.source.manual')
    case 'focus':
      return t('worklog.source.focus')
    case 'idle':
      return t('worklog.source.idle')
    default:
      return source
  }
}

export default function WorklogPage() {
  const qc = useQueryClient()
  const { t } = useWorklogTranslator()
  const [range, setRange] = useState<RangeKey>('day')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [confirmingId, setConfirmingId] = useState<number | null>(null)
  // The session whose delete failed, so the retry button has something to retry.
  const [failedId, setFailedId] = useState<number | null>(null)
  const [exporting, setExporting] = useState(false)

  // Hydration-safe: ranges are computed after mount so server markup (the
  // pending shell) matches the first client render.
  useEffect(() => {
    setTo(localDayKey(0))
    setFrom(localDayKey(range === 'day' ? 0 : -6))
  }, [range])

  const rollup = useQuery<WorklogRollup>({
    queryKey: ['tasks-worklog', from, to],
    queryFn: () => apiGet<WorklogRollup>('/api/tasks-worklog', { from, to }),
    enabled: from !== '' && to !== '',
  })

  const sessions = useQuery<{ logs: SessionLog[]; totalMs: number }>({
    queryKey: ['tasks-time', from, to],
    queryFn: () => apiGet<{ logs: SessionLog[]; totalMs: number }>('/api/tasks-time', { from, to }),
    enabled: from !== '' && to !== '',
  })

  /** Project names for the summary's per-project rollup (the rollup rows carry ids only). */
  const projects = useQuery<{ projects: Array<{ id: number; title: string }> }>({
    queryKey: ['tasks-projects'],
    queryFn: () =>
      apiGet<{ projects: Array<{ id: number; title: string }> }>('/api/tasks-projects'),
    enabled: from !== '' && to !== '',
  })

  /** Task titles for the session rows (the /api/tasks-time rows carry ids). */
  const titleByTask = useMemo(() => {
    const map = new Map<number, string>()
    for (const task of rollup.data?.perTask ?? []) {
      if (task.title) map.set(task.taskId, task.title)
    }
    return map
  }, [rollup.data])

  /** The summary's task rows: each rollup row carries its project and parent (#6495). */
  const summaryTasks = useMemo<SummaryTask[]>(
    () =>
      (rollup.data?.perTask ?? []).map((row) => ({
        id: row.taskId,
        title: row.title ?? t('worklog.taskFallback', { id: row.taskId }),
        projectId: row.projectId,
        parentId: row.parentId,
      })),
    [rollup.data, t],
  )

  const projectNames = useMemo(() => {
    const names = new Map<number, string>()
    for (const project of projects.data?.projects ?? []) names.set(project.id, project.title)
    return names
  }, [projects.data])

  const deleteSession = useMutation({
    onError: (err, id) => {
      reportWriteFailure(err, 'failure.what.workLog')
      setFailedId(id)
    },
    mutationFn: async (id: number) => {
      await apiSend(`/api/tasks-time/${id}`, 'DELETE')
    },
    onSuccess: () => {
      setConfirmingId(null)
      setFailedId(null)
      void qc.invalidateQueries({ queryKey: ['tasks-worklog'] })
      void qc.invalidateQueries({ queryKey: ['tasks-time'] })
    },
  })

  const exportCsv = async () => {
    setExporting(true)
    try {
      await apiDownload(
        `/api/tasks-worklog/export?from=${from}&to=${to}`,
        `worklog-${from}-to-${to}.csv`,
      )
    } finally {
      setExporting(false)
    }
  }

  const format = useAppFormatters()
  const data = rollup.data
  // A rollup day is an ISO date, not an instant. It is rebuilt as local midnight so the label is the
  // same calendar day the server counted, written the way the reader's language writes a date.
  const dayLabel = (day: string) => {
    const [y, m, d] = day.split('-').map(Number)
    if (!y || !m || !d) return day
    return format.date(new Date(y, m - 1, d), { month: 'short', day: 'numeric' })
  }
  // A session's start is an instant: it is formatted in the reader's zone, not sliced out of the
  // string the server sent.
  const startedLabel = (iso: string) => {
    const at = new Date(iso)
    if (Number.isNaN(at.getTime())) return ''
    return format.time(at, { hour: '2-digit', minute: '2-digit' })
  }
  const maxDayMs = Math.max(1, ...((data?.perDay ?? []).map((d) => d.totalMs)))
  const hasActivity = (data?.totalMs ?? 0) > 0 || (sessions.data?.logs?.length ?? 0) > 0

  return (
    <div className="space-y-6">
      <MotionSurface id="worklog.page">
        <PageHeader
          icon={<History className="h-6 w-6 text-indigo-400" />}
          title={t('worklog.title')}
          subtitle={t('worklog.subtitle')}
        />
      </MotionSurface>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<RangeKey>
          label={t('worklog.range.label')}
          value={range}
          onChange={setRange}
          items={[
            { key: 'day', label: t('worklog.range.day') },
            { key: 'week', label: t('worklog.range.week') },
          ]}
        />
        <Button variant="secondary" onClick={() => void exportCsv()} loading={exporting}>
          <Download className="h-4 w-4" aria-hidden /> {t('worklog.export')}
        </Button>
      </div>

      {rollup.isError || sessions.isError ? (
        // A read that failed is not a quiet day. The empty state below says "No tracked time yet",
        // which is a statement about the person's work rather than about the request (#2995).
        <LoadFailure
          error={rollup.error ?? sessions.error}
          what={t('worklog.what')}
          onRetry={() => {
            void rollup.refetch()
            void sessions.refetch()
          }}
        />
      ) : rollup.isLoading || sessions.isLoading ? (
        <div aria-busy="true" className="space-y-4">
          <span className="sr-only">{t('worklog.loading')}</span>
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : !hasActivity ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8" aria-hidden />}
          title={t('worklog.empty.title')}
        >
          {t('worklog.empty.body')}
        </EmptyState>
      ) : (
        <>
          <Panel title={t('worklog.rollups.label')}>
            <div className="flex flex-wrap items-baseline gap-2">
              <p className="text-2xl font-semibold text-strong">
                {durationText(data?.totalMs ?? 0, t)}
              </p>
              <Badge tone="neutral">
                {range === 'day'
                  ? t('worklog.badge.today')
                  : `${dayLabel(data?.from ?? from)} → ${dayLabel(data?.to ?? to)}`}
              </Badge>
              <span className="text-xs text-tertiary">
                {t('worklog.sessions.count', { count: data?.logCount ?? 0 })}
              </span>
            </div>

            {(data?.perDay.length ?? 0) > 0 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-secondary">{t('worklog.perDay')}</h3>
                {(data?.perDay ?? []).map((d) => (
                  <div key={d.day} className="flex items-center gap-2">
                    <span className="w-24 shrink-0 text-xs text-tertiary">{dayLabel(d.day)}</span>
                    <div
                      className="h-2 rounded-full bg-indigo-500/70"
                      style={{ width: `${Math.max(4, (d.totalMs / maxDayMs) * 100)}%` }}
                      role="img"
                      aria-label={`${dayLabel(d.day)}: ${durationText(d.totalMs, t)}`}
                    />
                    <span className="text-xs text-secondary">{durationText(d.totalMs, t)}</span>
                  </div>
                ))}
              </div>
            ) : null}

            {(data?.perTask.length ?? 0) > 0 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-secondary">{t('worklog.perTask')}</h3>
                {/* S3-46: the per-task table and the per-project rollup over the same window. The
                    compact list it replaces could show neither a session count nor a project. */}
                <TaskSummaryTable
                  tasks={summaryTasks}
                  logs={sessions.data?.logs ?? []}
                  projectNames={projectNames}
                />
              </div>
            ) : null}
          </Panel>

          <Panel
            title={t('worklog.sessions.count', { count: sessions.data?.logs.length ?? 0 })}
            description={t('worklog.sessions.help')}
          >
            <ul className="space-y-2">
              {(sessions.data?.logs ?? []).map((log) => (
                <li
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-strong">
                      {titleByTask.get(log.taskId) ?? t('worklog.taskFallback', { id: log.taskId })}
                    </p>
                    <p className="text-xs text-tertiary">
                      {dayLabel(log.day)} · {durationText(log.sessionMs, t)} ·{' '}
                      {sourceText(log.source, t)}
                      {log.startedAt
                        ? ` · ${t('worklog.session.started', { time: startedLabel(log.startedAt) })}`
                        : ''}
                    </p>
                  </div>
                  {confirmingId === log.id ? (
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => deleteSession.mutate(log.id)}
                        loading={deleteSession.isPending}
                      >
                        {t('worklog.delete.confirm')}
                      </Button>
                      <Button variant="ghost" onClick={() => setConfirmingId(null)}>
                        {t('worklog.delete.keep')}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      onClick={() => setConfirmingId(log.id)}
                      aria-label={t('worklog.session.deleteAria', {
                        duration: durationText(log.sessionMs, t),
                        day: dayLabel(log.day),
                      })}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {deleteSession.isError ? (
              <p role="alert" className="text-sm text-secondary">
                {t('worklog.delete.failed')}
                {failedId !== null ? (
                  <Button
                    variant="ghost"
                    onClick={() => deleteSession.mutate(failedId)}
                    loading={deleteSession.isPending}
                  >
                    {t('worklog.delete.retry')}
                  </Button>
                ) : null}
              </p>
            ) : null}
          </Panel>
        </>
      )}
    </div>
  )
}
