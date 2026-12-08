'use client'

/**
 * PlanExportCard: the plan as one calendar file the learner owns (spec 19.8 PLN-170).
 *
 * The card asks the route what would be exported before offering the file, so the counts, the range
 * and the privacy line are on screen before anything downloads. Past the event cap nothing is
 * written: the card says how many events there are and offers the range that fits. The file is built
 * per request and never stored, so there is nothing here to keep or clean up.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarPlus } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button } from '@/ui'
import './planner-lane-catalogs'

type T = (key: string, vars?: Record<string, string | number>) => string

export interface PlanExportSkipped {
  untimed: number
  invalid: number
  outOfRange: number
}

/** The route's preview answer: what the file would carry for a range, and whether it would fit. */
export interface PlanExportPreview {
  ok: true
  from: string
  to: string
  zone: string
  cap: number
  events?: number
  skipped?: PlanExportSkipped
  overCap?: boolean
  total?: number
  suggestedRange?: { from: string; to: string }
}

export type PlanExportState =
  { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; preview: PlanExportPreview }

/**
 * Whether an answer carries the fields the card reads. A payload without a range is not a preview:
 * `day()` would format an absent date, and `Intl.DateTimeFormat.format` throws on the Invalid Date
 * that makes, taking the page down with no sentence for the person to read.
 */
export function isPlanExportPreview(value: unknown): value is PlanExportPreview {
  if (value === null || typeof value !== 'object') return false
  const preview = value as Partial<PlanExportPreview>
  return (
    typeof preview.from === 'string' &&
    typeof preview.to === 'string' &&
    typeof preview.zone === 'string'
  )
}

/** The card's state for one read: an answer of the wrong shape is a failed read, not a preview. */
export function planExportStateOf(error: boolean, data: unknown): PlanExportState {
  if (error) return { kind: 'error' }
  if (data === undefined || data === null) return { kind: 'loading' }
  return isPlanExportPreview(data) ? { kind: 'ready', preview: data } : { kind: 'error' }
}

/** The file URL for a range: the range the preview counted, so the download matches the card. */
export function planExportHref(zone: string, from?: string, to?: string): string {
  const q = new URLSearchParams({ zone })
  if (from) q.set('from', from)
  if (to) q.set('to', to)
  return `/api/planner/export.ics?${q.toString()}`
}

/**
 * The card's markup for one state, with no fetching: the screen test renders it directly, the way
 * this repo tests surfaces.
 */
export function PlanExportView({
  state,
  locale,
  t,
  dir,
  onRetry,
}: {
  state: PlanExportState
  locale: string
  t: T
  dir?: 'ltr' | 'rtl'
  onRetry?: () => void
}) {
  const day = (key: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
      new Date(`${key}T00:00:00Z`),
    )

  return (
    <section
      dir={dir}
      aria-label={t('pln.export.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-strong">
        <CalendarPlus className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.export.title')}
      </h2>
      <p className="mb-2 text-xs text-tertiary">{t('pln.export.desc')}</p>

      {state.kind === 'loading' && (
        <p role="status" className="text-sm text-tertiary">
          {t('pln.export.loading')}
        </p>
      )}

      {state.kind === 'error' && (
        <div role="alert" className="flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.export.error')}</span>
          {onRetry && (
            <Button variant="secondary" onClick={onRetry}>
              {t('pln.export.retry')}
            </Button>
          )}
        </div>
      )}

      {state.kind === 'ready' && <PlanExportBody preview={state.preview} day={day} t={t} />}
    </section>
  )
}

function PlanExportBody({
  preview,
  day,
  t,
}: {
  preview: PlanExportPreview
  day: (key: string) => string
  t: T
}) {
  const range = t('pln.export.range', { from: day(preview.from), to: day(preview.to) })

  if (preview.overCap) {
    const fit = preview.suggestedRange
    return (
      <div role="alert" className="space-y-1 text-sm text-secondary">
        <p>{t('pln.export.overCap', { count: preview.total ?? 0, cap: preview.cap })}</p>
        {fit && (
          <p className="text-tertiary">
            {t('pln.export.overCapHint', { from: day(fit.from), to: day(fit.to) })}
          </p>
        )}
      </div>
    )
  }

  const events = preview.events ?? 0
  const untimed = preview.skipped?.untimed ?? 0
  return (
    <div className="space-y-1 text-sm text-secondary">
      <p className="text-xs text-tertiary">{range}</p>
      {events === 0 ? (
        <p>{t('pln.export.empty')}</p>
      ) : (
        <>
          <p>{t('pln.export.events', { count: events })}</p>
          {untimed > 0 && (
            <p className="text-tertiary">{t('pln.export.skipped', { count: untimed })}</p>
          )}
          <p className="text-xs text-tertiary">{t('pln.export.series')}</p>
          <p className="text-xs text-tertiary">{t('pln.export.privacy')}</p>
          <a
            href={planExportHref(preview.zone, preview.from, preview.to)}
            download="learning-hub-plan.ics"
            className="mt-2 inline-flex items-center gap-2 rounded-xl bg-ac-fill px-3 py-2 text-sm font-medium text-white hover:bg-ac-fill-hover [@media(pointer:coarse)]:min-h-11"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden />
            {t('pln.export.download')}
          </a>
        </>
      )}
    </div>
  )
}

export function PlanExportCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir, locale: resolved } = useAppTranslator(locale)
  const { zone } = useCalendarPrefs()

  const q = useQuery<PlanExportPreview>({
    queryKey: ['planner-export-preview', zone],
    enabled: Boolean(zone),
    queryFn: () => apiGet<PlanExportPreview>('/api/planner/export.ics', { zone, preview: 1 }),
  })

  const state: PlanExportState = planExportStateOf(q.isError, q.data)

  return (
    <PlanExportView
      state={state}
      locale={resolved}
      t={t}
      dir={dir}
      onRetry={() => void q.refetch()}
    />
  )
}
