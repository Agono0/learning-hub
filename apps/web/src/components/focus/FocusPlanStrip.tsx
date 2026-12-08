'use client'

/**
 * Today's plan, on the focus screen (spec 08 file 18, AMB-1800 to AMB-1802).
 *
 * Every decision here comes from `@/lib/focus-plan`, which asks the core rule modules: what is
 * current, what is next, how many of the upcoming blocks fit, and what starting one pre-fills. This
 * file draws them, and every word it draws comes from the catalog.
 */

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarClock, Play } from 'lucide-react'
import { Button } from '@/ui'
import { formatMoment } from '@/lib/app-locale'
import { apiGet } from '@/lib/transport'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import {
  accept,
  afterIgnore,
  pastSessionsFrom,
  readSuggestionState,
  suggest,
  suggestionStateKey,
  type PastSessionRow,
  type SuggestionState,
} from '@learning-hub/core/focus/plan-handoff/suggestion'
import type { PlanBlockView } from '@learning-hub/core/focus/plan-handoff/ambient-read'
import { MIN_PLANNED_MINUTES } from '@learning-hub/core/focus/plan-handoff/plan-start'
import {
  MAX_BLOCKS_SHOWN,
  blockMinutes,
  planChangedNote,
  remainingText,
  type FocusPlan,
} from '@/lib/focus-plan'
import './focus-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

type Translate = (key: string, vars?: Record<string, string | number>) => string

/**
 * The digits this card uses: the reader's own preference, and Latin when they have not chosen one.
 *
 * That fallback is this card's own rule, not the app's. Since #6352 the app resolves digits through
 * `resolveNumberingSystem` (`packages/core/src/i18n/format-options.ts:34-41`), which gives an Arabic
 * base language Arabic-Indic digits when the preference is 'auto' or unset. So a reader with no
 * preference sees Arabic-Indic everywhere except here. Aligning this card is a behaviour change with
 * its own review, not a comment fix (#6352).
 */
function digitsFor(numerals: string): 'arab' | 'latn' {
  return numerals === 'arab' ? 'arab' : 'latn'
}

/**
 * The clock time a block starts and ends at: one range, one meridiem, at the end.
 *
 * `2:00 - 2:45 PM`, not `PM 02:00 - PM 02:45`. The digits follow the reader's numeral preference,
 * and the whole range is isolated once in the first-strong direction, so in an Arabic paragraph the
 * two ends cannot swap around the dash and the marker cannot lead. When the two ends fall either
 * side of noon, each end keeps its own marker, because "11:50 - 12:20 PM" would be a lie.
 */
function timeRange(view: PlanBlockView, locale: string, numerals: string): string {
  const ends = (iso: string) => {
    const parts = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      numberingSystem: digitsFor(numerals),
    }).formatToParts(new Date(iso))
    const digits = parts
      .filter((part) => part.type === 'hour' || part.type === 'minute' || part.type === 'literal')
      .map((part) => part.value)
      .join('')
      .trim()
    const period = parts.find((part) => part.type === 'dayPeriod')?.value ?? ''
    return { digits, period }
  }
  const start = ends(view.startsAt)
  const finish = ends(view.endsAt)
  const range =
    start.period !== '' && finish.period !== '' && start.period !== finish.period
      ? `${start.digits} ${start.period} - ${finish.digits} ${finish.period}`
      : `${start.digits} - ${finish.digits}${finish.period === '' ? '' : ` ${finish.period}`}`
  return `\u2068${range}\u2069`
}

export function FocusPlanStrip({
  plan,
  t,
  locale,
  numerals,
  onStart,
  planChanged,
}: {
  plan: FocusPlan
  t: Translate
  locale: string
  /**
   * The reader's `language.numerals` preference. 'arab' reads Arabic-Indic and every other value,
   * including 'auto' and a setting still loading, reads Latin in this card - see `digitsFor` above
   * for why that differs from the app-wide resolver.
   */
  numerals: string
  /** Pre-fill the start screen from this block. The learner still starts the session themselves. */
  onStart: (view: PlanBlockView) => void
  /** Whether the plan changed while a session ran, so the wrap up carries the note. */
  planChanged: boolean
}) {
  // AMB-1800 rule 4: no plan means an empty area, not a prompt to plan.
  if (!plan.current && plan.shown.length === 0) return null
  const more = remainingText(plan.remaining)
  const changed = planChangedNote(planChanged)

  return (
    <section
      className="panel space-y-3"
      data-testid="focus-plan"
      aria-label={t('focus.plan.title')}
    >
      <div className="flex items-center gap-2">
        <CalendarClock className="h-4 w-4 text-tertiary" />
        <h2 className="text-sm font-medium">{t('focus.plan.title')}</h2>
        <span className="ms-auto text-xs text-tertiary">
          {t('focus.plan.cap', { count: MAX_BLOCKS_SHOWN })}
        </span>
      </div>

      {plan.current && (
        // Same order as the rows below: the time leads so the column scans, and the badge carries
        // the emphasis that the position used to.
        <p className="flex flex-wrap items-center gap-2 text-sm" data-testid="focus-plan-current">
          <span className="text-tertiary" dir="ltr">
            {timeRange(plan.current, locale, numerals)}
          </span>
          <span className="font-medium">{plan.current.title}</span>
          <span className="rounded-md bg-hub-accent/10 px-1.5 py-0.5 text-xs font-semibold text-ac-text">
            {t('focus.plan.now')}
          </span>
        </p>
      )}

      {plan.shown.length > 0 && (
        <ul className="space-y-2">
          {plan.shown.map((view) => (
            <li
              key={view.startsAt}
              className="flex flex-wrap items-center gap-2 text-sm"
              data-testid="focus-plan-block"
            >
              <span className="text-tertiary" dir="ltr">
                {timeRange(view, locale, numerals)}
              </span>
              <span className="font-medium">{view.title}</span>
              <Button variant="secondary" className="ms-auto" onClick={() => onStart(view)}>
                <Play className="h-3.5 w-3.5" /> {t('focus.plan.start')}
              </Button>
            </li>
          ))}
        </ul>
      )}

      {more !== null && (
        <p className="text-xs text-tertiary" data-testid="focus-plan-more">
          {t('focus.plan.more', { count: plan.remaining })}
        </p>
      )}

      {changed !== null && (
        <p className="text-xs text-secondary" data-testid="focus-plan-changed">
          {t('focus.plan.changed')}
        </p>
      )}
    </section>
  )
}

/** The note a start carries when the block was shorter than the five minute floor. */
export function planFloorNote(notes: readonly string[], t: Translate): string | null {
  return notes.length > 0 ? t('focus.plan.floor', { minutes: MIN_PLANNED_MINUTES }) : null
}

/** The day a session record carries, thirty days back from today, as `/api/sessions` takes it. */
function daysAgo(now: Date, days: number): string {
  const back = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${back.getFullYear()}-${pad(back.getMonth() + 1)}-${pad(back.getDate())}`
}

/**
 * One line when the day has no block (AMB-1803): the most common task at this hour from the
 * person's own last thirty days, with its basis. Accepting fills the start screen and starts
 * nothing; two ignores hide it until the switch is turned back on. The counter and the switch are
 * stored under the user's own key. Renders nothing otherwise, never a prompt to plan.
 */
export function FocusPlanSuggestion({
  t,
  userScope,
  dayHasAnyBlock,
  onAccept,
  now = new Date(),
}: {
  t: Translate
  /** Names the person, so a second account on this device has its own switch and count. */
  userScope: string
  dayHasAnyBlock: boolean
  /** Pre-fill the start screen. The learner still starts the session themselves. */
  onAccept: (fill: { minutes: number; task: string }) => void
  now?: Date
}) {
  const key = suggestionStateKey(userScope)
  const [state, setState] = useState<SuggestionState>(() =>
    readSuggestionState(readDeviceStorage(key)),
  )
  const history = useQuery<{ sessions: PastSessionRow[] }>({
    queryKey: ['focus-suggestion-history', daysAgo(now, 30)],
    queryFn: () =>
      apiGet<{ sessions: PastSessionRow[] }>('/api/sessions', {
        from: daysAgo(now, 30),
        to: daysAgo(now, 0),
      }),
    enabled: !dayHasAnyBlock && state.enabled && state.ignores < 2,
  })
  // The strip's whole sentence is a count of past sessions, so a history read that failed has no
  // basis to report: `pastSessionsFrom([])` would make it claim the learner has no history, which
  // is a statement about a read nobody answered for (#7977). Nothing is drawn instead.
  if (history.error !== null && history.error !== undefined) return null
  const suggestion = suggest({
    pastSessions: pastSessionsFrom(history.data?.sessions ?? []),
    hour: now.getHours(),
    dayHasAnyBlock,
    enabled: state.enabled,
    ignores: state.ignores,
  })
  if (suggestion === null) return null
  const ignore = () => {
    const next = afterIgnore(state)
    writeDeviceStorage(key, JSON.stringify(next))
    setState(next)
  }
  const use = accept(suggestion)
  return (
    <GlassPanel as="section" radius={18} className="space-y-2 p-4" data-testid="focus-suggestion">
      <p className="text-sm" data-testid="focus-suggestion-line">
        {t('focStrip.suggestion.line', { minutes: use.minutes, task: use.task })}
      </p>
      <p className="text-xs text-tertiary" data-testid="focus-suggestion-basis">
        {t('focStrip.suggestion.basis', { count: suggestion.basisCount })}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => onAccept(use)}>
          {t('focStrip.suggestion.accept')}
        </Button>
        <Button variant="secondary" onClick={ignore}>
          {t('focStrip.suggestion.ignore')}
        </Button>
      </div>
    </GlassPanel>
  )
}
