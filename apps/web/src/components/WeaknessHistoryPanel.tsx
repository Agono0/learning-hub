'use client'

/**
 * Weakness history on the weakness page (spec 46.06 MTC-605). One snapshot a day of the counts the
 * radar already shows, so the learner can see whether the leech count and the high-confidence misses
 * are falling or climbing. It reads and records only; no card, due date or review is changed here.
 *
 * The day is recorded once per visit at most, and only when today has no row yet: the route replaces
 * a same-day row, so a refresh cannot stack history. The day key is the UTC calendar day, the same
 * key the route files under (`dayOf` in the db repo).
 */
import React, { useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type Translator } from '@learning-hub/core/i18n/index'
import {
  type WeaknessMeasureTrend,
  type WeaknessSnapshotPoint,
  type WeaknessTrend,
} from '@learning-hub/core/weakness'
import { Button, Panel } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { formatCalendarDay } from '@/lib/app-locale'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure } from '@/lib/write-failure'
import '@/ui/lane-catalogs/subsets/src-components--a11-weakness-history'

/** One stored snapshot as the route returns it: the trend fields plus the counts it was taken with. */
export interface WeaknessSnapshotRow extends WeaknessSnapshotPoint {
  takenAt?: string
  totalCards: number
  leechThreshold: number
}

export interface WeaknessHistoryData {
  ok: boolean
  snapshots: WeaknessSnapshotRow[]
  trend: WeaknessTrend
}

const QUERY_KEY = ['curriculum', 'skills', 'weakness-history'] as const

/** UTC calendar day, the key a snapshot is filed under on the server. */
export function utcDay(at: Date = new Date()): string {
  return at.toISOString().slice(0, 10)
}

/** The signed change, with a real minus sign so a drop never reads as a rise. */
export function formatDelta(delta: number | null): string {
  if (delta === null) return '—'
  return delta > 0 ? `+${delta}` : delta < 0 ? `−${Math.abs(delta)}` : '0'
}

function directionKey(direction: WeaknessMeasureTrend['direction']): string {
  return `a11.weaknessHistory.${direction}`
}

function MeasureRow({
  id,
  label,
  measure,
  t,
}: {
  id: string
  label: string
  measure: WeaknessMeasureTrend
  t: Translator
}) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
      <span className="text-secondary">{label}</span>
      <span className="text-tertiary" data-testid={`weakness-history-${id}`}>
        <bdi dir="ltr">
          {measure.latest ?? '—'} ({formatDelta(measure.delta)})
        </bdi>{' '}
        {t.t(directionKey(measure.direction))}
      </span>
    </li>
  )
}

/** The panel body: what was recorded, when, and which way each count moved. */
export function WeaknessHistoryView({
  data,
  t,
  onCheck,
  checking = false,
}: {
  data: WeaknessHistoryData
  t: Translator
  onCheck?: () => void
  checking?: boolean
}) {
  const { trend } = data
  const threshold = data.snapshots[0]?.leechThreshold
  return (
    <Panel className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ac-text">{t.t('a11.weaknessHistory.title')}</h2>
        {onCheck ? (
          <Button onClick={onCheck} loading={checking}>
            {t.t('a11.weaknessHistory.checkToday')}
          </Button>
        ) : null}
      </div>
      <p className="text-xs text-faint">{t.t('a11.weaknessHistory.body')}</p>
      <p className="text-xs text-tertiary" data-testid="weakness-history-last">
        {t.t('a11.weaknessHistory.lastChecked')}:{' '}
        {trend.lastChecked
          ? formatCalendarDay(trend.lastChecked, t.locale)
          : t.t('a11.weaknessHistory.never')}
        {' · '}
        {t.t('a11.weaknessHistory.days', { count: trend.points })}
      </p>
      <ul className="space-y-1.5">
        <MeasureRow
          id="leeches"
          label={t.t('a11.weaknessHistory.leeches')}
          measure={trend.leechCount}
          t={t}
        />
        <MeasureRow
          id="overconfident"
          label={t.t('a11.weaknessHistory.overconfident')}
          measure={trend.overconfidentCards}
          t={t}
        />
      </ul>
      {trend.points < 2 ? (
        <p className="text-xs text-faint">{t.t('a11.weaknessHistory.needTwo')}</p>
      ) : null}
      {threshold === undefined ? null : (
        <p className="text-xs text-faint">{t.t('a11.weaknessHistory.threshold', { threshold })}</p>
      )}
    </Panel>
  )
}

export function WeaknessHistoryPanel({ locale }: { locale?: string }) {
  const storedLocale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale ?? storedLocale)
  const queryClient = useQueryClient()
  const { data, isError, refetch } = useQuery<WeaknessHistoryData>({
    queryKey: QUERY_KEY,
    queryFn: () => apiGet('/api/curriculum/skills/weakness-history'),
  })
  const record = useMutation({
    onError: (err) => reportWriteFailure(err, 'that weakness history'),
    mutationFn: () => apiSend('/api/curriculum/skills/weakness-history', 'POST', {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
  })
  const recordNow = record.mutate
  const askedRef = useRef(false)

  // One ask per visit: today's row is missing, so record it. The route replaces a same-day row, so a
  // second ask in the same visit would only repeat work.
  useEffect(() => {
    if (askedRef.current || !data) return
    if (data.trend.lastChecked === utcDay()) return
    askedRef.current = true
    recordNow()
  }, [data, recordNow])

  if (isError) {
    return (
      <Panel className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-danger-text">
            {t.t('a11.weaknessHistory.failed')}
          </p>
          <Button variant="ghost" className="text-xs" onClick={() => void refetch()}>
            {t.t('a11.weaknessHistory.retry')}
          </Button>
        </div>
      </Panel>
    )
  }
  if (!data) return null
  return (
    <WeaknessHistoryView
      data={data}
      t={t}
      onCheck={() => recordNow()}
      checking={record.isPending}
    />
  )
}
