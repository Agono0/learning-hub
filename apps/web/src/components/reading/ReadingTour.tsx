'use client'

/**
 * Reader tour (spec 18/49 WLC-007): a few steps, skippable, keyboard friendly. Focus moves to the
 * step heading when it opens or changes, Escape skips, arrows move (flipped for right to left), and a
 * replay resets only the tour's own position.
 */
import React, { useEffect, useRef } from 'react'
import {
  TOUR_STEPS,
  nextStep,
  previousStep,
  skipTour,
  tourKey,
  type TourState,
} from '@learning-hub/core/firstread/tour'
import './reading-lane-catalogs'

export function ReadingTour({
  state,
  onChange,
  rtl,
  t,
}: {
  state: TourState
  onChange: (next: TourState) => void
  rtl: boolean
  t: (key: string, params?: Record<string, string | number>) => string
}) {
  const heading = useRef<HTMLHeadingElement | null>(null)
  useEffect(() => {
    if (state.step !== null) heading.current?.focus()
  }, [state.step])

  if (state.step === null) return null
  const id = TOUR_STEPS[state.step]!
  const last = state.step === TOUR_STEPS.length - 1
  return (
    <section
      role="region"
      aria-label={t('wlc.tour.title')}
      data-testid="reading-tour"
      className="rounded-xl border border-ac-text/20 p-4"
      onKeyDown={(e) => {
        const next = tourKey(state, e.key, rtl)
        if (next) {
          e.preventDefault()
          onChange(next)
        }
      }}
    >
      <p className="text-xs text-tertiary">
        {t('wlc.tour.progress', { step: state.step + 1, total: TOUR_STEPS.length })}
      </p>
      <h3 ref={heading} tabIndex={-1} className="mt-1 text-sm font-medium">
        {t(`wlc.tour.step.${id}.title`)}
      </h3>
      <p className="mt-1 text-sm text-secondary">{t(`wlc.tour.step.${id}.body`)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="min-h-11 rounded-lg px-3 text-sm disabled:opacity-40"
          disabled={state.step === 0}
          onClick={() => onChange(previousStep(state))}
        >
          {t('wlc.tour.back')}
        </button>
        <button
          type="button"
          className="min-h-11 rounded-lg bg-ac-text/10 px-3 text-sm font-medium"
          onClick={() => onChange(nextStep(state))}
        >
          {last ? t('wlc.tour.done') : t('wlc.tour.next')}
        </button>
        <button
          type="button"
          className="min-h-11 rounded-lg px-3 text-sm text-secondary"
          onClick={() => onChange(skipTour())}
        >
          {t('wlc.tour.skip')}
        </button>
      </div>
    </section>
  )
}
