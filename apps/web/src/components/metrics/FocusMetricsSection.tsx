'use client'

/**
 * Focus metrics section (AMB-902 + AMB-903) for the Metrics page.
 *
 * Everything shown derives from focus session records on the server:
 * today/week/month totals (rules 1-3), the per-day bar series for the
 * FocusChart (sessions crossing midnight count toward their start date),
 * the best-hours bands with the session count behind each (rule 4), the
 * comparison against the previous period with its sparse flag (rule 5),
 * and the streak card with weekly goal progress (AMB-903 rules 1-3, 6).
 * Minutes render rounded (AMB-907 rule 5); seconds never leave the API.
 */
import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Flame, Timer } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppClock } from '@/lib/format'
import './metrics-lane-catalogs'

interface FocusMetrics {
  range: number
  totals: { todayMinutes: number; weekMinutes: number; monthMinutes: number }
  series: Array<{ date: string; minutes: number; crossedMidnight: boolean }>
  bestHours: Array<{ hour: number; minutes: number; sessions: number }>
  comparison: {
    currentMinutes: number
    previousMinutes: number
    deltaMinutes: number
    deltaPercent: number | null
    previousSparse: boolean
  }
}

interface StreakMetrics {
  streak: {
    current: number
    longest: number
    longestFrom: string | null
    longestTo: string | null
    countsToday: boolean
  }
  weeklyGoal: { minutes: number; goalMinutes: number; complete: boolean }
}

/** AMB-907 rule 5 display: rounded minutes, hours spelled out past 60. */
function fmtMin(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')} min`
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
      <p className="text-xs text-tertiary">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-strong">{value}</p>
    </div>
  )
}

export function FocusMetricsSection() {
  const { t } = useAppTranslator()
  // Hydration-safe: the timezone offset is a client-only value, so it is
  // effect-set like the page's `today`/`rangeStart` and the queries stay
  // pending until it lands (SSR renders the honest empty shell).
  const [tz, setTz] = useState<number | null>(null)
  useEffect(() => {
    setTz(new Date().getTimezoneOffset())
  }, [])
  const focus = useQuery({
    queryKey: ['metrics', 'focus', tz],
    queryFn: () => apiGet<FocusMetrics>(`/api/metrics/focus?range=7&tzOffset=${tz}`),
    enabled: tz !== null,
  })
  const streak = useQuery({
    queryKey: ['metrics', 'streak', tz],
    queryFn: () => apiGet<StreakMetrics>(`/api/metrics/streak?tzOffset=${tz}`),
    enabled: tz !== null,
  })

  const data = focus.data
  // A 200 is not a payload: `series` and `totals` are what this section prints, so a body without
  // them (a proxy, a partial deploy, a handler answering `{}`) is the same failure as a rejected
  // read and takes the branch below, instead of throwing on `series.map` here.
  const shapeOk =
    data === undefined ||
    (Array.isArray(data?.series) && typeof data?.totals?.todayMinutes === 'number')
  const series = shapeOk && data ? data.series : []
  const maxMinutes = Math.max(1, ...series.map((p) => p.minutes), 1)
  const cmp = data?.comparison

  return (
    <section className="panel space-y-4" aria-label={t('s60.section.focusMetrics')}>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
          <Timer className="h-4 w-4" aria-hidden /> Focus time
        </h2>
        <span className="text-xs text-tertiary">from session records</span>
      </div>

      {(focus.isError || !shapeOk) && (
        <LoadFailure
          error={focus.error ?? new Error('the focus read answered without its series')}
          what="failure.what.focusTime"
          onRetry={() => void focus.refetch()}
        />
      )}

      {!focus.isError && shapeOk && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Today" value={fmtMin(data?.totals?.todayMinutes ?? 0)} />
            <Stat label="This week" value={fmtMin(data?.totals?.weekMinutes ?? 0)} />
            <Stat label="This month" value={fmtMin(data?.totals?.monthMinutes ?? 0)} />
          </div>

          {/* FocusChart: one bar per day, empty days stay visible at zero. */}
          <div>
            <div
              className="flex h-24 items-end gap-1"
              role="img"
              aria-label={t('s60.section.focusedMinutes', {
                count: (data?.series?.length ?? 0) || 7,
              })}
            >
              {(data?.series ?? []).map((p) => (
                <div key={p.date} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-hub-accent/60"
                    style={{ height: `${Math.max(2, (p.minutes / maxMinutes) * 88)}px` }}
                    title={`${p.date}: ${fmtMin(p.minutes)}`}
                  />
                  <span className="text-10 text-tertiary">{p.date.slice(8)}</span>
                </div>
              ))}
            </div>
            {cmp && (
              <p className="mt-1 text-xs text-tertiary">
                vs previous {data?.range} days: {cmp.deltaMinutes >= 0 ? '+' : '-'}
                {fmtMin(Math.abs(cmp.deltaMinutes))}
                {cmp.deltaPercent != null
                  ? ` (${cmp.deltaPercent >= 0 ? '+' : ''}${cmp.deltaPercent}%)`
                  : ''}
                {cmp.previousSparse ? ' · few sessions back then, so read this loosely' : ''}
              </p>
            )}
          </div>
        </>
      )}

      {data && data.bestHours.length > 0 && (
        <p className="text-xs text-tertiary">
          Best hours (last 90 days):{' '}
          {data.bestHours
            .slice(0, 3)
            .map(
              (b) =>
                `${formatAppClock(b.hour * 60)} (${fmtMin(b.minutes)}, ${b.sessions} sessions)`,
            )
            .join(' · ')}
        </p>
      )}

      {streak.isError && (
        <LoadFailure
          error={streak.error}
          what="failure.what.streak"
          onRetry={() => void streak.refetch()}
        />
      )}

      {streak.data && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200/70 p-3 dark:border-(--hub-border)">
          <Flame
            className={`h-5 w-5 ${streak.data.streak.countsToday ? 'text-orange-400' : 'text-tertiary'}`}
            aria-hidden
          />
          <div className="text-sm">
            <span className="font-semibold text-strong">
              {streak.data.streak.current}-day streak
            </span>
            <span className="text-tertiary">
              {' '}
              · longest {streak.data.streak.longest}
              {streak.data.streak.longestFrom
                ? ` (${streak.data.streak.longestFrom} → ${streak.data.streak.longestTo})`
                : ''}
            </span>
          </div>
          <div className="ms-auto text-xs text-tertiary">
            Week goal: {fmtMin(streak.data.weeklyGoal.minutes)} /{' '}
            {fmtMin(streak.data.weeklyGoal.goalMinutes)}
            {streak.data.weeklyGoal.complete ? ' ✓' : ''}
          </div>
        </div>
      )}
    </section>
  )
}
