'use client'

/**
 * InsightsSection — "what actually helps you learn": honest cross-metric
 * correlations from your own logs (sleep, exercise, mood × retention, focus).
 * Small samples are labelled; correlation is never causation.
 */
import React from 'react'
import { type createTranslator } from '@learning-hub/core/i18n/index'
import { useQuery } from '@tanstack/react-query'
import { ArrowDownRight, ArrowUpRight, Minus, Telescope } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--insights-method'
import '@/ui/lane-catalogs/subsets/src-components--s4-english-leftovers'

interface Insight {
  id: string
  label: string
  r: number | null
  n: number
  direction: 'positive' | 'negative' | 'none'
  statement: string
  caveat: string
  reliable: boolean
  /** Two-sided p for r, from core's Fisher z approximation. null when r is null. */
  pValue: number | null
  /** Sample-size-aware weight, so a strong r at n=12 is not read like one at n=55. */
  confidence: 'low' | 'moderate' | 'high'
  /** Rank correlation of the same pairs: steadier when one day is extreme. */
  rankR: number | null
  /** true when dropping any single day moves |r| by more than core's OUTLIER_R_SHIFT. */
  outlierSensitive: boolean
  /** 0 for a same-day pair, 1 for the night-before pair. */
  lagDays: number
}

interface InsightsResponse {
  ok: boolean
  insights: Insight[]
  daysWithRetention: number
  /** true when the report also carries the one-day-shifted night-before pair. */
  includesNightBeforePair: boolean
  /** How many pairs this one report tested. */
  comparisonsTested: number
}

const TONE = {
  positive: 'text-status-success-text dark:text-status-success-text bg-emerald-600/10',
  negative: 'text-status-warning-text dark:text-status-warning-text bg-amber-500/10',
  none: 'text-tertiary bg-neutral-200/60 dark:bg-(--hub-border)',
} as const

/** Request URL carrying the browser's Date#getTimezoneOffset() so days are local. */
export function insightsUrl(tzOffset: number): string {
  return `/api/insights?tzOffset=${tzOffset}`
}

/**
 * The evidence under one card, as one line: the days it rests on, the p value and the rank
 * correlation. `r` is in the badge beside it, so it is not repeated.
 *
 * n is the point of it (LSI-803): the same strength word at n=12 and n=55 must not read alike,
 * and p says how easily n days of noise could have produced this r. Built as a single string so
 * the line is one text node; `·` separators keep it compact without a second label.
 */
export function evidenceLine(i: Pick<Insight, 'n' | 'pValue' | 'rankR'>): string {
  const parts = [`n=${i.n}`]
  if (i.pValue != null) parts.push(`p=${i.pValue < 0.001 ? '<0.001' : i.pValue.toFixed(3)}`)
  // The rank check: the same days correlated again, ignoring how extreme any one of them is.
  // Showing it is the honest half of "one odd day can move r": a wide gap between the two says so.
  if (i.rankR != null) parts.push(`rho=${i.rankR.toFixed(2)}`)
  return parts.join(' · ')
}

/**
 * How this report was built (LSI-803, LSI-401): how days are paired, the night-before exception
 * when the report carries that pair, and the three checks with their chance limit. The sentences
 * are catalog keys now, so an Arabic screen reads them in Arabic; the wrapper takes its direction
 * from the page, and a Latin token inside a sentence is the browser's problem, not a container's.
 */
export function InsightsMethodNote({
  report,
  t,
}: {
  report: Pick<InsightsResponse, 'includesNightBeforePair'>
  t: ReturnType<typeof createTranslator>['t']
}) {
  return (
    <div className="space-y-1 border-t border-neutral-200 pt-2 text-start dark:border-(--hub-border)">
      <p className="text-11 text-faint" dir="auto">
        {t('insights.method.pairing')}
      </p>
      {report.includesNightBeforePair ? (
        <p className="text-11 text-faint" dir="auto">
          {t('insights.method.pairing.nightBefore')}
        </p>
      ) : null}
      <p className="text-11 text-faint" dir="auto">
        {t('insights.method.checks')}
      </p>
    </div>
  )
}

/**
 * Promote an insight to a card only when it is reliable (enough paired days)
 * and at least notable (|r| >= 0.3). Everything else goes to the folded list.
 * Order is preserved.
 */
export function splitInsights(insights: Insight[]): { cards: Insight[]; rest: Insight[] } {
  const isCard = (i: Insight) => i.reliable && i.r != null && Math.abs(i.r) >= 0.3
  return { cards: insights.filter(isCard), rest: insights.filter((i) => !isCard(i)) }
}

export function InsightsSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const tzOffset = new Date().getTimezoneOffset()
  const q = useQuery<InsightsResponse>({
    queryKey: ['insights', tzOffset],
    queryFn: () => apiGet(insightsUrl(tzOffset)),
    staleTime: 5 * 60 * 1000,
  })

  const insights = q.data?.insights ?? []
  const { cards: meaningful, rest } = splitInsights(insights)
  const allEmpty = insights.length > 0 && insights.every((i) => i.r == null)

  return (
    <section className="panel space-y-3">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Telescope className="h-4 w-4 text-indigo-400" /> {t('s4.el.insights.title')}
        </h2>
        <p className="text-xs text-tertiary">
          {t('s4.el.insights.subtitle')}
          {q.data && q.data.daysWithRetention < 10
            ? ` ${t('s4.el.insights.fewDays', { count: q.data.daysWithRetention })}`
            : ''}
        </p>
      </div>

      {q.isLoading && <p className="text-sm text-faint">{t('s4.el.insights.crunching')}</p>}

      {/* LSI-702: a refresh over stale data says so instead of looking frozen. */}
      {!q.isLoading && q.isFetching && (
        <p role="status" className="text-xs text-tertiary">
          {t('s4.el.insights.updating')}
        </p>
      )}

      {q.isError && (
        <div className="flex items-center gap-2 text-sm text-tertiary">
          <span>{t('s4.el.insights.loadError')}</span>
          <button type="button" className="btn-ghost text-xs" onClick={() => void q.refetch()}>
            {t('s4.el.insights.retry')}
          </button>
        </div>
      )}

      {allEmpty && <p className="text-sm text-faint">{t('s4.el.insights.empty')}</p>}

      {meaningful.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {meaningful.map((i) => {
            const Icon = i.direction === 'positive' ? ArrowUpRight : ArrowDownRight
            return (
              <div
                key={i.id}
                className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{i.statement}</span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-11 font-medium ${TONE[i.direction]}`}
                  >
                    <Icon className="h-3 w-3" /> r={i.r?.toFixed(2)}
                  </span>
                </div>
                <p className="mt-1 text-11 text-faint">{evidenceLine(i)}</p>
                <p className="mt-1 text-11 text-faint">{i.caveat}</p>
              </div>
            )
          })}
        </div>
      )}

      {rest.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-xs text-tertiary">
            {meaningful.length > 0 ? t('s4.el.insights.pairsOther') : t('s4.el.insights.pairs')} (
            {rest.length})
          </summary>
          <ul className="mt-2 space-y-1.5">
            {rest.map((i) => (
              <li key={i.id} className="flex items-start gap-2 text-xs text-tertiary">
                <Minus className="mt-0.5 h-3 w-3 shrink-0" />
                <span>
                  {i.statement} <span className="text-faint">{i.caveat}</span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* The method, stated on the screen and not only in the numbers (LSI-803). */}
      {q.data && <InsightsMethodNote report={q.data} t={t} />}
    </section>
  )
}
