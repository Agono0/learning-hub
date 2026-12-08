'use client'

/**
 * /exam-sim/history: every sitting on a timeline, and a year heatmap with a
 * table twin (spec 24/31 ARE-282, ARE-283). Days follow the reader's clock
 * (`tzOffset`), the same rule the other handlers use. The heatmap carries its
 * numbers in a table and each cell's count in its label, so nothing depends on
 * colour or on hovering.
 */
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  heatmapWeeks,
  type ExamEventKind,
  type ExamHeatmap,
  type ExamTimelineMonth,
} from '@learning-hub/core/exam-profiles'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { formatAppNumber } from '@/lib/format'
import { isolate } from '@learning-hub/core/i18n/isolate'
import { formatDate } from '@learning-hub/core/i18n/format-dates'
import { Button } from '@/ui/Button'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { PageHeader } from '@/ui/PageHeader'
import { Panel } from '@/ui/Panel'
import { ExamResumeBanner } from './ExamResumeBanner'
import { useAppTranslator } from '@/lib/use-app-translator'
import './exam-profiles-lane-catalogs'

export interface HistoryResponse {
  timeline: ExamTimelineMonth[]
  heatmap: ExamHeatmap
  count: number
}

const KINDS: ExamEventKind[] = ['started', 'submitted', 'expired']
const SHADE = [
  'bg-black/5 dark:bg-white/10',
  'bg-indigo-200 dark:bg-indigo-900',
  'bg-indigo-300 dark:bg-indigo-700',
  'bg-indigo-400 dark:bg-indigo-500',
  'bg-indigo-600 dark:bg-indigo-300',
]

type T = (key: string, vars?: Record<string, string | number>) => string

/** The loaded history: heatmap with its table twin, then the filtered timeline. */
export interface HistoryActions {
  /** Makes an unshared paper from a finished sitting (ARE-018). */
  onMakePaper: (attemptId: number) => void
  /** The sitting whose paper is being made, so its button can show progress. */
  makingId: number | null
}

export function ExamHistoryView({
  data,
  t,
  actions,
  locale,
}: {
  data: HistoryResponse
  t: T
  actions?: HistoryActions
  /** Required: a default here would render English to a reader whose locale nobody passed. */
  locale: string
}) {
  const [kind, setKind] = useState<ExamEventKind | 'all'>('all')
  const [showTable, setShowTable] = useState(false)
  const months = useMemo(() => {
    const all = data.timeline
    if (kind === 'all') return all
    return all
      .map((m) => ({ ...m, events: m.events.filter((e) => e.kind === kind) }))
      .filter((m) => m.events.length > 0)
  }, [data, kind])
  const { heatmap } = data
  const weeks = heatmapWeeks(heatmap.cells, 0)
  const marked = new Set(heatmap.examDays)
  const dayText = (day: string) => {
    const date = new Date(`${day}T00:00:00Z`)
    return Number.isNaN(date.getTime())
      ? day
      : formatDate(date, locale, { dateStyle: 'medium', timeZone: 'UTC' })
  }
  const label = (day: string, count: number) =>
    `${day}: ${t('exam.history.sittings', { count })}${marked.has(day) ? ` · ${t('exam.history.examDay')}` : ''}`

  return (
    <div className="space-y-5">
      <Panel className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">{t('exam.history.heatmap')}</h2>
          <button
            type="button"
            className="text-xs font-medium text-ac-text underline"
            aria-pressed={showTable}
            onClick={() => setShowTable((v) => !v)}
          >
            {showTable ? t('exam.history.showMap') : t('exam.history.showTable')}
          </button>
        </div>
        {showTable ? (
          <table className="w-full text-sm" data-testid="exam-heatmap-table">
            <thead>
              <tr className="text-start text-xs text-tertiary">
                <th className="text-start font-medium">{t('exam.history.day')}</th>
                <th className="text-start font-medium">{t('exam.history.count')}</th>
              </tr>
            </thead>
            <tbody>
              {heatmap.table.map((row) => (
                <tr key={row.day}>
                  <td className="tabular-nums">{dayText(row.day)}</td>
                  <td className="tabular-nums">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="overflow-x-auto" dir="ltr">
            <div className="flex gap-1" role="list" aria-label={t('exam.history.heatmap')}>
              {weeks.map((week, w) => (
                <div key={w} className="flex flex-col gap-1" role="presentation">
                  {week.map((cell, d) =>
                    cell === null ? (
                      <span key={d} className="size-3" aria-hidden />
                    ) : (
                      <span
                        key={d}
                        role="listitem"
                        title={label(cell.day, cell.count)}
                        aria-label={label(cell.day, cell.count)}
                        tabIndex={0}
                        className={`size-3 rounded-sm ${SHADE[cell.level]} ${
                          marked.has(cell.day) ? 'ring-2 ring-amber-500' : ''
                        }`}
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        <p className="text-xs text-tertiary">
          {t('exam.history.scale', {
            a: heatmap.levels[0],
            b: heatmap.levels[1],
            c: heatmap.levels[2],
            d: heatmap.levels[3],
          })}{' '}
          · {t('exam.history.total', { count: heatmap.total })}
        </p>
        {kind !== 'all' && (
          <p className="text-xs text-tertiary" data-testid="exam-heatmap-kind-note">
            {t('exam.history.heatmapAllKinds')}
          </p>
        )}
      </Panel>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t('exam.history.filter')}>
        {(['all', ...KINDS] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              kind === k ? 'border-ac-text text-ac-text' : 'border-subtle text-secondary'
            }`}
          >
            {t(`exam.history.kind.${k}`)}
          </button>
        ))}
      </div>

      {months.length === 0 ? (
        <EmptyState title={t('exam.history.noneForFilter')} />
      ) : (
        months.map((m) => (
          <Panel key={m.month} className="space-y-2 p-5">
            <h2 className="text-sm font-semibold tabular-nums">{m.month}</h2>
            <ul className="space-y-1.5">
              {m.events.map((e) => (
                <li
                  key={`${e.attemptId}-${e.kind}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <Link
                    prefetch={false}
                    href={`/exam-sim/sitting?attempt=${e.attemptId}`}
                    className="font-medium text-ac-text underline"
                  >
                    {t(`exam.history.kind.${e.kind}`)} · #{e.attemptId}
                  </Link>
                  <span className="flex items-center gap-3">
                    <span className="tabular-nums text-tertiary">
                      {dayText(e.day)}
                      {e.fraction !== null && Number.isFinite(e.fraction)
                        ? ` · ${isolate(
                            formatAppNumber(e.fraction, {
                              style: 'percent',
                              maximumFractionDigits: 0,
                            }),
                          )}`
                        : ''}
                    </span>
                    {actions && e.kind !== 'started' && (
                      <Button
                        variant="ghost"
                        disabled={actions.makingId !== null && actions.makingId !== e.attemptId}
                        onClick={() => actions.onMakePaper(e.attemptId)}
                        data-testid={`exam-history-paper-${e.attemptId}`}
                      >
                        {actions.makingId === e.attemptId
                          ? t('exam.profiles.fromAttempt.pending')
                          : t('exam.profiles.fromAttempt')}
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        ))
      )}
    </div>
  )
}

interface ProfileOption {
  id: number
  nameEn: string
  nameAr: string
}

export function ExamHistoryStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const arabic = locale.startsWith('ar')
  const offset = useMemo(() => new Date().getTimezoneOffset(), [])
  const [profileId, setProfileId] = useState<number | null>(null)
  const q = useQuery({
    queryKey: ['exam-history', offset, profileId],
    queryFn: () =>
      apiGet<HistoryResponse>(
        `/api/exam-attempts?tzOffset=${offset}${profileId === null ? '' : `&profileId=${profileId}`}`,
      ),
    refetchOnWindowFocus: false,
  })
  const qc = useQueryClient()
  const [madeNote, setMadeNote] = useState<{ ok: boolean; text: string } | null>(null)
  const makePaper = useMutation({
    mutationFn: (attemptId: number) =>
      apiSend<{ profile: { id: number } }>('/api/exam-profiles/from-attempt', 'POST', {
        attemptId,
      }),
    onMutate: () => setMadeNote(null),
    onSuccess: () => {
      setMadeNote({ ok: true, text: t('exam.profiles.fromAttempt.done') })
      void qc.invalidateQueries({ queryKey: ['exam-profiles'] })
      void qc.invalidateQueries({ queryKey: ['exam-profiles-options'] })
    },
    onError: () => setMadeNote({ ok: false, text: t('exam.profiles.fromAttempt.failed') }),
  })
  const profilesQ = useQuery({
    queryKey: ['exam-profiles-options'],
    queryFn: () => apiGet<{ profiles: ProfileOption[] }>('/api/exam-profiles'),
    refetchOnWindowFocus: false,
  })
  const header = (
    <PageHeader title={t('exam.history.title')} subtitle={t('exam.history.subtitle')} />
  )
  const frame = (child: React.ReactNode) => (
    <div className="container max-w-3xl space-y-4 py-6">
      {header}
      <ExamResumeBanner />
      {child}
    </div>
  )
  if (q.isLoading) return frame(<Skeleton className="h-40" />)
  if (q.isError || !q.data)
    return frame(
      <div className="space-y-2">
        <Callout tone="warning">{t('exam.history.failed')}</Callout>
        <Button
          variant="secondary"
          onClick={() => void q.refetch()}
          disabled={q.isFetching}
          data-testid="exam-history-retry"
        >
          {t('exam.history.retry')}
        </Button>
      </div>,
    )
  if (q.data.count === 0 && profileId === null) {
    return frame(
      <EmptyState title={t('exam.history.empty')}>
        <Link href="/exam-sim/profiles" className="text-sm font-medium text-ac-text underline">
          {t('exam.profiles.title')}
        </Link>
      </EmptyState>,
    )
  }
  const profiles = profilesQ.data?.profiles ?? []
  // The paper the list is showing: the filter if one is set, otherwise the only one there is.
  const statsProfile = profileId ?? profiles[0]?.id ?? null
  return (
    <div className="container max-w-3xl space-y-5 py-6" data-testid="exam-history">
      {header}
      <ExamResumeBanner />
      {profiles.length > 1 && (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-secondary">{t('exam.history.profile')}</span>
          <select
            className="rounded-md border border-subtle bg-transparent px-2 py-1"
            value={profileId ?? ''}
            onChange={(e) => setProfileId(e.target.value === '' ? null : Number(e.target.value))}
          >
            <option value="">{t('exam.history.allProfiles')}</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {(arabic ? p.nameAr : p.nameEn) || p.nameEn || p.nameAr}
              </option>
            ))}
          </select>
        </label>
      )}
      {statsProfile !== null && (
        <Link
          prefetch={false}
          href={`/exam-sim/statistics?profileId=${statsProfile}`}
          className="text-sm font-medium text-ac-text underline"
          data-testid="exam-history-statistics"
        >
          {t('exam.history.statistics')}
        </Link>
      )}
      {profilesQ.isError && (
        <Callout tone="warning">
          <p>{t('exam.history.profilesFailed')}</p>
          <Button variant="ghost" onClick={() => void profilesQ.refetch()}>
            {t('exam.common.retry')}
          </Button>
        </Callout>
      )}
      {madeNote && (
        <Callout tone={madeNote.ok ? 'accent' : 'warning'}>
          <p>{madeNote.text}</p>
          {madeNote.ok && (
            <Link href="/exam-sim/profiles" className="text-sm font-medium text-ac-text underline">
              {t('exam.profiles.fromAttempt.open')}
            </Link>
          )}
        </Callout>
      )}
      <ExamHistoryView
        data={q.data}
        t={t}
        locale={locale}
        actions={{
          onMakePaper: (id) => makePaper.mutate(id),
          makingId: makePaper.isPending ? (makePaper.variables ?? null) : null,
        }}
      />
    </div>
  )
}
