'use client'

import React from 'react'

import { useQuery } from '@tanstack/react-query'
import { BarChart3, Route, Target } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { InsightsSection } from '@/components/InsightsSection'
import { Button, Callout, PageHeader, Skeleton } from '@/ui'
import { staggerDelay } from '@/lib/motion'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

/** Response of GET /api/review/stats (append-only revlog aggregates). */
interface ReviewStatsResponse {
  trueRetention: { total: number; retained: number; retention_pct: number | null }
  today: { day: string; reviews: number; correct: number; avgTimeMs: number | null }
  forecast: { date: string; count: number }[]
}

/** Today's review activity — the only UI consumer of /api/review/stats (F-08①). */
function TodayStatsPanel() {
  const { t } = useAppTranslator()
  const q = useQuery({
    queryKey: ['review-stats'],
    queryFn: () => apiGet<ReviewStatsResponse>('/api/review/stats'),
  })
  const today = q.data?.today
  const correctPct =
    today && today.reviews > 0 ? Math.round((today.correct / today.reviews) * 100) : null
  return (
    <div className="panel grid grid-cols-3 gap-3 text-center">
      <div>
        <p className="text-2xl font-bold tabular-nums">{today?.reviews ?? '…'}</p>
        <p className="text-xs text-tertiary">{t('s4.el.analytics.today.reviews')}</p>
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums text-status-success-text">
          {correctPct ?? '—'}
        </p>
        <p className="text-xs text-tertiary">{t('s4.el.analytics.today.correctPct')}</p>
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums">
          {today?.avgTimeMs != null
            ? t('s4.el.analytics.unit.seconds', { n: Math.round(today.avgTimeMs / 100) / 10 })
            : '—'}
        </p>
        <p className="text-xs text-tertiary">{t('s4.el.analytics.today.avg')}</p>
      </div>
      {today && today.reviews === 0 && (
        <p className="col-span-3 text-xs text-tertiary">{t('s4.el.analytics.today.empty')}</p>
      )}
    </div>
  )
}

interface AnalyticsResponse {
  forecast: { date: string; count: number }[]
  calibration: { bucket: string; predicted: number | null; actual: number | null; n: number }[]
  calibrationMetrics?: {
    brierScore: number | null
    meanPredicted: number | null
    meanActual: number | null
    bias: number | null
    status: 'well-calibrated' | 'overconfident' | 'underconfident' | 'insufficient-data'
    interpretation: string
  }
  calibrationNote: string | null
  calibrationTrainer: {
    overconfidentTotal: number
    reviewedCards: number
    cards: {
      cardId: number
      deckId: number | null
      preview: string | null
      overconfident: number
    }[]
  }
  heatmap: { date: string; count: number }[]
  timeOfDay: { hour: number; total: number; correct: number; rate: number | null }[]
  hourAccuracy: { hour: number; reviews: number; correctPct: number | null }[]
  learningScore: { score: number; components: { retention: number; focus: number; volume: number } }
  focusLeakTrend: { date: string; leaks: number; sessions: number; avgPerSession: number | null }[]
  trueRetention: { retentionPct: number | null; totalReviews: number }
  week: { start: string; reviews: number; focusMinutes: number }
}

function pct(x: number | null): string {
  return x == null ? '—' : `${Math.round(x * 100)}%`
}

type T = ReturnType<typeof useAppTranslator>['t']

/** Per-bucket tooltip: honest label for empty hours, sparse hours and real rates. */
function hourTitle(t: T, h: { hour: number; reviews: number; correctPct: number | null }): string {
  if (h.reviews === 0) return t('s4.el.analytics.hour.none', { hour: h.hour })
  if (h.correctPct == null)
    return t('s4.el.analytics.hour.sparse', { hour: h.hour, count: h.reviews })
  return t('s4.el.analytics.hour.rate', { hour: h.hour, pct: h.correctPct, count: h.reviews })
}

/**
 * One calm sentence naming the best and worst recall window. Only hours with
 * ≥10 reviews (correctPct != null) compete — small samples stay out, mirroring
 * the insights engine's "hint, not a finding" rule. First hour wins ties.
 */
function bestHoursSentence(t: T, hours: { hour: number; correctPct: number | null }[]): string {
  const eligible = hours.filter(
    (h): h is { hour: number; correctPct: number } => h.correctPct != null,
  )
  if (eligible.length === 0) {
    return t('s4.el.analytics.bestHours.insufficient')
  }
  const fmt = (h: number) => `${String(h).padStart(2, '0')}:00`
  const win = (h: number) => `${fmt(h)}–${fmt((h + 1) % 24)}`
  const best = eligible.reduce((a, b) => (b.correctPct > a.correctPct ? b : a))
  const worst = eligible.reduce((a, b) => (b.correctPct < a.correctPct ? b : a))
  if (best.hour === worst.hour) {
    return t('s4.el.analytics.bestHours.single', { window: win(best.hour), pct: best.correctPct })
  }
  if (best.correctPct === worst.correctPct) {
    return t('s4.el.analytics.bestHours.steady', { pct: best.correctPct })
  }
  return t('s4.el.analytics.bestHours.spread', {
    bestWindow: win(best.hour),
    bestPct: best.correctPct,
    worstWindow: win(worst.hour),
    worstPct: worst.correctPct,
  })
}

/**
 * GSAP moment for this page: the week's headline learning score counts up to
 * its final value. SSR and reduced-motion render the final number (the hook
 * only rewrites textContent client-side when motionOK()).
 */
function CountUp({ value }: { value: number }) {
  const ref = useGsapCountUp(value)
  return <span ref={ref}>{value}</span>
}

export default function AnalyticsPage() {
  const { t } = useAppTranslator()
  const q = useQuery({
    queryKey: ['analytics'],
    queryFn: () =>
      apiGet<AnalyticsResponse>(`/api/analytics?tzOffset=${new Date().getTimezoneOffset()}`),
  })
  const d = q.data

  if (q.isError) {
    return (
      <div className="space-y-4">
        <PageHeader
          icon={<Route className="h-6 w-6 text-indigo-400" />}
          title={t('s4.el.analytics.title')}
          subtitle={t('s4.el.analytics.subtitle')}
        />
        <Callout tone="danger" title={t('s4.el.analytics.loadError.title')}>
          <div className="mt-1 flex items-center gap-3">
            <span>{(q.error as Error).message}</span>
            <Button variant="secondary" onClick={() => void q.refetch()}>
              {t('s4.el.shared.loadFailure.tryAgain')}
            </Button>
          </div>
        </Callout>
      </div>
    )
  }

  if (!d) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label={t('s4.el.analytics.loading')}>
        <PageHeader
          icon={<Route className="h-6 w-6 text-indigo-400" />}
          title={t('s4.el.analytics.title')}
          subtitle={t('s4.el.analytics.subtitle')}
        />
        <Skeleton className="h-20 w-full" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  const forecastMax = Math.max(1, ...(d?.forecast ?? []).map((f) => f.count))
  const heatMax = Math.max(1, ...(d?.heatmap ?? []).map((h) => h.count))
  const leakMax = Math.max(1, ...(d?.focusLeakTrend ?? []).map((l) => l.leaks))
  const score = d?.learningScore.score ?? 0

  return (
    // Long page: the header rises in on mount (ClayIn, first beat) and each
    // section below reveals on scroll (Reveal, once — `useInView`, transform/
    // opacity only, gated by `motionOK`). SSR renders the final state; the
    // animations are client-only, so hydration output is unchanged. The error
    // callout and loading skeletons above stay instant — never animated.
    <div className="space-y-4">
      <MotionSurface id="analytics.page">
        <PageHeader
          icon={<Route className="h-6 w-6 text-indigo-400" />}
          title={t('s4.el.analytics.title')}
          subtitle={t('s4.el.analytics.subtitle')}
        />
      </MotionSurface>

      <MotionSurface id="analytics.page" when="view" delayS={staggerDelay(1)}>
        <InsightsSection />
      </MotionSurface>

      {/* today's counts — /api/review/stats (F-08①) */}
      <MotionSurface id="analytics.page" when="view" delayS={staggerDelay(2)}>
        <TodayStatsPanel />
      </MotionSurface>

      {/* true retention + learning score */}
      <MotionSurface id="analytics.page" when="view" className="grid gap-4 sm:grid-cols-2">
        <div className="panel space-y-1 text-center">
          <p className="label">{t('s4.el.analytics.retention.label')}</p>
          <p className="text-5xl font-bold tabular-nums text-status-success-text">
            {d?.trueRetention.retentionPct != null ? `${d.trueRetention.retentionPct}%` : '—'}
          </p>
          <p className="text-xs text-tertiary">
            {t('s4.el.analytics.retention.footnote', { count: d?.trueRetention.totalReviews ?? 0 })}
          </p>
        </div>
        <div className="panel flex items-center gap-5">
          <div
            className="grid h-28 w-28 shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(var(--ac-strong) ${Math.round(score * 3.6)}deg, var(--hub-border) 0deg)`,
            }}
          >
            <div className="grid h-20 w-20 place-items-center rounded-full bg-neutral-50 text-2xl font-bold tabular-nums dark:bg-(--hub-sunken)">
              <CountUp value={d?.learningScore.score ?? 0} />
            </div>
          </div>
          <div className="min-w-0 flex-1 space-y-1.5 text-xs">
            <p className="label">{t('s4.el.analytics.score.label')}</p>
            {[
              {
                k: t('s4.el.analytics.score.retention'),
                v: d?.learningScore.components.retention ?? 0,
              },
              { k: t('s4.el.analytics.score.focus'), v: d?.learningScore.components.focus ?? 0 },
              { k: t('s4.el.analytics.score.volume'), v: d?.learningScore.components.volume ?? 0 },
            ].map((c) => (
              <div key={c.k} className="flex items-center gap-2">
                <span className="w-24 shrink-0 text-tertiary">{c.k}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-(--hub-border)">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${Math.round(c.v)}%` }}
                  />
                </div>
                <span className="w-8 text-end tabular-nums text-faint">{Math.round(c.v)}</span>
              </div>
            ))}
          </div>
        </div>
      </MotionSurface>

      {/* forecast histogram */}
      <MotionSurface id="analytics.page" when="view" className="panel space-y-2">
        <p className="label flex items-center gap-2">
          <BarChart3 className="h-3.5 w-3.5" /> {t('s4.el.analytics.forecast.label')}
        </p>
        <div className="flex h-28 items-end gap-px">
          {(d?.forecast ?? []).map((f) => (
            <div key={f.date} className="group relative flex-1" title={`${f.date}: ${f.count}`}>
              <div
                className={`w-full rounded-t-sm ${f.date === 'later' ? 'bg-neutral-500' : 'bg-indigo-500'}`}
                style={{
                  height: `${(f.count / forecastMax) * 100}%`,
                  minHeight: f.count > 0 ? 2 : 0,
                }}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-tertiary">
          <span>{t('s4.el.analytics.forecast.axisToday')}</span>
          <span>{t('s4.el.analytics.forecast.axisDays', { count: 15 })}</span>
          <span>
            {d?.forecast.length === 31
              ? t('s4.el.analytics.forecast.axisLater')
              : t('s4.el.analytics.forecast.axisDays', { count: 30 })}
          </span>
        </div>
      </MotionSurface>

      {/* heatmap */}
      <MotionSurface id="analytics.page" when="view" className="panel space-y-2">
        <p className="label">{t('s4.el.analytics.heatmap.label')}</p>
        <div className="flex flex-wrap gap-1">
          {(d?.heatmap ?? []).map((h) => (
            <span
              key={h.date}
              title={t('s4.el.analytics.heatmap.cell', { date: h.date, count: h.count })}
              className="h-5 w-5 rounded-[3px]"
              style={{
                backgroundColor: `color-mix(in oklab, var(--ac-strong) ${Math.round((0.15 + 0.85 * (h.count / heatMax)) * 100)}%, transparent)`,
              }}
            />
          ))}
          {(d?.heatmap.length ?? 0) === 0 && (
            <p className="text-sm text-tertiary">{t('s4.el.analytics.heatmap.empty')}</p>
          )}
        </div>
      </MotionSurface>

      {/* calibration */}
      <MotionSurface id="analytics.page" when="view" className="panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="label font-bold text-strong">{t('s4.el.analytics.calibration.title')}</p>
            <p className="text-xs text-tertiary">{t('s4.el.analytics.calibration.subtitle')}</p>
          </div>
          {d?.calibrationMetrics?.brierScore != null && (
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-neutral-100 px-2.5 py-1 dark:bg-(--hub-panel-2) text-xs font-semibold text-body">
                {t('s4.el.analytics.calibration.brier')}{' '}
                <strong className="text-ac-text dark:text-indigo-300">
                  {d.calibrationMetrics.brierScore}
                </strong>
              </span>
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  d.calibrationMetrics.status === 'well-calibrated'
                    ? 'bg-emerald-500/15 text-status-success-text border border-emerald-500/40'
                    : d.calibrationMetrics.status === 'overconfident'
                      ? 'bg-rose-500/15 text-danger-text border border-rose-500/40'
                      : 'bg-indigo-500/15 text-ac-text dark:text-indigo-300 border border-indigo-500/40'
                }`}
              >
                {d.calibrationMetrics.bias != null
                  ? t('s4.el.analytics.calibration.bias', {
                      bias: `${d.calibrationMetrics.bias > 0 ? '+' : ''}${Math.round(d.calibrationMetrics.bias * 100)}`,
                    })
                  : d.calibrationMetrics.status}
              </span>
            </div>
          )}
        </div>

        {d?.calibrationMetrics?.interpretation && (
          <p className="text-xs text-faint border-s-2 border-indigo-500/60 ps-2.5">
            {d.calibrationMetrics.interpretation}
          </p>
        )}

        {/* Visual Reliability Diagram (SVG: Expected vs Empirical Accuracy) */}
        {d && d.calibration.some((c) => c.actual != null) && (
          <div className="rounded-xl border border-(--glass-border) bg-white p-4 space-y-2 dark:bg-(--hub-panel)">
            <div className="flex items-center justify-between text-xs text-faint">
              <span>{t('s4.el.analytics.calibration.curve')}</span>
              <span className="text-xs text-tertiary">{t('s4.el.analytics.calibration.axes')}</span>
            </div>
            <div className="h-40 w-full flex items-center justify-center">
              <svg
                viewBox="0 0 240 140"
                className="h-full w-full max-w-md overflow-visible select-none"
              >
                {/* Grid lines */}
                <line
                  x1="30"
                  y1="120"
                  x2="220"
                  y2="120"
                  stroke="var(--hub-border)"
                  strokeWidth="1"
                />
                <line x1="30" y1="20" x2="30" y2="120" stroke="var(--hub-border)" strokeWidth="1" />
                {/* 45 degree perfect calibration line */}
                <line
                  x1="30"
                  y1="120"
                  x2="220"
                  y2="20"
                  stroke="var(--text-faint)"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />

                {/* Plot points from calibration buckets */}
                {d.calibration.map((c) => {
                  if (c.actual == null || c.predicted == null) return null
                  // Map predicted [0.5..1.0] -> x [30..220]
                  const x = 30 + ((c.predicted - 0.5) / 0.5) * 190
                  // Map actual [0.5..1.0] -> y [120..20]
                  const y = 120 - Math.max(0, Math.min(1, (c.actual - 0.5) / 0.5)) * 100
                  return (
                    <g key={c.bucket} className="cursor-pointer group">
                      <circle
                        cx={x}
                        cy={y}
                        r="4"
                        fill="var(--ac-strong)"
                        stroke="var(--hub-border)"
                        strokeWidth="1.5"
                      />
                      <text
                        x={x}
                        y={y - 7}
                        textAnchor="middle"
                        fill="var(--ac-text)"
                        fontSize="8"
                        className="font-mono"
                      >
                        {Math.round(c.actual * 100)}%
                      </text>
                    </g>
                  )
                })}
                {/* Axes labels */}
                <text x="30" y="132" fill="var(--text-faint)" fontSize="8">
                  50%
                </text>
                <text x="210" y="132" fill="var(--text-faint)" fontSize="8">
                  100%
                </text>
                <text x="12" y="24" fill="var(--text-faint)" fontSize="8">
                  100%
                </text>
                <text x="16" y="120" fill="var(--text-faint)" fontSize="8">
                  50%
                </text>
              </svg>
            </div>
          </div>
        )}

        {d?.calibrationNote && (
          <p className="text-xs text-status-warning-text">{d.calibrationNote}</p>
        )}
        <table className="w-full text-start text-xs">
          <thead className="text-tertiary">
            <tr>
              <th className="py-1 pe-3">{t('s4.el.analytics.calibration.th.predicted')}</th>
              <th className="py-1 pe-3">{t('s4.el.analytics.calibration.th.actual')}</th>
              <th className="py-1 pe-3">{t('s4.el.analytics.calibration.th.n')}</th>
              <th className="py-1">{t('s4.el.analytics.calibration.th.read')}</th>
            </tr>
          </thead>
          <tbody className="text-secondary">
            {(d?.calibration ?? []).map((c) => (
              <tr key={c.bucket} className="border-t border-neutral-200 dark:border-(--hub-border)">
                <td className="py-1.5 pe-3 tabular-nums">{c.bucket}</td>
                <td className="py-1.5 pe-3 tabular-nums">{pct(c.actual)}</td>
                <td className="py-1.5 pe-3 tabular-nums">{c.n}</td>
                <td className="py-1 text-tertiary">
                  {c.n === 0
                    ? t('s4.el.analytics.calibration.read.noData')
                    : c.actual != null && c.predicted != null && c.actual + 0.05 >= c.predicted
                      ? t('s4.el.analytics.calibration.read.calibrated')
                      : t('s4.el.analytics.calibration.read.overconfident')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </MotionSurface>

      {/* calibration trainer — the confident-wrong drill list */}
      <MotionSurface id="analytics.page" when="view" className="panel space-y-2">
        <p className="label">{t('s4.el.analytics.trainer.label')}</p>
        {d && d.calibrationTrainer.cards.length > 0 ? (
          <>
            <p className="text-xs text-tertiary">
              {t('s4.el.analytics.trainer.summary', {
                count: d.calibrationTrainer.overconfidentTotal,
              })}
            </p>
            <ul className="space-y-1 text-sm">
              {d.calibrationTrainer.cards.map((c) => (
                <li key={c.cardId} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate">{c.preview}</span>
                  <span className="shrink-0 text-xs text-status-warning-text">
                    ×{c.overconfident}
                  </span>
                </li>
              ))}
            </ul>
            <a href="/review" className="btn-ghost w-fit">
              <Target className="h-4 w-4" /> {t('s4.el.analytics.trainer.drill')}
            </a>
          </>
        ) : (
          <p className="text-xs text-tertiary">
            {d && d.calibrationTrainer.reviewedCards > 0
              ? t('s4.el.analytics.trainer.healthy')
              : t('s4.el.analytics.trainer.empty')}
          </p>
        )}
      </MotionSurface>

      {/* time of day */}
      <MotionSurface id="analytics.page" when="view" className="panel space-y-2">
        <p className="label">{t('s4.el.analytics.timeOfDay.label')}</p>
        <div className="flex h-24 items-end gap-px">
          {(d?.timeOfDay ?? []).map((h) => (
            <div
              key={h.hour}
              className="group relative flex-1"
              title={t('s4.el.analytics.timeOfDay.cell', {
                hour: h.hour,
                count: h.total,
                pct: pct(h.rate),
              })}
            >
              <div
                className={`w-full rounded-t-sm ${h.rate != null && h.rate >= 0.9 ? 'bg-emerald-500' : h.rate == null ? 'bg-neutral-700' : 'bg-indigo-500'}`}
                style={{ height: `${h.rate == null ? 4 : Math.max(6, h.rate * 100)}%` }}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-tertiary">
          <span>00h</span>
          <span>06h</span>
          <span>12h</span>
          <span>18h</span>
          <span>23h</span>
        </div>
        <p className="text-xs text-tertiary">{t('s4.el.analytics.timeOfDay.legend')}</p>
      </MotionSurface>

      {/* your best hours — hour-of-day recall accuracy (chronotype) */}
      <MotionSurface id="analytics.page" when="view" className="panel space-y-2">
        <p className="label">{t('s4.el.analytics.bestHours.label')}</p>
        <div className="flex h-24 items-end gap-px">
          {(d?.hourAccuracy ?? []).map((h) => (
            <div key={h.hour} className="group relative flex-1" title={hourTitle(t, h)}>
              <div
                className={`w-full rounded-t-sm ${h.correctPct == null ? 'bg-neutral-700' : 'bg-indigo-500'}`}
                style={{ height: h.correctPct == null ? 3 : `${Math.max(6, h.correctPct)}%` }}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-tertiary">
          <span>00h</span>
          <span>06h</span>
          <span>12h</span>
          <span>18h</span>
          <span>23h</span>
        </div>
        <p className="text-xs text-tertiary">{bestHoursSentence(t, d?.hourAccuracy ?? [])}</p>
        <p className="text-xs text-tertiary">{t('s4.el.analytics.bestHours.grey')}</p>
      </MotionSurface>

      {/* focus-leak trend */}
      <MotionSurface id="analytics.page" when="view" className="panel space-y-2">
        <p className="label">{t('s4.el.analytics.leaks.label')}</p>
        {(d?.focusLeakTrend.length ?? 0) === 0 ? (
          <p className="text-sm text-tertiary">{t('s4.el.analytics.leaks.empty')}</p>
        ) : (
          <div className="flex h-20 items-end gap-1">
            {d?.focusLeakTrend.map((l) => (
              <div
                key={l.date}
                className="group relative flex-1"
                title={t('s4.el.analytics.leaks.cell', {
                  date: l.date,
                  leaks: l.leaks,
                  sessions: l.sessions,
                })}
              >
                <div
                  className="w-full rounded-t-sm bg-amber-500"
                  style={{ height: `${Math.max(6, (l.leaks / leakMax) * 100)}%` }}
                />
              </div>
            ))}
          </div>
        )}
        {d?.focusLeakTrend.slice(-3).map((l) => (
          <p key={l.date} className="text-xs text-tertiary">
            {t('s4.el.analytics.leaks.row', { date: l.date, leaks: l.leaks, sessions: l.sessions })}
            {l.avgPerSession != null
              ? ` ${t('s4.el.analytics.leaks.rowAvg', { avg: l.avgPerSession })}`
              : ''}
          </p>
        ))}
      </MotionSurface>
    </div>
  )
}
