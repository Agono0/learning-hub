'use client'

/**
 * WeekSuggestionsCard: up to three suggestions from the week's plan and logged time (spec 19.6 PLN-153). Each
 * shows the figure that raised it and one button that opens the screen to act on it; "Not this week" hides it
 * for the rest of that week, on this device. Read only: GET /api/planner/week-suggestions. No wording about
 * streaks, ranks or other people, and nothing here changes a plan.
 */
import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarRange } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'
import { useStudyDays } from './use-study-days'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

interface Suggestion {
  rule: 'capacity' | 'shorter' | 'no-rest'
  figure: Record<string, number>
  action: 'open-planner' | 'open-settings'
}

interface Response {
  weekStart: string
  weekEnd: string
  suggestions: Suggestion[]
}

const KEY = 'lh.planner.weekSuggestionsDismissed.v1'

function read(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(-60) : []
  } catch {
    return []
  }
}

export function WeekSuggestionsCard() {
  const locale = useStoredSetting<string>('language.locale')
  const weekStartSetting = useStoredSetting<string>('calendar.week-start')
  const { t, dir, locale: resolved } = useAppTranslator(locale)
  const { ledger } = useStudyDays()
  const today = ledger.data?.today
  const [dismissed, setDismissed] = useState<string[] | null>(null)
  useEffect(() => setDismissed(read()), [])

  const weekStart =
    weekStartSetting === 'sat'
      ? 6
      : weekStartSetting === 'sun'
        ? 0
        : weekStartSetting === 'mon'
          ? 1
          : resolved.startsWith('ar')
            ? 6
            : 1

  const q = useQuery<Response>({
    queryKey: ['planner-week-suggestions', today, weekStart, dismissed],
    enabled: Boolean(today) && dismissed !== null,
    queryFn: () =>
      apiGet<Response>('/api/planner/week-suggestions', {
        day: today,
        weekStart,
        dismissed: (dismissed ?? []).join(','),
      }),
  })

  const dismiss = (rule: string) => {
    if (!q.data) return
    const next = [...(dismissed ?? []), `${q.data.weekStart}:${rule}`]
    setDismissed(next)
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next.slice(-60)))
    } catch {
      // The suggestion stays hidden for this visit.
    }
  }

  const fmt = (key: string) =>
    new Intl.DateTimeFormat(resolved, { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(`${key}T00:00:00Z`),
    )

  const sentence = (s: Suggestion) =>
    s.rule === 'capacity'
      ? t('pln.week.capacity', { days: s.figure.days, min: s.figure.overByMinutes })
      : s.rule === 'shorter'
        ? t('pln.week.shorter', { planned: s.figure.plannedMinutes, done: s.figure.doneMinutes })
        : t('pln.week.noRest')

  return (
    <section
      dir={dir}
      aria-label={t('pln.week.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-strong">
        <CalendarRange className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.week.title')}
      </h2>
      {q.data && (
        <p className="mb-2 text-xs text-tertiary">
          {t('pln.week.range', { from: fmt(q.data.weekStart), to: fmt(q.data.weekEnd) })}
        </p>
      )}
      {q.isLoading && (
        <p role="status" className="text-sm text-tertiary">
          {t('pln.week.loading')}
        </p>
      )}
      {q.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.week.error')}</span>
          <Button variant="secondary" onClick={() => void q.refetch()}>
            {t('pln.week.retry')}
          </Button>
        </div>
      )}
      {q.data && q.data.suggestions.length === 0 && (
        <p className="text-sm text-secondary">{t('pln.week.empty')}</p>
      )}
      {q.data && q.data.suggestions.length > 0 && (
        <ul className="mb-2 space-y-3">
          {q.data.suggestions.map((s) => (
            <li key={s.rule} className="text-sm">
              <p className="mb-1 text-secondary">{sentence(s)}</p>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  className="text-indigo-600 underline dark:text-indigo-300"
                  href={s.action === 'open-settings' ? '/settings' : '/planner'}
                >
                  {s.action === 'open-settings'
                    ? t('pln.week.actionSettings')
                    : t('pln.week.actionPlanner')}
                </a>
                <Button variant="ghost" onClick={() => dismiss(s.rule)}>
                  {t('pln.week.dismiss')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-tertiary">{t('pln.week.note')}</p>
    </section>
  )
}
