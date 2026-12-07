'use client'

/**
 * "Next up": one calm, obvious answer to "what should I do now?".
 * Takes the top item of the prioritized agenda and shows it as a single
 * focal card with a one-tap action, plus a three-dot glance at today's
 * rings (reviews / focus / XP). The rest of the agenda opens from the
 * "more after this" line. An empty agenda says the day is done, and a soft
 * row (lesson, focus, quest, journal) can be skipped for the day with a short
 * undo (AGD-110, AGD-111, AGD-114). Row text comes from message keys so an
 * Arabic interface shows Arabic rows (AGD-115).
 * Pure CSS (no animation library) so it does not overlap the motion work.
 */
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  BookOpen,
  Brain,
  CalendarClock,
  CheckCircle2,
  Compass,
  Flame,
  Timer,
} from 'lucide-react'
import { type createTranslator } from '@learning-hub/core/i18n'
import { isSkippableAgendaKind, type AgendaItem } from '@learning-hub/core/agenda'
import { isolate } from '@learning-hub/core/i18n/index'
import type { DashboardData } from '@/server/handlers/dashboard/route'
import { queryKeys } from '@/lib/query-keys'
import { useStoredSetting } from '@/lib/settings-store'
import { apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import './dashboard-lane-catalogs'

const ICONS: Record<AgendaItem['kind'], typeof Brain> = {
  exam: CalendarClock,
  review: Brain,
  lesson: BookOpen,
  focus: Timer,
  quest: Flame,
  journal: Compass,
}

/** How long the undo stays on screen after a skip. */
const UNDO_MS = 6000

export function greetingFor(hour: number): string {
  if (hour < 5) return 'Still up'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/** Catalog key for the greeting at an hour (same thresholds as `greetingFor`). */
export function greetingKey(hour: number): string {
  if (hour < 5) return 'agenda.card.greeting.late'
  if (hour < 12) return 'agenda.card.greeting.morning'
  if (hour < 18) return 'agenda.card.greeting.afternoon'
  return 'agenda.card.greeting.evening'
}

/**
 * Rows after the first one: the number in the "N more after this" label and the length of the
 * list under it. One function feeds both, so the label cannot disagree with the rows (AGD-111).
 */
export function agendaMoreCount(agenda: readonly AgendaItem[]): number {
  return Math.max(0, agenda.length - 1)
}

type Translate = ReturnType<typeof createTranslator>['t']

/** Row title in the active language; falls back to the English text on old payloads. */
export function rowTitle(t: Translate, item: AgendaItem, bidi: Bidi = same): string {
  return item.titleKey ? t(item.titleKey, isolateParams(item.titleParams, bidi)) : bidi(item.title)
}

/** Row detail in the active language, or undefined when the row has none. */
export function rowDetail(t: Translate, item: AgendaItem, bidi: Bidi = same): string | undefined {
  if (item.detailKey) return t(item.detailKey, isolateParams(item.detailParams, bidi))
  return item.detail ? bidi(item.detail) : undefined
}

type Bidi = (text: string) => string
const same: Bidi = (text) => text

/** Isolate string params (lesson and exam titles) so they keep their direction in Arabic rows. */
function isolateParams<P extends Record<string, string | number> | undefined>(
  params: P,
  bidi: Bidi,
): P {
  if (!params) return params
  return Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, typeof v === 'string' ? bidi(v) : v]),
  ) as P
}

function Dot({ done, label, t }: { done: boolean; label: string; t: Translate }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-tertiary">
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${done ? 'bg-status-success-text' : 'bg-neutral-300 dark:bg-(--hub-border-strong)'}`}
      />
      {label}
      <span className="sr-only">
        {' '}
        {done ? t('agenda.card.dotDone') : t('agenda.card.dotNotYet')}
      </span>
    </span>
  )
}

export function NextUpCard({ data }: { data: DashboardData }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const bidi: Bidi = dir === 'rtl' ? isolate : same
  const queryClient = useQueryClient()
  const [undoKind, setUndoKind] = useState<AgendaItem['kind'] | null>(null)
  const [failed, setFailed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })

  async function skip(kind: AgendaItem['kind']) {
    setFailed(false)
    try {
      await apiSend('/api/dashboard/agenda-skip', 'POST', { kind })
      setUndoKind(kind)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setUndoKind(null), UNDO_MS)
      await refresh()
    } catch {
      setFailed(true)
    }
  }

  async function undo() {
    if (!undoKind) return
    const kind = undoKind
    setUndoKind(null)
    try {
      await apiSend('/api/dashboard/agenda-skip', 'DELETE', { kind })
      await refresh()
    } catch {
      setFailed(true)
    }
  }

  const notices = (
    <>
      {data.degraded && data.degraded.length > 0 && (
        <p role="status" className="text-xs text-tertiary">
          {t('agenda.card.degraded')}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-xs text-status-warning-text">
          {t('agenda.skip.error')}
        </p>
      )}
      {undoKind && (
        <p role="status" className="flex items-center gap-3 text-xs text-tertiary">
          {t('agenda.skip.done')}
          <button type="button" className="underline" onClick={() => void undo()}>
            {t('agenda.skip.undo')}
          </button>
        </p>
      )}
    </>
  )

  const item = data.agenda[0]
  const partial = Boolean(data.degraded && data.degraded.length > 0)
  if (!item) {
    // An empty agenda means done, unless some facts could not be read: then it says nothing is
    // known, never "all done" (AGD-110, AGD-113).
    return (
      <GlassPanel
        as="section"
        radius={18}
        aria-label={t('agenda.card.label')}
        className="p-4 flex flex-col gap-2 border-neutral-300 dark:border-(--hub-border-strong)"
      >
        {!partial && (
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-status-success-text" aria-hidden="true" />
            <div>
              <div className="text-base font-semibold">{t('agenda.empty.title')}</div>
              <div className="text-sm text-tertiary">{t('agenda.empty.detail')}</div>
            </div>
          </div>
        )}
        {notices}
      </GlassPanel>
    )
  }
  const Icon = ICONS[item.kind]
  const rest = data.agenda.slice(1)
  const more = agendaMoreCount(data.agenda)
  const detail = rowDetail(t, item, bidi)

  return (
    <GlassPanel
      as="section"
      radius={18}
      aria-label={t('agenda.card.label')}
      className="p-4 flex flex-col gap-3 border-neutral-300 dark:border-(--hub-border-strong)"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-(--ac-deep) text-(--ac-soft)">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-11 font-semibold uppercase tracking-wide text-tertiary">
              {t(greetingKey(new Date().getHours()))} · {t('agenda.card.nextUp')}
              {more > 0 ? ` · ${t('agenda.card.more', { count: more })}` : ''}
            </div>
            <div dir="auto" className="truncate text-base font-semibold">
              {rowTitle(t, item, bidi)}
            </div>
            {detail && (
              <div dir="auto" className="truncate text-sm text-tertiary">
                {detail}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="flex flex-wrap gap-x-3 gap-y-1" aria-label={t('agenda.card.progress')}>
            <Dot done={data.reviewsToday > 0} label={t('agenda.card.reviews')} t={t} />
            <Dot done={data.focusMinutesToday > 0} label={t('agenda.card.focus')} t={t} />
            <Dot done={data.xpToday > 0} label={t('agenda.card.xp')} t={t} />
          </div>
          {isSkippableAgendaKind(item.kind) && (
            <button
              type="button"
              className="shrink-0 text-sm text-tertiary underline"
              onClick={() => void skip(item.kind)}
            >
              {t('agenda.skip.button')}
            </button>
          )}
          <Link href={item.href} className="btn h-11 shrink-0 px-5">
            {t(`agenda.verb.${item.kind}`)}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </div>
      {more > 0 && (
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-2.5 text-tertiary">
            {t('agenda.list.show')}
          </summary>
          <ul className="mt-2 flex flex-col gap-1">
            {rest.map((r) => (
              <li key={`${r.kind}:${r.href}:${r.title}`}>
                <Link
                  prefetch={false}
                  href={r.href}
                  className="flex items-center justify-between gap-3"
                >
                  <span dir="auto" className="truncate">
                    {rowTitle(t, r, bidi)}
                  </span>
                  <span className="shrink-0 text-xs text-tertiary">
                    {t(`agenda.verb.${r.kind}`)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
      {notices}
    </GlassPanel>
  )
}
