'use client'

/**
 * Streak pauses and calendar feeds panels (CAL-005, CAL-006), shown inside
 * Settings > Calendar. Both lists load from the API, show a skeleton while
 * loading, a plain empty line when there is nothing, and a named message when
 * a rule refuses an entry. Every control is a native element, so Tab, Enter and
 * Space work, and each target is at least 44px. Layout uses logical
 * properties, so Arabic (RTL) mirrors without extra code.
 */

import { useState } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  MAX_FEEDS,
  feedHealth,
  type FeedImportReport,
  type FeedHealth,
} from '@learning-hub/core/time-prefs/feeds'
import { MAX_PAUSES, MAX_PAUSE_DAYS } from '@learning-hub/core/time-prefs/pause'
import { Badge, Button, Skeleton, TextField } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { createPause } from '@learning-hub/core/settings/streak-pause'
import { pauseRejectionText, type PauseRejectionKey } from './pause-precheck-copy'
import { reportWriteFailure } from '@/lib/write-failure'
import '../settings-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

interface Pause {
  id: number
  startDate: string
  endDate: string
  habitId: number | null
}
interface Feed {
  id: string
  name: string
  urlDisplay: string
  enabled: boolean
  lastOkAt: string | null
  lastError: string | null
  failCount: number
  lastAttemptAt?: string | null
}

type RefreshResult = { ok: true; report: FeedImportReport } | { ok: false; error: string }

const errorCode = (e: unknown): string => (e instanceof Error ? e.message : 'unknown')

export function PausesPanel({
  t,
  zone,
  dayStartHour,
}: {
  t: T
  zone: string
  dayStartHour: number
}) {
  const qc = useQueryClient()
  const key = ['streak-pauses']
  const list = useQuery({
    queryKey: key,
    queryFn: () => apiGet<{ pauses: Pause[] }>('/api/streak-pauses'),
  })
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [precheck, setPrecheck] = useState<string | null>(null)
  const [removedPause, setRemovedPause] = useState<number | null>(null)

  const add = useMutation({
    mutationFn: () =>
      apiSend('/api/streak-pauses', 'POST', {
        startDate: start,
        endDate: end || start,
        zone,
        dayStartHour,
      }),
    onSuccess: () => {
      setStart('')
      setEnd('')
      setProblem(null)
      void qc.invalidateQueries({ queryKey: key })
    },
    onError: (e) => setProblem(errorCode(e)),
  })
  const remove = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.calendarFeed'),
    mutationFn: (id: number) => apiSend(`/api/streak-pauses?id=${id}`, 'DELETE'),
    onSuccess: (_res, id) => {
      setRemovedPause(id)
      void qc.invalidateQueries({ queryKey: key })
    },
  })
  // The door back: DELETE only tombstones the row, so PUT clears the tombstone.
  const undoRemove = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.streakPause'),
    mutationFn: (id: number) => apiSend('/api/streak-pauses', 'PUT', { id }),
    onSuccess: () => {
      setRemovedPause(null)
      void qc.invalidateQueries({ queryKey: key })
    },
  })

  const pauses = list.data?.pauses ?? []
  const problemText = problem
    ? t(`settings.calendar.pauses.problem.${problem}`, {
        max: problem === 'too-many' ? MAX_PAUSES : MAX_PAUSE_DAYS,
      })
    : null

  return (
    <div className="space-y-3" aria-labelledby="pauses-title" role="group">
      <div>
        <h3 id="pauses-title" className="label">
          {t('settings.calendar.pauses.title')}
        </h3>
        <p className="text-sm text-tertiary">{t('settings.calendar.pauses.description')}</p>
      </div>

      {list.isLoading ? (
        <Skeleton className="h-11 w-full" />
      ) : list.isError ? (
        <LocalizedLoadFailure
          error={list.error}
          what={t('failure.what.calendarPauses')}
          onRetry={() => void list.refetch()}
        />
      ) : pauses.length === 0 ? (
        <p className="text-sm text-secondary">{t('settings.calendar.pauses.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {pauses.map((p) => (
            <li
              key={p.id}
              className="flex min-h-11 items-center justify-between gap-3 rounded-[16px] border border-line px-3 transition-colors"
            >
              <span className="text-sm" dir="ltr">
                {t('settings.calendar.pauses.range', { start: p.startDate, end: p.endDate })}
              </span>
              <Button
                variant="ghost"
                onClick={() => remove.mutate(p.id)}
                disabled={remove.isPending}
              >
                {t('settings.calendar.pauses.remove')}
              </Button>
            </li>
          ))}
        </ul>
      )}

      {removedPause !== null && (
        <div className="flex flex-wrap items-center gap-2" role="status">
          <p className="text-sm text-secondary">{t('settings.calendar.pauses.removed')}</p>
          <Button
            variant="secondary"
            onClick={() => undoRemove.mutate(removedPause)}
            disabled={undoRemove.isPending}
          >
            {t('settings.calendar.pauses.removed.undo')}
          </Button>
        </div>
      )}

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!start) return
          // Same rules the server applies, checked first so the message names the problem. `today`
          // is the start day itself: the past-day rule belongs to the server, which knows the
          // learner's day start hour.
          const check = createPause(
            { id: 'new', start, end: end || start, origin: 'user' },
            start,
            pauses.map((p) => ({ id: String(p.id), start: p.startDate, end: p.endDate })),
          )
          if (!check.ok) {
            setProblem(null)
            setPrecheck(pauseRejectionText(check.reason as PauseRejectionKey, currentAppLocale()))
            return
          }
          setPrecheck(null)
          add.mutate()
        }}
      >
        <TextField
          label={t('settings.calendar.pauses.start')}
          type="date"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          required
          requiredLabel={t('s39.field.required')}
        />
        <TextField
          label={t('settings.calendar.pauses.end')}
          type="date"
          value={end}
          min={start || undefined}
          onChange={(e) => setEnd(e.target.value)}
        />
        <Button type="submit" disabled={!start || add.isPending}>
          {t('settings.calendar.pauses.add')}
        </Button>
      </form>
      {precheck ? (
        <p role="alert" className="text-sm text-danger-text">
          {precheck}
        </p>
      ) : null}
      {problemText ? (
        <p role="alert" className="text-sm text-danger-text">
          {problemText}
        </p>
      ) : null}
    </div>
  )
}

const HEALTH_TONE: Record<FeedHealth, 'success' | 'warning' | 'danger' | 'neutral'> = {
  ok: 'success',
  stale: 'warning',
  failing: 'warning',
  attention: 'danger',
  never: 'neutral',
}

export function FeedsPanel({ t }: { t: T }) {
  const qc = useQueryClient()
  const key = ['calendar-feeds']
  const list = useQuery({
    queryKey: key,
    queryFn: () => apiGet<{ feeds: Feed[] }>('/api/calendar-feeds'),
  })
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [removedFeed, setRemovedFeed] = useState<string | null>(null)
  const done = () => void qc.invalidateQueries({ queryKey: key })

  const add = useMutation({
    mutationFn: () => apiSend('/api/calendar-feeds', 'POST', { name: name || url, url }),
    onSuccess: () => {
      setName('')
      setUrl('')
      setProblem(null)
      done()
    },
    onError: (e) => setProblem(errorCode(e)),
  })
  const toggle = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.calendarFeed'),
    mutationFn: (f: Feed) =>
      apiSend('/api/calendar-feeds', 'PATCH', { id: f.id, enabled: !f.enabled }),
    onSuccess: done,
  })
  const [results, setResults] = useState<Record<string, RefreshResult>>({})
  const refresh = useMutation({
    mutationFn: async (id: string) => ({
      id,
      res: await apiSend<RefreshResult>('/api/calendar-feeds/refresh', 'POST', { id }),
    }),
    onSuccess: ({ id, res }) => {
      setResults((r) => ({ ...r, [id]: res }))
      done()
    },
    onError: (_e, id) => setResults((r) => ({ ...r, [id]: { ok: false, error: 'network' } })),
  })
  const remove = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.calendarFeed'),
    mutationFn: (id: string) =>
      apiSend(`/api/calendar-feeds?id=${encodeURIComponent(id)}`, 'DELETE'),
    onSuccess: (_res, id) => {
      setRemovedFeed(id)
      done()
    },
  })
  // The door back: DELETE only tombstones the row, so PUT clears the tombstone
  // and the feed returns with the address it was added with.
  const undoRemove = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.calendarFeed'),
    mutationFn: (id: string) => apiSend('/api/calendar-feeds', 'PUT', { id }),
    onSuccess: () => {
      setRemovedFeed(null)
      done()
    },
  })

  const feeds = list.data?.feeds ?? []
  const now = new Date()
  const problemText = problem
    ? problem === 'too-many'
      ? t('settings.calendar.pauses.problem.too-many', { max: MAX_FEEDS })
      : t(`settings.calendar.feeds.problem.${problem}`)
    : null

  return (
    <div className="space-y-3" aria-labelledby="feeds-title" role="group">
      <div>
        <h3 id="feeds-title" className="label">
          {t('settings.calendar.feeds.title')}
        </h3>
        <p className="text-sm text-tertiary">{t('settings.calendar.feeds.description')}</p>
      </div>

      {list.isLoading ? (
        <Skeleton className="h-14 w-full" />
      ) : list.isError ? (
        <LocalizedLoadFailure
          error={list.error}
          what={t('failure.what.calendarFeed')}
          onRetry={() => void list.refetch()}
        />
      ) : feeds.length === 0 ? (
        <p className="text-sm text-secondary">{t('settings.calendar.feeds.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {feeds.map((f) => {
            const health = feedHealth(f, now)
            return (
              <li
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-line px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{f.name}</p>
                  <p className="truncate text-xs text-tertiary" dir="ltr">
                    {f.urlDisplay}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={HEALTH_TONE[health]}>
                    {t(`settings.calendar.feeds.health.${health}`)}
                  </Badge>
                  <Button
                    variant="secondary"
                    onClick={() => toggle.mutate(f)}
                    aria-pressed={f.enabled}
                  >
                    {f.enabled ? t('settings.calendar.feeds.on') : t('settings.calendar.feeds.off')}
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={!f.enabled || (refresh.isPending && refresh.variables === f.id)}
                    onClick={() => refresh.mutate(f.id)}
                  >
                    {refresh.isPending && refresh.variables === f.id
                      ? t('settings.calendar.feeds.refreshing')
                      : t('settings.calendar.feeds.refresh')}
                  </Button>
                  <Button variant="ghost" onClick={() => remove.mutate(f.id)}>
                    {t('settings.calendar.feeds.remove')}
                  </Button>
                </div>
                <div className="basis-full space-y-1 text-xs text-tertiary" aria-live="polite">
                  <p>
                    {f.lastOkAt
                      ? t('settings.calendar.feeds.lastOk', {
                          time:
                            formatMoment(f.lastOkAt, currentAppLocale(), 'date', {
                              format: { dateStyle: 'medium', timeStyle: 'short' },
                            }) ?? '',
                        })
                      : t('settings.calendar.feeds.never')}
                  </p>
                  <FeedResult t={t} result={results[f.id]} lastError={f.lastError} />
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {removedFeed !== null && (
        <div className="flex flex-wrap items-center gap-2" role="status">
          <p className="text-sm text-secondary">{t('settings.calendar.feeds.removed')}</p>
          <Button
            variant="secondary"
            onClick={() => undoRemove.mutate(removedFeed)}
            disabled={undoRemove.isPending}
          >
            {t('settings.calendar.feeds.removed.undo')}
          </Button>
        </div>
      )}

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (url) add.mutate()
        }}
      >
        <TextField
          label={t('settings.calendar.feeds.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
        />
        <TextField
          label={t('settings.calendar.feeds.url')}
          type="url"
          dir="ltr"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          requiredLabel={t('s39.field.required')}
        />
        <Button type="submit" disabled={!url || add.isPending}>
          {t('settings.calendar.feeds.add')}
        </Button>
      </form>
      {problemText ? (
        <p role="alert" className="text-sm text-danger-text">
          {problemText}
        </p>
      ) : null}
    </div>
  )
}

function errorText(t: T, code: string): string {
  if (code.startsWith('http-'))
    return t('settings.calendar.feeds.error.http', { code: code.slice(5) })
  const known = [
    'timeout',
    'network',
    'not-a-calendar',
    'too-many-redirects',
    'private-host',
    'bad-redirect',
    'too-large',
    'unavailable',
  ]
  return t(
    known.includes(code)
      ? `settings.calendar.feeds.error.${code}`
      : 'settings.calendar.feeds.error.generic',
  )
}

/** What the last refresh did: counts, what was left out, or why it failed. */
function FeedResult({
  t,
  result,
  lastError,
}: {
  t: T
  result: RefreshResult | undefined
  lastError: string | null
}) {
  if (result && !result.ok)
    return (
      <p role="alert" className="text-danger-text">
        {errorText(t, result.error)}
      </p>
    )
  if (result?.ok) {
    const { report } = result
    const features = report.unsupported
      .map((u) => `${t(`settings.calendar.feeds.feature.${u.feature}`)} (${u.count})`)
      .join(', ')
    return (
      <>
        <p>
          {t('settings.calendar.feeds.refreshed', { events: report.events, todos: report.todos })}
        </p>
        {features ? <p>{t('settings.calendar.feeds.unsupported', { features })}</p> : null}
        {report.truncated ? <p>{t('settings.calendar.feeds.truncated')}</p> : null}
      </>
    )
  }
  return lastError ? <p>{errorText(t, lastError)}</p> : null
}
