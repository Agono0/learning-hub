'use client'

/**
 * Metrics (S3-30) — per-day records, aggregates, hand-rolled SVG charts and
 * the activity heatmap, over REAL data already served by landed handlers:
 *
 * - tracked time: `GET /api/tasks-time?from&to` (S3-18 session log) folded
 *   into per-day records by the core `metricDaysFromSessions`;
 * - reviews: `GET /api/analytics`'s `heatmap` payload (daily review counts,
 *   core `heatmapData` — reused, not duplicated).
 *
 * The charts are hand-rolled SVG (analytics-page pattern: viewBox +
 * `var(--hub-border)`/`var(--ac-strong)` tokens) — no chart lib. Geometry
 * lives in pure core (`buildLinePoints`, `buildActivityHeatmap`, S3-89) and
 * is unit-tested there; this page only maps tokens to shades.
 *
 * Honest empty states per series; SSR renders the pending shell (ranges +
 * `today` are client-only, hydration-safe). When S3-19's metrics handler
 * lands it can feed additional series — the record shape already fits.
 */
import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, BarChart3 } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { readerDayKeyOffset } from '@/lib/reader-day'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge, EmptyState, PageHeader } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { EvaluationSheet } from '@/components/tasks/EvaluationSheet'
import { ImpactStars } from '@/components/tasks/ImpactStars'
import { LazyChart } from '@/components/tasks/LazyChart'
import { FocusMetricsSection } from '@/components/metrics/FocusMetricsSection'
import {
  aggregateMetricDays,
  buildActivityHeatmap,
  buildLinePoints,
  metricDaysFromSessions,
  type MetricDay,
} from '@learning-hub/core/metrics'
import { MotionSurface } from '@/motion'

/** One review-count point from /api/analytics's heatmap payload. */
interface ReviewPoint {
  date: string
  count: number
}

/** How many weeks the heatmap window covers. */
const HEATMAP_WEEKS = 12

/** How many days the line-chart window covers. */
const LINE_DAYS = 30

/** Heat level → fill token (calm indigo ramp, no reds). */
const HEAT_FILL = [
  'var(--heat-0)',
  'var(--ac-soft)',
  'var(--ac-soft)',
  'var(--ac-strong)',
  'var(--ac-strong)',
] as const

/** A catalog lookup: the translator's `t`, without depending on the React hook's type. */
type Translate = (key: string, params?: Record<string, string | number>) => string

/** Calm duration text for the tracked-time series. */
function formatMs(ms: number, t: Translate): string {
  const minutes = Math.round(ms / 60_000)
  // Zero is the minutes key's own zero plural form, so no second key carries a literal 0.
  if (minutes <= 0) return t('s4.el.metrics.duration.minutes', { count: 0 })
  if (minutes < 60) return t('s4.el.metrics.duration.minutes', { count: minutes })
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0
    ? t('s4.el.metrics.duration.hours', { count: h })
    : t('s4.el.metrics.duration.hoursMinutes', { hours: h, minutes: m })
}

/** A hand-rolled SVG line chart (viewBox space; tokens, no chart lib). */
function LineChart({
  points,
  height,
  label,
}: {
  points: Array<{ x: number; y: number }>
  height: number
  label: string
}) {
  const width = 320
  if (points.length === 0) return null
  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ')
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-32 w-full select-none"
      role="img"
      aria-label={label}
    >
      <line
        x1="8"
        y1={height - 8}
        x2={width - 8}
        y2={height - 8}
        stroke="var(--hub-border)"
        strokeWidth="1"
      />
      <path d={path} fill="none" stroke="var(--ac-strong)" strokeWidth="2" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="2" fill="var(--ac-strong)" />
      ))}
    </svg>
  )
}

/** Aggregate stat block (honest zeros when the series is empty). */
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
      <p className="text-xs text-tertiary">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-strong">{value}</p>
    </div>
  )
}

export default function MetricsPage() {
  const { t } = useAppTranslator()
  const [today, setToday] = useState('')
  const [rangeStart, setRangeStart] = useState('')
  const [tzOffset, setTzOffset] = useState(0)

  useEffect(() => {
    setToday(readerDayKeyOffset(0))
    setRangeStart(readerDayKeyOffset(-HEATMAP_WEEKS * 7))
    setTzOffset(new Date().getTimezoneOffset())
  }, [])

  const sessions = useQuery<{ logs: Array<{ day: string; sessionMs: number }> }>({
    queryKey: ['tasks-time', 'metrics', rangeStart, today],
    queryFn: () =>
      apiGet<{ logs: Array<{ day: string; sessionMs: number }> }>('/api/tasks-time', {
        from: rangeStart,
        to: today,
      }),
    enabled: rangeStart !== '' && today !== '',
  })

  const qc = useQueryClient()
  const metricDaysQ = useQuery<{ days: Array<{ day: string; impact: number | null }> }>({
    queryKey: ['tasks-metrics', 'strip', rangeStart, today],
    queryFn: () =>
      apiGet<{ days: Array<{ day: string; impact: number | null }> }>('/api/tasks-metrics', {
        from: rangeStart,
        to: today,
      }),
    enabled: rangeStart !== '' && today !== '',
  })
  const metricDayRows = metricDaysQ.data?.days

  const reviews = useQuery<{ heatmap: ReviewPoint[] }>({
    queryKey: ['analytics-heatmap', tzOffset],
    queryFn: () => apiGet<{ heatmap: ReviewPoint[] }>('/api/analytics', { tzOffset }),
    enabled: today !== '',
  })

  /** Tracked minutes per day (ms values) within the window. */
  const trackedDays: MetricDay[] = useMemo(() => {
    if (!sessions.data || today === '') return []
    return metricDaysFromSessions(sessions.data.logs).filter(
      (d) => d.day >= rangeStart && d.day <= today,
    )
  }, [sessions.data, rangeStart, today])

  /** Review counts per day within the window. */
  const reviewDays: MetricDay[] = useMemo(() => {
    if (!reviews.data || today === '') return []
    return (reviews.data.heatmap ?? [])
      .map((p) => ({ day: p.date.slice(0, 10), value: p.count }))
      .filter((d) => d.day >= rangeStart && d.day <= today)
  }, [reviews.data, rangeStart, today])

  const lineWindow = useMemo(() => {
    const start = readerDayKeyOffset(-(LINE_DAYS - 1))
    return {
      start,
      tracked: trackedDays.filter((d) => d.day >= start),
      reviews: reviewDays.filter((d) => d.day >= start),
    }
  }, [trackedDays, reviewDays])

  const trackedAgg = useMemo(() => aggregateMetricDays(trackedDays), [trackedDays])
  const reviewAgg = useMemo(() => aggregateMetricDays(reviewDays), [reviewDays])
  const trackedPoints = useMemo(
    () => buildLinePoints(lineWindow.tracked, { width: 320, height: 128, padX: 8, padY: 8 }),
    [lineWindow],
  )
  const reviewPoints = useMemo(
    () => buildLinePoints(lineWindow.reviews, { width: 320, height: 128, padX: 8, padY: 8 }),
    [lineWindow],
  )
  const heatmap = useMemo(
    () => (today === '' ? null : buildActivityHeatmap(trackedDays, HEATMAP_WEEKS, today)),
    [trackedDays, today],
  )
  const reviewHeatmap = useMemo(
    () => (today === '' ? null : buildActivityHeatmap(reviewDays, HEATMAP_WEEKS, today)),
    [reviewDays, today],
  )

  const loading = (sessions.isLoading || reviews.isLoading) && today !== ''

  return (
    <div className="space-y-6">
      <MotionSurface id="metrics.page">
        <PageHeader
          icon={<Activity className="h-6 w-6 text-indigo-400" />}
          title={t('s4.page.metrics.title')}
          subtitle={t('s4.page.metrics.subtitle')}
        />
      </MotionSurface>

      {loading ? <p className="text-sm text-tertiary">{t('s4.el.metrics.loading')}</p> : null}

      {/* A failed load is not a quiet week: the empty states below would say "no tracked
          time yet" about data we never received. */}
      {sessions.isError || reviews.isError || metricDaysQ.isError ? (
        <LoadFailure
          error={sessions.error ?? reviews.error ?? metricDaysQ.error}
          what="failure.what.metrics"
          onRetry={() => {
            void sessions.refetch()
            void reviews.refetch()
            void metricDaysQ.refetch()
          }}
        />
      ) : null}

      {/* Focus session metrics (AMB-902/903) */}
      <MotionSurface id="metrics.page">
        <FocusMetricsSection />
      </MotionSurface>

      {/* Tracked time series (S3-18 time log) */}
      <MotionSurface id="metrics.page">
        <section className="panel space-y-4" aria-label={t('s4.el.metrics.tracked.aria')}>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
              <BarChart3 className="h-4 w-4" aria-hidden /> {t('s4.el.metrics.tracked.title')}
            </h2>
            <Badge tone="neutral">
              {t('s4.el.metrics.window.weeks', { count: HEATMAP_WEEKS })}
            </Badge>
          </div>
          {trackedDays.length === 0 ? (
            <EmptyState
              icon={<BarChart3 className="h-8 w-8" aria-hidden />}
              title={t('s4.el.metrics.tracked.emptyTitle')}
            >
              {t('s4.el.metrics.tracked.emptyBody')}
            </EmptyState>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label={t('s4.el.metrics.stat.total')} value={formatMs(trackedAgg.total, t)} />
                <Stat
                  label={t('s4.el.metrics.stat.activeDays')}
                  value={t('s4.el.metrics.value', { value: trackedAgg.activeDays })}
                />
                <Stat
                  label={t('s4.el.metrics.stat.avgPerDay')}
                  value={formatMs(trackedAgg.avgPerActiveDay, t)}
                />
                <Stat
                  label={t('s4.el.metrics.stat.bestDay')}
                  value={trackedAgg.maxDay ? formatMs(trackedAgg.maxDay.value, t) : '—'}
                />
              </div>
              <div>
                <h3 className="mb-1 text-xs font-semibold text-secondary">
                  {t('s4.el.metrics.tracked.dailyTitle', { count: LINE_DAYS })}
                </h3>
                {/* S3-96: the tracked-time chart is the heavy SVG on this page, so it renders when
                    the reader asks for it rather than on first paint. #5660 found LazyChart with
                    nothing mounting it. */}
                <LazyChart
                  label={t('s4.el.metrics.tracked.dailyTitle', { count: LINE_DAYS })}
                  ready={trackedPoints.length > 0}
                >
                  <LineChart
                    points={trackedPoints}
                    height={128}
                    label={t('s4.el.metrics.lineChart')}
                  />
                </LazyChart>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-semibold text-secondary">
                  {t('s4.el.metrics.tracked.heatmap')}
                </h3>
                {heatmap && heatmap.max > 0 ? (
                  <div className="scroll-x">
                    <svg
                      viewBox={`0 0 ${heatmap.columns * 16} 112`}
                      className="h-28 w-full min-w-[480px] select-none"
                      role="img"
                      aria-label={t('s4.el.metrics.tracked.heatmapAria')}
                    >
                      {heatmap.cells.map((cell) => (
                        <rect
                          key={cell.day}
                          x={cell.column * 16 + 2}
                          y={cell.row * 16 + 2}
                          width="12"
                          height="12"
                          rx="3"
                          fill={HEAT_FILL[cell.level]}
                        >
                          <title>
                            {t('s4.el.metrics.tracked.cell', {
                              day: cell.day,
                              value: formatMs(cell.value, t),
                            })}
                          </title>
                        </rect>
                      ))}
                    </svg>
                  </div>
                ) : (
                  <p className="text-xs text-tertiary">{t('s4.el.metrics.tracked.windowEmpty')}</p>
                )}
                <p className="mt-2 text-xs text-tertiary">
                  {t('s4.el.metrics.streak', {
                    current: trackedAgg.currentStreak,
                    longest: trackedAgg.longestStreak,
                  })}
                </p>
              </div>
            </>
          )}
        </section>
      </MotionSurface>

      {/* Review volume series (analytics payload, reused) */}
      <MotionSurface id="metrics.page">
        <section className="panel space-y-4" aria-label={t('s4.el.metrics.reviews.aria')}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-strong">
              {t('s4.el.metrics.reviews.title')}
            </h2>
            <Badge tone="neutral">
              {t('s4.el.metrics.window.weeks', { count: HEATMAP_WEEKS })}
            </Badge>
          </div>
          {reviewDays.length === 0 ? (
            <EmptyState
              icon={<Activity className="h-8 w-8" aria-hidden />}
              title={t('s4.el.metrics.reviews.emptyTitle')}
            >
              {t('s4.el.metrics.reviews.emptyBody')}
            </EmptyState>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat
                  label={t('s4.el.metrics.stat.total')}
                  value={t('s4.el.metrics.value', { value: reviewAgg.total })}
                />
                <Stat
                  label={t('s4.el.metrics.stat.activeDays')}
                  value={t('s4.el.metrics.value', { value: reviewAgg.activeDays })}
                />
                <Stat
                  label={t('s4.el.metrics.stat.avgPerDay')}
                  value={t('s4.el.metrics.value', { value: Math.round(reviewAgg.avgPerActiveDay) })}
                />
                <Stat
                  label={t('s4.el.metrics.stat.bestDay')}
                  value={
                    reviewAgg.maxDay
                      ? t('s4.el.metrics.value', { value: reviewAgg.maxDay.value })
                      : '—'
                  }
                />
              </div>
              <div>
                <h3 className="mb-1 text-xs font-semibold text-secondary">
                  {t('s4.el.metrics.reviews.dailyTitle', { count: LINE_DAYS })}
                </h3>
                <LineChart
                  points={reviewPoints}
                  height={128}
                  label={t('s4.el.metrics.lineChart')}
                />
              </div>
              {reviewHeatmap && reviewHeatmap.max > 0 ? (
                <div>
                  <h3 className="mb-2 text-xs font-semibold text-secondary">
                    {t('s4.el.metrics.reviews.heatmap')}
                  </h3>
                  <div className="scroll-x">
                    <svg
                      viewBox={`0 0 ${reviewHeatmap.columns * 16} 112`}
                      className="h-28 w-full min-w-[480px] select-none"
                      role="img"
                      aria-label={t('s4.el.metrics.reviews.heatmapAria')}
                    >
                      {reviewHeatmap.cells.map((cell) => (
                        <rect
                          key={cell.day}
                          x={cell.column * 16 + 2}
                          y={cell.row * 16 + 2}
                          width="12"
                          height="12"
                          rx="3"
                          fill={HEAT_FILL[cell.level]}
                        >
                          <title>
                            {t('s4.el.metrics.reviews.cell', {
                              day: cell.day,
                              count: cell.value,
                            })}
                          </title>
                        </rect>
                      ))}
                    </svg>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </section>

        {/* S3-96: the evaluation sheet for today + the impact-star strip
            across the chart window (writes ride POST /api/tasks-metrics). */}
        <section className="panel space-y-4" aria-label={t('s4.el.metrics.evaluation.aria')}>
          <h2 className="text-sm font-semibold text-strong">
            {t('s4.el.metrics.evaluation.title')}
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            {(metricDayRows ?? []).slice(-7).map((row) => (
              <span key={row.day} className="flex items-center gap-1.5 text-xs text-tertiary">
                {row.day.slice(5)}
                <ImpactStars impact={row.impact} />
              </span>
            ))}
            {(metricDayRows ?? []).length === 0 && !metricDaysQ.isError && (
              <span className="text-xs text-tertiary">{t('s4.el.metrics.evaluation.hint')}</span>
            )}
          </div>
          {today !== '' && (
            <EvaluationSheet
              day={today}
              onSaved={() => void qc.invalidateQueries({ queryKey: ['tasks-metrics'] })}
            />
          )}
        </section>
        {/* PLN-242: the streak day by day, on its own screen. */}
        <section className="panel space-y-2" aria-label={t('s4.el.metrics.consistency.aria')}>
          <h2 className="text-sm font-semibold text-strong">
            {t('s4.el.metrics.consistency.title')}
          </h2>
          <p className="text-xs text-tertiary">{t('s4.el.metrics.consistency.body')}</p>
          <Link href="/consistency" className="btn-ghost w-fit">
            {t('s4.el.metrics.consistency.open')}
          </Link>
        </section>
      </MotionSurface>
    </div>
  )
}
