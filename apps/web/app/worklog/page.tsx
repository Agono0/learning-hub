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
import { Badge, Button, EmptyState, PageHeader, Panel, Skeleton, Tabs } from '@/ui'
import { useAppFormatters } from '@/lib/format'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'

/** The `GET /api/tasks-worklog` rollup shape (S3-18). */
export interface WorklogRollup {
  from: string
  to: string
  totalMs: number
  perDay: Array<{ day: string; totalMs: number }>
  perTask: Array<{ taskId: number; title: string | null; totalMs: number }>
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

/** Local `YYYY-MM-DD` (client-only; SSR renders the pending shell). */
function localDayKey(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** Calm duration text: minutes under an hour, otherwise `1h 24m` style. */
export function formatMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0m'
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

export default function WorklogPage() {
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const tr = useAppTranslator(locale)
  const t = (key: string, vars?: Record<string, string>) => tr.t(key, vars)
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

  /** Task titles for the session rows (the /api/tasks-time rows carry ids). */
  const titleByTask = useMemo(() => {
    const map = new Map<number, string>()
    for (const task of rollup.data?.perTask ?? []) {
      if (task.title) map.set(task.taskId, task.title)
    }
    return map
  }, [rollup.data])

  const deleteSession = useMutation({
    onError: (err, id) => {
      reportWriteFailure(err, 'your work log')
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
  const maxDayMs = Math.max(1, ...(data?.perDay.map((d) => d.totalMs) ?? [1]))
  const hasActivity = (data?.totalMs ?? 0) > 0 || (sessions.data?.logs.length ?? 0) > 0

  return (
    <div className="space-y-6">
      <MotionSurface id="worklog.page">
        <PageHeader
          icon={<History className="h-6 w-6 text-indigo-400" />}
          title={t('s4l.worklog.title')}
          subtitle={t('s4l.worklog.subtitle')}
        />
      </MotionSurface>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs<RangeKey>
          label={t('s4l.worklog.rangeLabel')}
          value={range}
          onChange={setRange}
          items={[
            { key: 'day', label: t('s4l.worklog.range.day') },
            { key: 'week', label: t('s4l.worklog.range.week') },
          ]}
        />
        <Button variant="secondary" onClick={() => void exportCsv()} loading={exporting}>
          <Download className="h-4 w-4" aria-hidden /> {t('s4l.worklog.export')}
        </Button>
      </div>

      {rollup.isLoading || sessions.isLoading ? (
        <div className="space-y-4">
          <p className="sr-only">{t('s4l.worklog.loading')}</p>
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : !hasActivity ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8" aria-hidden />}
          title={t('s4l.worklog.empty.title')}
        >
          {t('s4l.worklog.empty.body')}
        </EmptyState>
      ) : (
        <>
          <Panel title={t('s4l.worklog.rollupsLabel')}>
            <div className="flex flex-wrap items-baseline gap-2">
              <p className="text-2xl font-semibold text-strong">{formatMs(data?.totalMs ?? 0)}</p>
              <Badge tone="neutral">
                {range === 'day'
                  ? t('s4l.worklog.today')
                  : `${data?.from ?? from} → ${data?.to ?? to}`}
              </Badge>
              <span className="text-xs text-tertiary">
                {(data?.logCount ?? 0) === 1
                  ? t('s4l.worklog.sessions.one')
                  : t('s4l.worklog.sessions.other', { n: String(data?.logCount ?? 0) })}
              </span>
            </div>

            {(data?.perDay.length ?? 0) > 0 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-secondary">{t('s4l.worklog.perDay')}</h3>
                {data?.perDay.map((d) => (
                  <div key={d.day} className="flex items-center gap-2">
                    <span className="w-24 shrink-0 text-xs text-tertiary">{dayLabel(d.day)}</span>
                    <div
                      className="h-2 rounded-full bg-indigo-500/70"
                      style={{ width: `${Math.max(4, (d.totalMs / maxDayMs) * 100)}%` }}
                      role="img"
                      aria-label={`${dayLabel(d.day)}: ${formatMs(d.totalMs)}`}
                    />
                    <span className="text-xs text-secondary">{formatMs(d.totalMs)}</span>
                  </div>
                ))}
              </div>
            ) : null}

            {(data?.perTask.length ?? 0) > 0 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-secondary">{t('s4l.worklog.perTask')}</h3>
                <ul className="space-y-1">
                  {data?.perTask.map((task) => (
                    <li
                      key={task.taskId}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="min-w-0 truncate text-secondary">
                        {task.title ?? t('s4l.worklog.taskFallback', { id: String(task.taskId) })}
                      </span>
                      <span className="shrink-0 text-xs text-tertiary">
                        {formatMs(task.totalMs)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Panel>

          <Panel
            title={t('s4l.worklog.sessions.title', { n: String(sessions.data?.logs.length ?? 0) })}
            description={t('s4l.worklog.sessions.hint')}
          >
            <ul className="space-y-2">
              {sessions.data?.logs.map((log) => (
                <li
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-strong">
                      {titleByTask.get(log.taskId) ??
                        t('s4l.worklog.taskFallback', { id: String(log.taskId) })}
                    </p>
                    <p className="text-xs text-tertiary">
                      {dayLabel(log.day)} · {formatMs(log.sessionMs)} · {log.source}
                      {log.startedAt
                        ? ` · ${t('s4l.worklog.started', { time: startedLabel(log.startedAt) })}`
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
                        {t('s4l.worklog.confirmDelete')}
                      </Button>
                      <Button variant="ghost" onClick={() => setConfirmingId(null)}>
                        {t('s4l.worklog.keep')}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      onClick={() => setConfirmingId(log.id)}
                      aria-label={t('s4l.worklog.deleteAria', {
                        duration: formatMs(log.sessionMs),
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
              <div
                role="alert"
                className="flex flex-wrap items-center gap-3 text-sm text-secondary"
              >
                <span>{t('s4l.worklog.deleteFailed')}</span>
                {failedId !== null ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={deleteSession.isPending}
                    onClick={() => deleteSession.mutate(failedId)}
                  >
                    {t('s4l.worklog.retry')}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </Panel>
        </>
      )}
    </div>
  )
}
