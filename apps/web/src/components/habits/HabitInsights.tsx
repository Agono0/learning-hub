'use client'

/**
 * HabitInsights (spec 08 file 04, AMB-304 and AMB-305).
 *
 * One habit's stats card and 90 day calendar strip. All numbers come from
 * the insights endpoint, which runs the core habit rules; this component
 * only draws them and sends the Skip and Repair actions.
 *
 * Copy rules this view keeps:
 *  - Each state has its own letter mark and text label, so no state is told
 *    apart by colour alone (done, repaired, skipped, missed, paused).
 *  - Skips and paused days are shown as their own counts and are not in the
 *    adherence number's denominator.
 *  - A young habit says "not enough data" instead of a percentage.
 *  - A change under 5 points is described as "about the same".
 *  - No judgement words about the person, only what the record shows.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../shared-lane-catalogs'
import { currentNumerals } from '@/lib/format'

interface Window {
  windowDays: number
  completed: number
  repaired: number
  skipped: number
  pausedDays: number
  percent: number | null
  notEnoughData: boolean
}

interface Insights {
  today: string
  stats: {
    windows: Window[]
    trend: { difference: number | null; direction: 'up' | 'down' | 'flat'; withinNoise: boolean }
    currentStreak: number
    longestStreak: number
  }
  days: { date: string; state: 'done' | 'repaired' | 'skipped' | null; paused: boolean }[]
  canSkip: boolean
  repair: { available: boolean; days: string[] }
}

export function HabitInsights({ habitId, locale }: { habitId: number; locale: string }) {
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const [failed, setFailed] = useState(false)
  const tz = new Date().getTimezoneOffset()
  const key = ['habit-insights', habitId]

  const q = useQuery({
    queryKey: key,
    queryFn: () => apiGet<Insights>(`/api/habits/${habitId}/insights?tzOffset=${tz}`),
  })

  const act = useMutation({
    mutationFn: (action: 'skip' | 'repair') =>
      apiSend(`/api/habits/${habitId}/entries`, 'POST', { action, tzOffset: tz }),
    onSuccess: () => {
      setFailed(false)
      void qc.invalidateQueries({ queryKey: key })
      void qc.invalidateQueries({ queryKey: ['habits'] })
    },
    onError: () => setFailed(true),
  })

  if (q.isError) return <p className="text-sm text-tertiary">{t('habits.insights.error')}</p>
  const data = q.data
  if (!data) return null
  const n = (v: number) => formatNumber(v, locale, undefined, currentNumerals())

  /** Letter mark and label for one day of the strip. */
  const mark = (d: Insights['days'][number]): { letter: string; label: string; cls: string } => {
    if (d.state === 'done')
      return {
        letter: t('habits.insights.markDone'),
        label: t('habits.insights.done'),
        cls: 'bg-emerald-500/20',
      }
    if (d.state === 'repaired')
      return {
        letter: t('habits.insights.markRepaired'),
        label: t('habits.insights.repaired'),
        cls: 'bg-sky-500/20',
      }
    if (d.state === 'skipped')
      return {
        letter: t('habits.insights.markSkipped'),
        label: t('habits.insights.skipped'),
        cls: 'bg-amber-500/20',
      }
    if (d.paused)
      return {
        letter: '',
        label: t('habits.insights.paused'),
        cls: 'bg-neutral-300/40 dark:bg-white/10',
      }
    return {
      letter: t('habits.insights.markMissed'),
      label: t('habits.insights.missed'),
      cls: 'bg-transparent',
    }
  }

  const { trend } = data.stats
  const trendText =
    trend.difference === null || trend.withinNoise
      ? t('habits.insights.trendFlat')
      : trend.direction === 'up'
        ? t('habits.insights.trendUp', { points: n(Math.abs(trend.difference)) })
        : t('habits.insights.trendDown', { points: n(Math.abs(trend.difference)) })

  return (
    <div className="space-y-3" dir="auto">
      <div className="grid gap-2 sm:grid-cols-3">
        {data.stats.windows.map((w) => (
          <div key={w.windowDays} className="panel space-y-1">
            <p className="label">{t('habits.insights.window', { days: w.windowDays })}</p>
            <p className="text-xl font-semibold">
              {w.notEnoughData || w.percent === null
                ? t('habits.insights.notEnough')
                : t('habits.insights.percent', { percent: n(w.percent) })}
            </p>
            <p className="text-xs text-tertiary">
              {t('habits.insights.counts', {
                done: n(w.completed),
                repaired: n(w.repaired),
                skipped: n(w.skipped),
                paused: n(w.pausedDays),
              })}
            </p>
          </div>
        ))}
      </div>
      <p className="text-sm text-secondary">{trendText}</p>
      <p className="text-sm text-secondary">
        {t('habits.insights.streak', {
          current: n(data.stats.currentStreak),
          longest: n(data.stats.longestStreak),
        })}
      </p>

      <div className="flex flex-wrap gap-1" role="list">
        {data.days.map((d) => {
          const m = mark(d)
          return (
            <span
              key={d.date}
              role="listitem"
              title={`${d.date}: ${m.label}`}
              aria-label={`${d.date}: ${m.label}`}
              className={`flex h-5 w-5 items-center justify-center rounded-[3px] border border-neutral-300/60 text-10 ${m.cls}`}
            >
              {m.letter}
            </span>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn"
          disabled={!data.canSkip || act.isPending}
          onClick={() => act.mutate('skip')}
        >
          {data.canSkip ? t('habits.insights.skip') : t('habits.insights.skipNone')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={!data.repair.available || act.isPending}
          onClick={() => act.mutate('repair')}
        >
          {data.repair.available
            ? t('habits.insights.repair', { count: data.repair.days.length })
            : t('habits.insights.repairNone')}
        </button>
      </div>
      {failed && <p className="text-sm text-tertiary">{t('habits.insights.failed')}</p>}
    </div>
  )
}
