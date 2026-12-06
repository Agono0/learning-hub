'use client'

/**
 * The daily focus goal card (AMB-903.4): today's progress against the goal a
 * person set for themselves, the minutes still owed, how many focus blocks
 * that is, and the week so far.
 *
 * The numbers come from the server, which reads session records; the goal
 * itself is a device-local preference (see `lib/focus-goal-store`). The card
 * therefore never invents progress: if the read fails it says so and offers a
 * retry instead of drawing a zero.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, Minus, Timer } from 'lucide-react'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { parseWholeNumber } from '@learning-hub/core/settings/study-defaults'
import { numberingSystemFor } from '@learning-hub/core/i18n/widget-format'
import {
  DEFAULT_FOCUS_GOAL_SETTINGS,
  FOCUS_BLOCK_MINUTES_RANGE,
  FOCUS_GOAL_MINUTES_RANGE,
  MIN_BLOCK_MINUTES,
  type DayGoalProgress,
  type FocusGoalSettings,
  type WeekGoalProgress,
} from '@learning-hub/core/focus-goal'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { readFocusGoalSettings, writeFocusGoalSettings } from '@/lib/focus-goal-store'
import { Badge, Button, Callout, Panel, Skeleton } from '@/ui'
import { ProgressRing } from '@/ui/Progress'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'

interface GoalResponse {
  todayKey: string
  settings: FocusGoalSettings
  today: DayGoalProgress
  week: WeekGoalProgress
}

type LoadState = 'loading' | 'ready' | 'error'

/** The slice of a number formatter the card needs, so it can be passed down. */
type NumberFormatter = { format: (value: number) => string }

const WEEKDAY_INDEX = [1, 2, 3, 4, 5, 6, 7] as const

export function FocusGoalCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The numbering system is chosen here, not by the runtime: Node's ICU gives
  // `ar` Latin digits while Chrome's gives Arabic-Indic, so leaving it to the
  // default would render one thing on the server and another after hydration.
  // The digits go through the core formatter (FMT-001 rule 2), which also turns
  // a non-finite value into the shared dash instead of "NaN".
  const nf = useMemo<NumberFormatter>(() => {
    const numerals = numberingSystemFor(locale)
    return { format: (value: number) => formatNumber(value, locale, undefined, numerals) }
  }, [locale])
  const [settings, setSettings] = useState<FocusGoalSettings>(() => readFocusGoalSettings())
  const [data, setData] = useState<GoalResponse | null>(null)
  const [state, setState] = useState<LoadState>('loading')
  const [dailyText, setDailyText] = useState(() => String(settings.dailyMinutes))
  const [blockText, setBlockText] = useState(() => String(settings.blockMinutes))
  const [restDays, setRestDays] = useState<number[]>(() => settings.restDays)
  const [fieldError, setFieldError] = useState<'daily' | 'block' | null>(null)
  const [saved, setSaved] = useState(false)
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async (next: FocusGoalSettings) => {
    setState('loading')
    try {
      const body = await apiGet<GoalResponse>('/api/focus/goal', {
        dailyMinutes: next.dailyMinutes,
        blockMinutes: next.blockMinutes,
        restDays: next.restDays.join(','),
        firstDayOfWeek: 1,
        tzOffset: new Date().getTimezoneOffset(),
      })
      setData(body)
      setState('ready')
    } catch {
      setState('error')
    }
  }, [])

  useEffect(() => {
    void load(settings)
  }, [load, settings])

  useEffect(() => {
    const onChanged = () => {
      const next = readFocusGoalSettings()
      setSettings(next)
      setDailyText(String(next.dailyMinutes))
      setBlockText(String(next.blockMinutes))
      setRestDays(next.restDays)
    }
    window.addEventListener('lh-focus-goal-changed', onChanged)
    return () => window.removeEventListener('lh-focus-goal-changed', onChanged)
  }, [])

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current)
    },
    [],
  )

  const save = () => {
    const daily = parseWholeNumber(dailyText)
    const block = parseWholeNumber(blockText)
    if (daily === null || daily < 0 || daily > FOCUS_GOAL_MINUTES_RANGE.max) {
      setFieldError('daily')
      return
    }
    if (
      block === null ||
      block < FOCUS_BLOCK_MINUTES_RANGE.min ||
      block > FOCUS_BLOCK_MINUTES_RANGE.max
    ) {
      setFieldError('block')
      return
    }
    setFieldError(null)
    const stored = writeFocusGoalSettings({ dailyMinutes: daily, blockMinutes: block, restDays })
    setSettings(stored)
    setSaved(true)
    if (savedTimer.current) clearTimeout(savedTimer.current)
    savedTimer.current = setTimeout(() => setSaved(false), 2500)
  }

  const toggleRest = (weekday: number) => {
    setRestDays((current) =>
      current.includes(weekday)
        ? current.filter((d) => d !== weekday)
        : [...current, weekday].sort((a, b) => a - b),
    )
  }

  const today = data?.today
  const week = data?.week
  const goalOff = today ? !today.enabled : settings.dailyMinutes === 0

  return (
    <div className="space-y-4">
      <Panel
        title={t('focusGoal.todayHeading')}
        actions={
          <Link href="/focus" className="text-xs underline underline-offset-2">
            {t('focusGoal.openTimer')}
          </Link>
        }
      >
        {state === 'loading' && (
          <div className="space-y-2" aria-busy="true" aria-label={t('focusGoal.loading')}>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-4 w-52" />
          </div>
        )}

        {state === 'error' && (
          <div className="space-y-3">
            <Callout tone="danger" title={t('focusGoal.errorTitle')}>
              {t('focusGoal.errorBody')}
            </Callout>
            <Button variant="secondary" onClick={() => void load(settings)}>
              {t('focusGoal.retry')}
            </Button>
          </div>
        )}

        {state === 'ready' && today && week && (
          <FocusGoalToday
            today={today}
            goalOff={goalOff}
            blockMinutes={settings.blockMinutes}
            t={t}
            nf={nf}
          />
        )}
      </Panel>

      {state === 'ready' && week && <FocusGoalWeek week={week} t={t} nf={nf} locale={locale} />}

      <Panel title={t('focusGoal.formHeading')}>
        {/* Two things the card never said: what the number is measured against, and where it is
            kept. The progress above is server-side and the goal is device-local, so a reader who
            set it on one device and opened another had no way to know why they differed (#2712). */}
        <p className="text-xs text-tertiary">{t('focusGoal.consequence')}</p>
        <p className="text-xs text-tertiary">{t('focusGoal.deviceNote')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="label">{t('focusGoal.fieldDaily')}</span>
            <input
              className="input w-full text-start"
              inputMode="numeric"
              value={dailyText}
              onChange={(event) => {
                setDailyText(event.target.value)
                setFieldError(null)
              }}
              aria-invalid={fieldError === 'daily'}
              aria-describedby="focus-goal-daily-hint"
            />
            <span id="focus-goal-daily-hint" className="block text-xs text-tertiary">
              {t('focusGoal.hintDaily', {
                min: nf.format(0),
                max: nf.format(FOCUS_GOAL_MINUTES_RANGE.max),
                off: nf.format(0),
              })}
            </span>
            {fieldError === 'daily' && (
              <span className="block text-xs text-danger" role="alert">
                {t('focusGoal.invalidDaily', {
                  min: nf.format(0),
                  max: nf.format(FOCUS_GOAL_MINUTES_RANGE.max),
                })}
              </span>
            )}
          </label>

          <label className="block space-y-1">
            <span className="label">{t('focusGoal.fieldBlock')}</span>
            <input
              className="input w-full text-start"
              inputMode="numeric"
              value={blockText}
              onChange={(event) => {
                setBlockText(event.target.value)
                setFieldError(null)
              }}
              aria-invalid={fieldError === 'block'}
              aria-describedby="focus-goal-block-hint"
            />
            <span id="focus-goal-block-hint" className="block text-xs text-tertiary">
              {t('focusGoal.hintBlock', {
                min: nf.format(MIN_BLOCK_MINUTES),
                max: nf.format(FOCUS_BLOCK_MINUTES_RANGE.max),
              })}
            </span>
            {fieldError === 'block' && (
              <span className="block text-xs text-danger" role="alert">
                {t('focusGoal.invalidBlock', {
                  min: nf.format(MIN_BLOCK_MINUTES),
                  max: nf.format(FOCUS_BLOCK_MINUTES_RANGE.max),
                })}
              </span>
            )}
          </label>
        </div>

        <fieldset className="space-y-1">
          <legend className="label">{t('focusGoal.fieldRestDays')}</legend>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAY_INDEX.map((weekday) => {
              const on = restDays.includes(weekday)
              return (
                <button
                  key={weekday}
                  type="button"
                  onClick={() => toggleRest(weekday)}
                  aria-pressed={on}
                  className={
                    on
                      ? 'rounded-full border border-indigo-500 bg-indigo-500/10 px-3 py-1 text-xs'
                      : 'rounded-full border border-neutral-300 px-3 py-1 text-xs dark:border-(--hub-border)'
                  }
                >
                  {weekdayLabel(locale, weekday)}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="flex items-center gap-2">
          <Button onClick={save}>{t('focusGoal.save')}</Button>
          {saved && (
            <Badge tone="success" icon={<Check className="h-3 w-3" aria-hidden />}>
              {t('focusGoal.saved')}
            </Badge>
          )}
        </div>
      </Panel>
    </div>
  )
}

export function FocusGoalToday({
  today,
  goalOff,
  blockMinutes,
  t,
  nf,
}: {
  today: DayGoalProgress
  goalOff: boolean
  blockMinutes: number
  t: (key: string, params?: Record<string, string | number>) => string
  nf: NumberFormatter
}) {
  if (goalOff) {
    return (
      <div className="space-y-1">
        <p className="text-sm font-semibold">{t('focusGoal.offTitle')}</p>
        <p className="text-sm text-tertiary">{t('focusGoal.offBody')}</p>
      </div>
    )
  }

  if (today.restDay) {
    return (
      <div className="space-y-1">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <Minus className="h-4 w-4" aria-hidden />
          {t('focusGoal.restDayTitle')}
        </p>
        <p className="text-sm text-tertiary">{t('focusGoal.restDayBody')}</p>
        <p className="text-xs text-tertiary">
          {t('focusGoal.restDayMinutes', { minutes: nf.format(today.focusedMinutes) })}
        </p>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-4">
      <ProgressRing
        value={today.ratio}
        size={64}
        label={t('focusGoal.progressLine', {
          done: nf.format(today.focusedMinutes),
          goal: nf.format(today.goalMinutes),
        })}
      />
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-semibold">
          {today.met
            ? t('focusGoal.metLine', {
                done: nf.format(today.focusedMinutes),
                goal: nf.format(today.goalMinutes),
              })
            : t('focusGoal.progressLine', {
                done: nf.format(today.focusedMinutes),
                goal: nf.format(today.goalMinutes),
              })}
        </p>
        {!today.met && (
          <p className="text-xs text-tertiary">
            {t('focusGoal.remainingBlocks', {
              // The counts go in twice: the raw number selects the plural form,
              // the formatted one carries the locale's digits. `#` would render
              // Latin digits inside an Arabic sentence.
              minutes: today.remainingMinutes,
              minutesText: nf.format(today.remainingMinutes),
              blocks: today.blocksRemaining,
              blocksText: nf.format(today.blocksRemaining),
              block: nf.format(blockMinutes),
            })}
          </p>
        )}
        {!today.met && (
          <p className="flex items-center gap-1.5 text-xs text-tertiary">
            <Timer className="h-3.5 w-3.5" aria-hidden />
            {today.nextBlockMinutes > 0
              ? t('focusGoal.nextBlock', { minutes: nf.format(today.nextBlockMinutes) })
              : t('focusGoal.nextBlockNone')}
          </p>
        )}
        {today.met && today.overMinutes > 0 && (
          <p className="text-xs text-tertiary">
            {t('focusGoal.overLine', { minutes: nf.format(today.overMinutes) })}
          </p>
        )}
      </div>
    </div>
  )
}

/** The week strip: one cell per day, the summary line above it (AMB-903.4 rule 7). */
export function FocusGoalWeek({
  week,
  t,
  nf,
  locale,
}: {
  week: WeekGoalProgress
  t: (key: string, params?: Record<string, string | number>) => string
  nf: NumberFormatter
  locale: string
}) {
  return (
    <Panel title={t('focusGoal.weekHeading')}>
      <p className="text-xs text-tertiary">
        {t('focusGoal.weekSummary', {
          met: nf.format(week.metDays),
          days: nf.format(week.goalDays),
          minutes: nf.format(week.focusedMinutes),
          goal: nf.format(week.goalMinutes),
        })}
      </p>
      <ul className="grid grid-cols-7 gap-1.5" aria-label={t('focusGoal.weekHeading')}>
        {week.days.map((day) => (
          <li key={day.key}>
            <WeekCell day={day} t={t} nf={nf} locale={locale} />
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function WeekCell({
  day,
  t,
  nf,
  locale,
}: {
  day: WeekGoalProgress['days'][number]
  t: (key: string, params?: Record<string, string | number>) => string
  nf: NumberFormatter
  locale: string
}) {
  const label = weekdayLabel(locale, day.weekday)
  const off = day.goalMinutes === 0 && !day.restDay
  const aria = day.restDay
    ? t('focusGoal.dayCellRest', { day: label })
    : off
      ? t('focusGoal.dayCellOff', { day: label })
      : t('focusGoal.dayCell', {
          day: label,
          minutes: nf.format(day.focusedMinutes),
          goal: nf.format(day.goalMinutes),
        })
  const tone = day.restDay
    ? 'border-dashed text-tertiary'
    : day.isFuture
      ? 'opacity-50'
      : day.met
        ? 'border-emerald-500/60 bg-emerald-500/10'
        : 'border-neutral-300 dark:border-(--hub-border)'
  return (
    <div
      className={`rounded-xl border px-1 py-2 text-center ${tone}`}
      aria-label={aria}
      title={aria}
    >
      <div className="text-10 uppercase tracking-wide text-tertiary">{label}</div>
      <div className="text-xs font-semibold">
        {day.restDay ? '·' : day.isFuture ? '' : nf.format(day.focusedMinutes)}
      </div>
      <div className="text-10 text-tertiary">
        {day.restDay
          ? t('focusGoal.weekRest')
          : day.isFuture
            ? t('focusGoal.weekAhead')
            : `/${nf.format(day.goalMinutes)}`}
      </div>
    </div>
  )
}

/** Short weekday label for an ISO weekday (1 = Monday), in the current locale. */
function weekdayLabel(locale: string, weekday: number): string {
  // 2026-01-05 is a Monday; add the offset in UTC so the label never shifts.
  const key = new Date(Date.UTC(2026, 0, 5 + (weekday - 1)))
  return new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(key)
}

export const FOCUS_GOAL_DEFAULT = DEFAULT_FOCUS_GOAL_SETTINGS
