'use client'

/**
 * Time slider (spec 05.23 KNW-371): moves the graph to a past date with
 * day steps. Arrow keys move one day, Shift+Arrow one week, PageUp/Down
 * one month (rule 5); Today jumps to the end (rule 6). The current date
 * shows above the slider in the user calendar (rule 4). Dates before the
 * log start raise the incomplete-history notice (rule 8). In RTL the
 * slider mirrors so the past sits on the right (Arabic note in the
 * spec); the aria labels say so.
 */
import React from 'react'
import { useDocumentDirection } from '@/lib/use-direction'
import { useResolvedLocale } from '@/lib/use-resolved-locale'
import { arrowStep } from '@learning-hub/core/i18n/rtl-interaction'
import { formatDate } from '@learning-hub/core/i18n/index'
import './graph-lane-catalogs'

export type Translate = (key: string, vars?: Record<string, string | number>) => string

export interface TimeSliderProps {
  t: Translate
  /** BCP 47 tag for the date labels. Without it the browser's own order is used, which puts a
   * Latin-ordered date on an Arabic page. */
  locale?: string
  /** Day bounds as unix ms: the first event and today. */
  from: number
  to: number
  /** Current position as unix ms (clamped to a UTC day). */
  value: number
  onChange: (at: number) => void
  incomplete: boolean
}

const DAY = 24 * 60 * 60 * 1000

export function dayFloor(at: number): number {
  const d = new Date(at)
  d.setUTCHours(0, 0, 0, 0)
  return d.getTime()
}

export function dayCount(from: number, to: number): number {
  return Math.max(0, Math.round((dayFloor(to) - dayFloor(from)) / DAY))
}

/** Keyboard steps (KNW-371 rule 5): day, week with Shift, month on Page keys. */
export function stepKey(
  key: string,
  shift: boolean,
  direction: 'ltr' | 'rtl' = 'ltr',
): number | 'month' | null {
  const step = arrowStep(key, direction)
  if (step) return (step === 'forward' ? 1 : -1) * (shift ? 7 : 1)
  if (key === 'PageUp' || key === 'PageDown') return 'month'
  return null
}

export function TimeSlider({ t, locale, from, to, value, onChange, incomplete }: TimeSliderProps) {
  const resolvedLocale = useResolvedLocale(locale)
  // The track mirrors in Arabic (KNW-371), so the keys have to mirror with it.
  const direction = useDocumentDirection()
  const days = dayCount(from, to)
  const index = Math.min(days, Math.max(0, dayCount(from, value)))
  const setIndex = (i: number) => onChange(dayFloor(from) + Math.min(days, Math.max(0, i)) * DAY)

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = stepKey(e.key, e.shiftKey, direction)
    if (step === null) return
    e.preventDefault()
    if (step === 'month') {
      const d = new Date(dayFloor(from) + index * DAY)
      d.setUTCMonth(d.getUTCMonth() + (e.key === 'PageUp' ? 1 : -1))
      onChange(Math.min(dayFloor(to), Math.max(dayFloor(from), d.getTime())))
      return
    }
    setIndex(index + step)
  }

  return (
    <div className="text-sm" data-testid="graph-time-slider">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="graph-time-slider-input" className="font-medium">
          {t('graph.history.date-label')}
        </label>
        <span className="text-neutral-600 dark:text-neutral-300" aria-live="polite">
          {formatDate(new Date(dayFloor(from) + index * DAY), resolvedLocale)}
        </span>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <input
          id="graph-time-slider-input"
          type="range"
          min={0}
          max={days}
          step={1}
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
          onKeyDown={onKeyDown}
          aria-label={t('graph.history.slider')}
          aria-valuetext={formatDate(new Date(dayFloor(from) + index * DAY), resolvedLocale)}
          className="w-full"
        />
        {/* #2949: at the last day this control has nowhere to move to, and a press that changes
            nothing reads as a dead button. Disabled, it says so instead of looking broken. */}
        <button
          type="button"
          onClick={() => setIndex(days)}
          disabled={index >= days}
          className="rounded border border-neutral-300 px-2 py-0.5 disabled:opacity-50 dark:border-neutral-700"
        >
          {t('graph.history.today')}
        </button>
      </div>
      {incomplete && (
        <p className="mt-1 text-xs text-status-warning-text" role="status">
          {t('graph.history.incomplete')}
        </p>
      )}
    </div>
  )
}
