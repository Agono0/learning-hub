'use client'

/**
 * MonthCard: planned against done minutes for one calendar month, week by week (spec 19.6 PLN-154). Reads
 * GET /api/planner/month. A week that crosses the month edge is cut at the edge and marked as part of a week.
 * Done shows "not measured" when no session was logged in the span, never a zero that looks measured. The month
 * total is the sum of the days. Read only; there is no term view here because terms are not stored yet.
 */
import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'
import { useStudyDays } from './use-study-days'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

interface Totals {
  days: number
  plannedMinutes: number
  doneMinutes: number | null
  sessions: number
}
interface Week extends Totals {
  from: string
  to: string
  partial: boolean
}
interface Response extends Totals {
  month: string
  weeks: Week[]
}

function shift(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y!, m! - 1 + by, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export function MonthCard() {
  const locale = useStoredSetting<string>('language.locale')
  const weekStartSetting = useStoredSetting<string>('calendar.week-start')
  const { t, dir, locale: resolved } = useAppTranslator(locale)
  const { ledger } = useStudyDays()
  const today = ledger.data?.today
  const [month, setMonth] = useState<string | null>(null)
  useEffect(() => {
    if (today && month === null) setMonth(today.slice(0, 7))
  }, [today, month])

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
    queryKey: ['planner-month', month, weekStart],
    enabled: month !== null,
    queryFn: () => apiGet<Response>('/api/planner/month', { month: month ?? '', weekStart }),
  })

  const dayFmt = (key: string) =>
    new Intl.DateTimeFormat(resolved, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
      new Date(`${key}T00:00:00Z`),
    )
  const monthLabel =
    month === null
      ? ''
      : new Intl.DateTimeFormat(resolved, {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }).format(new Date(`${month}-01T00:00:00Z`))
  const mins = (n: number | null) =>
    n === null ? t('pln.month.notMeasured') : t('pln.month.minutes', { min: n })

  return (
    <section
      dir={dir}
      aria-label={t('pln.month.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-strong">
        <CalendarDays className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.month.title')}
      </h2>
      <div className="mb-3 flex items-center gap-2">
        <Button
          variant="ghost"
          disabled={!month}
          onClick={() => month && setMonth(shift(month, -1))}
        >
          {t('pln.month.prev')}
        </Button>
        <span className="min-w-32 text-center text-sm font-medium text-strong" aria-live="polite">
          {monthLabel}
        </span>
        <Button
          variant="ghost"
          disabled={!month}
          onClick={() => month && setMonth(shift(month, 1))}
        >
          {t('pln.month.next')}
        </Button>
      </div>
      {q.isLoading && (
        <p role="status" className="text-sm text-tertiary">
          {t('pln.month.loading')}
        </p>
      )}
      {q.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.month.error')}</span>
          <Button variant="secondary" onClick={() => void q.refetch()}>
            {t('pln.month.retry')}
          </Button>
        </div>
      )}
      {q.data && (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-start text-xs text-tertiary">
              <th scope="col" className="text-start font-normal">
                {t('pln.month.weekCol')}
              </th>
              <th scope="col" className="text-start font-normal">
                {t('pln.month.plannedCol')}
              </th>
              <th scope="col" className="text-start font-normal">
                {t('pln.month.doneCol')}
              </th>
            </tr>
          </thead>
          <tbody>
            {q.data.weeks.map((w) => (
              <tr key={w.from}>
                <th scope="row" className="text-start font-normal text-secondary">
                  {dayFmt(w.from)} – {dayFmt(w.to)}
                  {w.partial && (
                    <span className="ms-2 text-xs text-tertiary">{t('pln.month.partial')}</span>
                  )}
                </th>
                <td>{mins(w.plannedMinutes)}</td>
                <td>{mins(w.doneMinutes)}</td>
              </tr>
            ))}
            <tr className="font-medium text-strong">
              <th scope="row" className="text-start">
                {t('pln.month.total')}
              </th>
              <td>{mins(q.data.plannedMinutes)}</td>
              <td>{mins(q.data.doneMinutes)}</td>
            </tr>
          </tbody>
        </table>
      )}
      <p className="mt-2 text-xs text-tertiary">{t('pln.month.note')}</p>
    </section>
  )
}
