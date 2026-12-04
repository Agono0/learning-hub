'use client'

/**
 * Today's plan, on the focus screen (spec 08 file 18, AMB-1800 to AMB-1802).
 *
 * Every decision here comes from `@/lib/focus-plan`, which asks the core rule modules: what is
 * current, what is next, how many of the upcoming blocks fit, and what starting one pre-fills. This
 * file draws them, and every word it draws comes from the catalog.
 */

import { CalendarClock, Play } from 'lucide-react'
import { Button } from '@/ui'
import { formatMoment } from '@/lib/app-locale'
import type { PlanBlockView } from '@learning-hub/core/focus/plan-handoff/ambient-read'
import { MIN_PLANNED_MINUTES } from '@learning-hub/core/focus/plan-handoff/plan-start'
import {
  MAX_BLOCKS_SHOWN,
  blockMinutes,
  planChangedNote,
  remainingText,
  type FocusPlan,
} from '@/lib/focus-plan'

type Translate = (key: string, vars?: Record<string, string | number>) => string

/**
 * The digits this card uses: the reader's own preference, and Latin when they have not chosen one,
 * which is what the app already does for every other number (`language.numerals` 'auto' writes a
 * number the way `String()` does). One card, one system, whichever they picked.
 */
function digitsFor(numerals: string): 'arab' | 'latn' {
  return numerals === 'arab' ? 'arab' : 'latn'
}

/**
 * The clock time a block starts and ends at. Both ends go through the app's own moment formatter
 * with those same digits, so the times and the durations on one row cannot disagree. The caller
 * wraps it in `dir="ltr"`: a range reads start then end, and in an RTL paragraph the two would
 * otherwise swap.
 */
function timeRange(view: PlanBlockView, locale: string, numerals: string): string {
  const format = (iso: string) => {
    const time =
      formatMoment(iso, locale, 'time', {
        numerals: digitsFor(numerals),
        format: { hour: '2-digit', minute: '2-digit' },
      }) ?? ''
    // Each end is its own isolated run, in the direction the app already writes a time in Arabic: the
    // meridiem sits on the same side of the digits for either numeral system. Without the isolation
    // the two meridiems swap around the dash, and `05:00 ص - 05:45 ص` lays out as `05:00 ص 05:45 - ص`,
    // which reads end before start.
    return `\u2067${time}\u2069`
  }
  return `${format(view.startsAt)} - ${format(view.endsAt)}`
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
  /** The reader's `language.numerals` preference; 'auto' and anything unknown read as Latin. */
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
        <p className="text-sm" data-testid="focus-plan-current">
          <span className="text-tertiary">{t('focus.plan.now')}</span>{' '}
          <span className="font-medium">{plan.current.title}</span>{' '}
          <span className="text-tertiary" dir="ltr">
            {timeRange(plan.current, locale, numerals)}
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
              <span className="text-tertiary">
                {t('focus.plan.length', { minutes: blockMinutes(view) })}
              </span>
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
