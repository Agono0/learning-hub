'use client'

/**
 * The consistency screen (PLN-242): one calendar per activity source, the
 * streak as it stands, and an honest line when the stored number and the
 * recorded days disagree.
 *
 * Everything it shows comes from `GET /api/analytics/consistency`, which is a
 * read of records that already exist. The view does no arithmetic on marks
 * beyond grouping days into months, so the render test can hand it a fixed
 * report and check the layout in both directions.
 *
 * Accessibility: each day carries an `aria-label` naming the date and what
 * happened, the same information is available as a real table behind a
 * disclosure, and the mark is never carried by colour alone (the table and the
 * labels say it in words).
 */
import React from 'react'
import { Flame } from 'lucide-react'
import { Callout, PageHeader } from '@/ui'
import { formatNumber } from '@learning-hub/core/i18n/index'
import { useConsistencyCopy } from './copy'
import './consistency-lane-catalogs'
import { currentNumerals } from '@/lib/format'

/** The screen's translate function (the translator's `t`, not the translator). */
type T = (key: string, params?: Record<string, string | number>) => string

export type DayMark = 'counted' | 'frozen' | 'amulet' | 'paused' | 'rest' | 'open' | 'missed'

export interface LedgerDayView {
  date: string
  weekday: number
  mark: DayMark
  active: boolean
}

export interface LedgerView {
  days: LedgerDayView[]
  current: number
  best: number
  freezesLeft: number
  freezesUsed: { index: number; covered: string }[]
  brokenOn: string | null
  standing:
    | { kind: 'empty' }
    | { kind: 'paused'; until: string }
    | { kind: 'counted' }
    | { kind: 'open' }
    | { kind: 'protected'; by: 'freeze' | 'amulet'; covered: string }
    | { kind: 'broken'; on: string }
  counts: Record<DayMark, number>
}

export interface ConsistencyReport {
  ok: boolean
  today: string
  window: { days: number; from: string; to: string }
  sources: { id: 'reviews' | 'focus' | 'habits'; activeDays: number; ledger: LedgerView }[]
  combined: {
    activeDays: number
    ledger: LedgerView
    line: { current: number; breaksAfter: string | null }
  }
  recorded: {
    current: number
    best: number
    lastActiveDate: string | null
    freezes: number
    weekendAmulet: boolean
  }
  reconciliation: {
    agrees: boolean
    recorded: number
    fromHistory: number
    difference: number
    kind: 'agrees' | 'record-ahead' | 'history-ahead'
    note: string
  }
  pauses: { start: string; end: string }[]
}

/** Mark → cell classes. Never the only signal: every cell also has a label. */
const MARK_CLASS: Record<DayMark, string> = {
  counted: 'bg-(--ac-strong) text-white',
  frozen: 'bg-indigo-500 text-white',
  amulet: 'bg-violet-500 text-white',
  paused:
    'bg-transparent border border-dashed border-neutral-300 dark:border-(--hub-border-strong) text-tertiary',
  rest: 'bg-neutral-100 dark:bg-(--hub-sunken) text-faint',
  open: 'bg-transparent border-2 border-dashed border-(--ac-strong) text-body',
  missed: 'bg-neutral-200 dark:bg-(--hub-border) text-faint',
}

const MARK_ORDER: DayMark[] = ['counted', 'frozen', 'amulet', 'paused', 'rest', 'open', 'missed']

function monthKey(date: string): string {
  return date.slice(0, 7)
}

function monthLabel(month: string, locale: string): string {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, 1)))
}

function dayNumber(date: string): string {
  return String(Number(date.slice(8, 10)))
}

/** Groups the window into months, keeping the weekday the grid starts on. */
function months(days: LedgerDayView[]): { month: string; days: LedgerDayView[]; lead: number }[] {
  const out: { month: string; days: LedgerDayView[]; lead: number }[] = []
  for (const day of days) {
    const key = monthKey(day.date)
    const last = out[out.length - 1]
    if (!last || last.month !== key) {
      out.push({ month: key, days: [day], lead: (day.weekday - 1) % 7 })
    } else {
      last.days.push(day)
    }
  }
  return out
}

function Calendar({
  days,
  locale,
  t,
  label,
}: {
  days: LedgerDayView[]
  locale: string
  t: T
  label: string
}) {
  return (
    <div className="space-y-4">
      {months(days).map((block) => (
        <section key={block.month} aria-label={`${label} ${monthLabel(block.month, locale)}`}>
          <p className="mb-1.5 text-xs font-semibold text-secondary">
            {monthLabel(block.month, locale)}
          </p>
          <div className="grid grid-cols-7 gap-1 text-center">
            {[1, 2, 3, 4, 5, 6, 7].map((wd) => (
              <span key={wd} className="text-10 text-faint" aria-hidden="true">
                {t(`consistency.weekday.${wd}`)}
              </span>
            ))}
            {Array.from({ length: block.lead }).map((_, i) => (
              <span key={`lead-${i}`} aria-hidden="true" />
            ))}
            {block.days.map((day) => (
              <span
                key={day.date}
                tabIndex={0}
                title={`${day.date} — ${t(`consistency.mark.${day.mark}`)}`}
                aria-label={t('consistency.cell', {
                  date: day.date,
                  mark: t(`consistency.mark.${day.mark}`),
                })}
                data-mark={day.mark}
                data-date={day.date}
                className={`grid aspect-square place-items-center rounded-[3px] text-10 tabular-nums ${MARK_CLASS[day.mark]}`}
              >
                {dayNumber(day.date)}
              </span>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function Legend({ t }: { t: T }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="text-11 font-semibold text-tertiary">{t('consistency.legend')}</span>
      {MARK_ORDER.map((mark) => (
        <span key={mark} className="flex items-center gap-1.5 text-11 text-tertiary">
          <span className={`h-3 w-3 rounded-[3px] ${MARK_CLASS[mark]}`} aria-hidden="true" />
          {t(`consistency.mark.${mark}`)}
        </span>
      ))}
    </div>
  )
}

function StandingLine({
  ledger,
  t,
  fmt,
}: {
  ledger: LedgerView
  t: T
  fmt: (n: number) => string
}) {
  const s = ledger.standing
  switch (s.kind) {
    case 'counted':
      return (
        <>
          {t('consistency.standing.counted', {
            n: ledger.current,
            digits: fmt(ledger.current),
          })}
        </>
      )
    case 'open':
      return <>{t('consistency.standing.open')}</>
    case 'paused':
      return <>{t('consistency.standing.paused', { date: s.until })}</>
    case 'protected':
      return (
        <>
          {s.by === 'freeze'
            ? t('consistency.standing.protectedFreeze', { date: s.covered })
            : t('consistency.standing.protectedAmulet', { date: s.covered })}
        </>
      )
    case 'broken':
      return <>{t('consistency.standing.broken', { date: s.on })}</>
    default:
      return <>{t('consistency.standing.empty')}</>
  }
}

export function ConsistencyView({
  report,
  locale,
}: {
  report: ConsistencyReport
  locale?: string
}) {
  const translator = useConsistencyCopy(locale)
  const { t, dir } = translator

  // A report the server did not describe is not a report. Every block below reads `combined`,
  // `reconciliation`, `recorded`, `window` and `sources` off it, so an unshaped body shows the same
  // "nothing recorded yet" copy a report with no days shows, instead of throwing on the first row.
  if (
    !report.combined?.ledger?.days ||
    !report.combined.ledger.standing ||
    !report.recorded ||
    !report.reconciliation ||
    !report.window ||
    !Array.isArray(report.sources)
  ) {
    return (
      <div dir={dir} lang={locale ?? undefined} className="space-y-4">
        <PageHeader
          icon={<Flame className="h-6 w-6 text-indigo-400" />}
          title={t('consistency.title')}
          subtitle={t('consistency.subtitle')}
        />
        <p className="text-sm text-secondary">{t('consistency.standing.empty')}</p>
      </div>
    )
  }
  const combined = report.combined.ledger
  const empty = combined.days.every((d) => !d.active) && report.combined.activeDays === 0

  const fmt = (n: number) => formatNumber(n, translator.locale, undefined, currentNumerals())

  const reconcileText =
    report.reconciliation.kind === 'record-ahead'
      ? t('consistency.reconcile.recordAhead', {
          recorded: fmt(report.reconciliation.recorded),
          history: report.reconciliation.fromHistory,
          historyDigits: fmt(report.reconciliation.fromHistory),
        })
      : report.reconciliation.kind === 'history-ahead'
        ? t('consistency.reconcile.historyAhead', {
            recorded: fmt(report.reconciliation.recorded),
            history: report.reconciliation.fromHistory,
            historyDigits: fmt(report.reconciliation.fromHistory),
          })
        : t('consistency.reconcile.agrees', { recorded: fmt(report.reconciliation.recorded) })

  return (
    <div dir={dir} lang={locale ?? undefined} className="space-y-4">
      <PageHeader
        icon={<Flame className="h-6 w-6 text-indigo-400" />}
        title={t('consistency.title')}
        subtitle={t('consistency.subtitle')}
      />

      <section className="panel space-y-3" aria-label={t('consistency.counts.title')}>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
          <div>
            <p className="text-4xl font-bold tabular-nums text-strong">{fmt(combined.current)}</p>
            <p className="text-xs text-tertiary">
              {t('consistency.current', { n: combined.current })}
            </p>
          </div>
          <div>
            <p className="text-2xl font-bold tabular-nums text-body">{fmt(combined.best)}</p>
            <p className="text-xs text-tertiary">{t('consistency.best')}</p>
          </div>
          <div>
            <p className="text-2xl font-bold tabular-nums text-body">{fmt(combined.freezesLeft)}</p>
            <p className="text-xs text-tertiary">{t('consistency.freezes')}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-body">
              {report.recorded.weekendAmulet
                ? t('consistency.amuletOn')
                : t('consistency.amuletOff')}
            </p>
            <p className="text-xs text-tertiary">{t('consistency.amulet')}</p>
          </div>
        </div>
        <p className="text-sm text-secondary" data-standing={combined.standing.kind}>
          <StandingLine ledger={combined} t={t} fmt={fmt} />
        </p>
        <p className="text-xs text-faint">{t('consistency.whatCounts')}</p>
      </section>

      {!report.reconciliation.agrees && (
        <Callout tone="warning" title={t('consistency.reconcile.title')}>
          <p className="mt-1 text-sm" data-reconcile={report.reconciliation.kind}>
            {reconcileText}
          </p>
        </Callout>
      )}

      <section className="panel space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="label">{t('consistency.counts.title')}</p>
          <p className="text-xs text-tertiary">
            {t('consistency.window', {
              days: report.window.days,
              digits: fmt(report.window.days),
              from: report.window.from,
              to: report.window.to,
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {MARK_ORDER.filter((m) => combined.counts[m] > 0).map((mark) => (
            <span
              key={mark}
              className="rounded-lg border border-neutral-200 bg-neutral-100 px-2 py-1 text-xs text-neutral-700 dark:border-(--hub-border) dark:bg-(--hub-panel-2) dark:text-secondary"
            >
              <span className="tabular-nums font-semibold text-body">{combined.counts[mark]}</span>{' '}
              {t(`consistency.mark.${mark}`)}
            </span>
          ))}
        </div>
      </section>

      {empty ? (
        <section className="panel space-y-1 text-center">
          <p className="text-sm font-semibold text-body">{t('consistency.empty.title')}</p>
          <p className="text-xs text-tertiary">{t('consistency.empty.body')}</p>
        </section>
      ) : (
        <>
          {report.sources.map((source) => (
            <section key={source.id} className="panel space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="label">{t(`consistency.source.${source.id}`)}</p>
                <p className="text-xs text-tertiary">
                  {t('consistency.source.days', {
                    n: source.activeDays,
                    digits: fmt(source.activeDays),
                  })}
                </p>
              </div>
              <Calendar
                days={source.ledger.days}
                locale={dir === 'rtl' ? 'ar' : 'en'}
                t={t}
                label={t(`consistency.source.${source.id}`)}
              />
            </section>
          ))}

          <section className="panel space-y-3">
            <p className="label">{t('consistency.source.reviews')} + focus + habits</p>
            <Calendar
              days={combined.days}
              locale={dir === 'rtl' ? 'ar' : 'en'}
              t={t}
              label={t('consistency.title')}
            />
            <Legend t={t} />
            <details className="text-xs">
              <summary className="cursor-pointer text-tertiary">
                {t('consistency.table.open')}
              </summary>
              <table className="mt-2 w-full text-start">
                <thead className="text-tertiary">
                  <tr>
                    <th className="py-1 pe-3 text-start">{t('consistency.table.date')}</th>
                    <th className="py-1 pe-3 text-start">{t('consistency.table.weekday')}</th>
                    <th className="py-1 text-start">{t('consistency.table.mark')}</th>
                  </tr>
                </thead>
                <tbody className="text-secondary">
                  {[...combined.days].reverse().map((day) => (
                    <tr
                      key={day.date}
                      className="border-t border-neutral-200 dark:border-(--hub-border)"
                    >
                      <td className="py-1 pe-3 tabular-nums">{day.date}</td>
                      <td className="py-1 pe-3">{t(`consistency.weekday.${day.weekday}`)}</td>
                      <td className="py-1">{t(`consistency.mark.${day.mark}`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </section>
        </>
      )}
    </div>
  )
}
