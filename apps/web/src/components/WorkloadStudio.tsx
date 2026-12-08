'use client'

/**
 * Workload Balancer & Backlog Recovery Studio.
 *
 * Implements evidence-based spaced repetition workload management:
 * 1. 30–90 Day Review Load Histogram: Visualizes forecasted reviews with spike detection.
 * 2. Load Smoothing: Safe interval fuzzing (+/- 5% interval shift, max 2 days) to eliminate
 *    peaks without harming retention (adheres strictly to AGENTS.md Rule 7).
 * 3. Easy Days Scheduler: Marks designated rest days (e.g. Sat/Sun) and routes volume away.
 * 4. Backlog Catch-Up Engine: Reschedules overdue reviews in gentle daily quotas
 *    prioritizing lowest retrievability cards to salvage fading memory traces.
 */
import { useId, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Flame,
  Layers,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, Panel } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { queryKeys } from '@/lib/query-keys'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface ForecastItem {
  day: string // YYYY-MM-DD
  count: number
}

export interface WorkloadResponse {
  ok: boolean
  totalCards: number
  overdueCount: number
  forecast: ForecastItem[]
  shiftedCount?: number
}

export interface DeckOption {
  id: number
  name: string
  total?: number
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const FORECAST_DAY_OPTIONS = [14, 30, 60, 90]

export function WorkloadStudio() {
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const [forecastDays, setForecastDays] = useState<number>(30)
  const [selectedDeckId, setSelectedDeckId] = useState<number | 'all'>('all')
  const [easyDays, setEasyDays] = useState<number[]>([0, 6]) // Default Sun, Sat
  const [maxPerDay, setMaxPerDay] = useState<number>(45)
  const [dailyBacklogCap, setDailyBacklogCap] = useState<number>(25)
  const [feedback, setFeedback] = useState<string | null>(null)

  // Fetch available decks
  const decksQ = useQuery<{ decks: DeckOption[] }>({
    queryKey: queryKeys.decks,
    queryFn: () => apiGet<{ decks: DeckOption[] }>('/api/decks'),
  })

  // Fetch live workload forecast
  const workloadQ = useQuery<WorkloadResponse>({
    queryKey: queryKeys.workload.forecast(forecastDays, selectedDeckId),
    queryFn: () => {
      const qs = new URLSearchParams({ days: String(forecastDays) })
      if (selectedDeckId !== 'all') qs.set('deckId', String(selectedDeckId))
      return apiGet<WorkloadResponse>(`/api/workload?${qs.toString()}`)
    },
  })

  // Balance reviews mutation
  const balanceMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.workloadPlan'),
    mutationFn: () =>
      apiSend<WorkloadResponse>('/api/workload', 'POST', {
        action: 'balance',
        deckId: selectedDeckId === 'all' ? undefined : selectedDeckId,
        days: forecastDays,
        maxPerDay,
        easyDays,
        dailyCap: dailyBacklogCap,
      }),
    onSuccess: (res) => {
      const count = res.shiftedCount ?? 0
      setFeedback(
        count > 0
          ? `Smoothed ${count} review spikes within safe retention fuzz windows!`
          : 'Workload is already well-balanced. No spikes detected.',
      )
      setTimeout(() => setFeedback(null), 4000)
      void qc.invalidateQueries({ queryKey: queryKeys.workload.all })
    },
  })

  // Backlog catch-up mutation
  const catchUpMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.workloadPlan'),
    mutationFn: () =>
      apiSend<WorkloadResponse>('/api/workload', 'POST', {
        action: 'catch_up',
        deckId: selectedDeckId === 'all' ? undefined : selectedDeckId,
        dailyCap: dailyBacklogCap,
        days: forecastDays,
        easyDays,
      }),
    onSuccess: (res) => {
      const count = res.shiftedCount ?? 0
      setFeedback(
        count > 0
          ? `Rescheduled ${count} overdue cards into gentle daily quotas of ${dailyBacklogCap}/day!`
          : 'No overdue cards to reschedule.',
      )
      setTimeout(() => setFeedback(null), 4000)
      void qc.invalidateQueries({ queryKey: queryKeys.workload.all })
    },
  })

  const forecast = workloadQ.data?.forecast ?? []
  const overdueCount = workloadQ.data?.overdueCount ?? 0
  const totalCards = workloadQ.data?.totalCards ?? 0

  // Forecast statistics
  const stats = useMemo(() => {
    if (forecast.length === 0) return { total: 0, avg: 0, max: 0, peakDay: null }
    const total = forecast.reduce((sum, d) => sum + d.count, 0)
    const avg = Math.round((total / forecast.length) * 10) / 10
    let max = 0
    let peakDay: string | null = null
    for (const d of forecast) {
      if (d.count > max) {
        max = d.count
        peakDay = d.day
      }
    }
    return { total, avg, max, peakDay }
  }, [forecast])

  function toggleEasyDay(dayIndex: number) {
    setEasyDays((prev) =>
      prev.includes(dayIndex) ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex].sort(),
    )
  }

  const maxPerDaySliderId = useId()
  const backlogCapSliderId = useId()

  return (
    <MotionSurface id="studio.workload" className="space-y-6">
      {/* Top Telemetry / Status Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="panel p-4 space-y-1">
          <span className="text-10 font-semibold uppercase text-faint flex items-center gap-1">
            <Layers className="h-3 w-3 text-indigo-400" /> {t('s4m.workload.03')}
          </span>
          <div className="text-2xl font-bold font-mono text-strong">{totalCards}</div>
          <p className="text-10 text-tertiary">{t('s4m.workload.04')}</p>
        </div>

        <div className="panel p-4 space-y-1">
          <span className="text-10 font-semibold uppercase text-faint flex items-center gap-1">
            <BarChart3 className="h-3 w-3 text-status-success-text" />{' '}
            {t('s4n.workload.forecastTitle', { n: forecastDays })}
          </span>
          <div className="text-2xl font-bold font-mono text-strong">{stats.total}</div>
          <p className="text-10 text-tertiary">{t('s4n.workload.avg', { n: stats.avg })}</p>
        </div>

        <div className="panel p-4 space-y-1">
          <span className="text-10 font-semibold uppercase text-faint flex items-center gap-1">
            <Flame className="h-3 w-3 text-status-warning-text" /> {t('s4m.workload.05')}
          </span>
          <div className="text-2xl font-bold font-mono text-status-warning-text">{stats.max}</div>
          <p className="text-10 text-tertiary">
            {stats.peakDay ? t('s4n.workload.on', { day: stats.peakDay }) : t('s4n.workload.none')}
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 space-y-1 transition ${
            overdueCount > 0
              ? 'border-rose-500/30 bg-rose-500/10'
              : 'border-neutral-200 bg-(--glass-bg) dark:border-white/10 dark:bg-white/5'
          }`}
        >
          <span className="text-10 font-semibold uppercase text-faint flex items-center gap-1">
            <AlertTriangle
              className={`h-3 w-3 ${overdueCount > 0 ? 'text-danger-text' : 'text-tertiary'}`}
            />{' '}
            {t('s4n.workload.overdue')}
          </span>
          <div
            className={`text-2xl font-bold font-mono ${overdueCount > 0 ? 'text-danger-text' : 'text-strong'}`}
          >
            {overdueCount}
          </div>
          <p className="text-10 text-tertiary">
            {overdueCount > 0 ? t('s4n.workload.urgent') : t('s4n.workload.zeroOverdue')}
          </p>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <Callout tone="success">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success-text" />
            <span>{feedback}</span>
          </div>
        </Callout>
      )}

      {/* Overdue Backlog Recovery Warning & Action */}
      {overdueCount > 0 && (
        <Panel
          title={
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-danger-text" />
              <span>{t('s4m.workload.06')}</span>
              <Badge tone="danger">{t('s4n.workload.pending', { n: overdueCount })}</Badge>
            </div>
          }
        >
          <div className="space-y-4">
            <p className="text-xs text-secondary">{t('s4m.workload.07')}</p>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-rose-500/20 bg-rose-500/5">
              <div className="space-y-1.5 flex-1">
                <div className="flex justify-between items-center max-w-xs">
                  <label htmlFor={backlogCapSliderId} className="text-xs font-semibold text-strong">
                    {t('s4m.workload.08')}
                  </label>
                  <span className="text-xs font-mono font-bold text-danger-text">
                    {t('s4n.workload.perDay', { n: dailyBacklogCap })}
                  </span>
                </div>
                <input
                  id={backlogCapSliderId}
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={dailyBacklogCap}
                  onChange={(e) => setDailyBacklogCap(Number(e.target.value))}
                  className="w-full max-w-xs accent-rose-400"
                />
                <p className="text-10 text-faint">
                  {t('s4n.workload.resched2', { n: Math.ceil(overdueCount / dailyBacklogCap) })}
                </p>
              </div>

              <Button
                variant="primary"
                onClick={() => catchUpMutation.mutate()}
                disabled={catchUpMutation.isPending}
              >
                <Zap className="h-4 w-4 me-1.5 text-status-warning-text" />
                {catchUpMutation.isPending
                  ? t('s4n.workload.resched')
                  : t('s4n.workload.reschedGo')}
              </Button>
            </div>
          </div>
        </Panel>
      )}

      {/* Review Load Forecast Histogram */}
      <Panel
        title={
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-400" />
              <span>{t('s4m.workload.09')}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {/* A deck list that never answered drew a filter with only "All decks" in it, which
                  reads as "you have one deck" instead of a read that did not land. */}
              {decksQ.isError ? (
                <LoadFailure
                  error={decksQ.error}
                  what="failure.what.decks"
                  onRetry={() => void decksQ.refetch()}
                />
              ) : null}
              {/* Deck Filter */}
              <select
                aria-label={t('s4m.workload.01')}
                value={selectedDeckId}
                onChange={(e) =>
                  setSelectedDeckId(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="input text-xs py-1 px-2.5 bg-white text-strong border-neutral-200 dark:bg-neutral-900 dark:border-white/10"
              >
                <option value="all">{t('s4m.workload.10')}</option>
                {decksQ.data?.decks.map((deck) => (
                  <option key={deck.id} value={deck.id}>
                    {deck.name} ({deck.total ?? 0})
                  </option>
                ))}
              </select>

              {/* Horizon Selector */}
              <div className="flex rounded-lg border border-neutral-200 bg-neutral-100 dark:border-white/10 dark:bg-black/20 p-0.5">
                {FORECAST_DAY_OPTIONS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setForecastDays(days)}
                    className={`px-2 py-0.5 text-11 font-semibold rounded-md transition ${
                      forecastDays === days
                        ? 'bg-ac-fill text-white shadow-sm'
                        : 'text-faint hover:text-strong'
                    }`}
                  >
                    {t('s4n.workload.range', { n: days })}
                  </button>
                ))}
              </div>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {forecast.length > 0 ? (
            <div className="overflow-x-auto pb-2">
              <div className="min-w-[700px] space-y-2">
                <div className="grid grid-flow-col auto-cols-fr gap-1 items-end h-40 px-2 bg-black/20 rounded-xl p-2.5 border border-neutral-200 dark:border-white/5">
                  {forecast.map((item) => {
                    const dateObj = new Date(item.day + 'T00:00:00')
                    const weekday = dateObj.getDay()
                    const isEasy = easyDays.includes(weekday)
                    const isSpike = item.count > maxPerDay
                    const isHeavy = item.count > 65
                    const heightPct =
                      stats.max > 0 ? Math.max(8, (item.count / stats.max) * 100) : 8

                    const barColor = isSpike
                      ? 'bg-rose-500'
                      : isHeavy
                        ? 'bg-amber-400'
                        : isEasy
                          ? 'bg-indigo-400/60'
                          : 'bg-emerald-400'

                    return (
                      <div
                        key={item.day}
                        className="flex flex-col items-center justify-end h-full group relative"
                      >
                        {/* Tooltip */}
                        <div className="absolute -top-12 z-20 hidden group-hover:flex group-focus-within:flex flex-col items-center bg-neutral-900 border border-white/20 text-10 text-white px-2 py-1 rounded shadow-xl pointer-events-none whitespace-nowrap">
                          <span className="font-bold">
                            {item.day} ({t(`s4n.workload.wd.${weekday}`)})
                          </span>
                          <span className="text-faint">
                            {item.count} cards {isEasy ? '· Easy Day' : ''}
                          </span>
                        </div>

                        {/* Bar */}
                        <div
                          role="img"
                          tabIndex={0}
                          aria-label={t(
                            isSpike ? 's4n.workload.bar.over' : 's4n.workload.bar.under',
                            {
                              day: item.day,
                              weekday: t(`s4n.workload.wd.${weekday}`),
                              count: item.count,
                            },
                          )}
                          style={{ height: `${heightPct}%` }}
                          className={`w-full rounded-t transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${barColor} group-hover:brightness-125`}
                        />

                        {/* Date label */}
                        <span className="text-8 mt-1 font-mono text-tertiary group-hover:text-strong">
                          {item.day.slice(8)}
                        </span>
                      </div>
                    )
                  })}
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center justify-between text-xs text-faint pt-1 px-1">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />{' '}
                      {t('s4n.workload.optimal', { n: maxPerDay })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />{' '}
                      {t('s4n.workload.over', { n: maxPerDay })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-indigo-400/60" />{' '}
                      {t('s4m.workload.11')}
                    </span>
                  </div>

                  <span className="text-11 font-mono text-tertiary">
                    {t('s4n.workload.target', { n: maxPerDay })}
                  </span>
                </div>
              </div>
            </div>
          ) : workloadQ.isError ? (
            // Telling someone to import cards when the forecast request failed sends them
            // looking for a problem in their own data.
            <LoadFailure
              error={workloadQ.error}
              what="failure.what.workloadForecast"
              onRetry={() => void workloadQ.refetch()}
            />
          ) : (
            <EmptyState title={t('s4m.workload.02')}>
              {workloadQ.isLoading
                ? 'Calculating forecast...'
                : 'Import or review cards to see workload forecasts.'}
            </EmptyState>
          )}
        </div>
      </Panel>

      {/* Load Smoothing & Easy Days Controls */}
      <Panel
        title={
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-status-success-text" />
            <span>{t('s4m.workload.12')}</span>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Easy Days Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-strong block">
                {t('s4m.workload.13')}
              </label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((name, i) => {
                  const active = easyDays.includes(i)
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleEasyDay(i)}
                      className={`h-9 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-12 rounded-xl text-xs font-semibold transition ${
                        active
                          ? 'bg-ac-fill text-white shadow-sm ring-1 ring-indigo-400'
                          : 'bg-white text-faint border border-neutral-200 hover:bg-neutral-100 hover:text-strong dark:bg-white/5 dark:border-white/10 dark:hover:bg-white/10 dark:hover:text-white'
                      }`}
                    >
                      {t(`s4n.workload.wd.${i}`)}
                    </button>
                  )
                })}
              </div>
              <p className="text-11 text-tertiary">{t('s4m.workload.14')}</p>
            </div>

            {/* Daily Maximum Capacity Target */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label htmlFor={maxPerDaySliderId} className="text-xs font-semibold text-strong">
                  {t('s4m.workload.15')}
                </label>
                <span className="text-xs font-mono font-bold text-status-success-text">
                  {t('s4n.workload.perDay', { n: maxPerDay })}
                </span>
              </div>
              <input
                id={maxPerDaySliderId}
                type="range"
                min="15"
                max="150"
                step="5"
                value={maxPerDay}
                onChange={(e) => setMaxPerDay(Number(e.target.value))}
                className="w-full accent-(--ac-strong)"
              />
              <p className="text-11 text-tertiary">{t('s4m.workload.16')}</p>
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-faint">{t('s4m.workload.17')}</span>

            <Button
              variant="primary"
              onClick={() => balanceMutation.mutate()}
              disabled={balanceMutation.isPending || forecast.length === 0}
            >
              <Sparkles className="h-4 w-4 me-1.5 text-status-warning-text" />
              {balanceMutation.isPending ? t('s4n.workload.smoothing') : t('s4n.workload.smooth')}
            </Button>
          </div>
        </div>
      </Panel>
    </MotionSurface>
  )
}
