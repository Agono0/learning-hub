'use client'

/**
 * The focus clock (AMB-3005, spec 08 file 30): the remaining time on the running session.
 *
 * `packages/core/src/focus/clock/clock-a11y.ts` holds the rules and, until this component
 * existed, nothing in the app consulted them: the session screen printed `mm:ss` in a bare
 * `div`. Three of the rules now reach the browser here.
 *
 * - Rule 2 (`clockAccessibility`): the clock is text with a label and never announces its own
 *   changes. The visible digits are `aria-hidden` and a visually hidden sentence carries the
 *   time, so a screen reader reads "Time remaining 12:34" when the user reaches it and says
 *   nothing when the second changes. `rule.live` is `false`, and this file never renders a live
 *   region around the clock.
 * - Rule 5 (`clockScale`): the clock follows the app's text size up to 200% and stops there,
 *   read from the `--lh-font-scale` property the appearance applier already writes.
 * - Rule 7 (`secondsUpdateStyle`): under reduced motion the seconds step, they never sweep.
 */
import React, { useEffect, useState } from 'react'

import {
  clockAccessibility,
  clockScale,
  secondsUpdateStyle,
} from '@learning-hub/core/focus/clock/clock-a11y'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { formatElapsed } from '@learning-hub/core/i18n/format-dates'
import { currentNumerals } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'

/** The text size in effect: the app writes it as a multiplier on `--lh-font-scale`. */
function readFontScale(): number {
  if (typeof window === 'undefined') return 1
  const raw = Number(getComputedStyle(document.documentElement).getPropertyValue('--lh-font-scale'))
  return Number.isFinite(raw) && raw > 0 ? raw : 1
}

export interface FocusClockProps {
  secondsLeft: number
  locale: string
  className?: string
  /** Overrides the app text size; the page leaves it out. */
  textScale?: number
  /** Overrides the media query; the page leaves it out. */
  reducedMotion?: boolean
}

export function FocusClock({
  secondsLeft,
  locale,
  className,
  textScale,
  reducedMotion,
}: FocusClockProps) {
  const { t } = useAppTranslator(locale)
  const prefersReducedMotion = useReducedMotion()
  // Read after mount: the server cannot see the property, and the first client frame must match
  // the server markup.
  const [appScale, setAppScale] = useState(1)
  useEffect(() => setAppScale(readFontScale()), [])

  // The remaining time in the reader's digits: a timer is a quantity, so an Arabic-Indic reader
  // meets ٢٥:٠٠ here rather than Latin digits beside Arabic-Indic everywhere else.
  const text = formatElapsed(Math.max(0, Math.floor(secondsLeft)), locale, currentNumerals())
  const rule = clockAccessibility(text)
  const scale = clockScale(textScale ?? appScale)
  const update = secondsUpdateStyle(reducedMotion ?? prefersReducedMotion)

  return (
    <p
      className={className}
      style={{ fontSize: `${scale}em` }}
      data-clock-live={rule.live ? 'true' : 'false'}
      data-clock-update={update}
    >
      <span className="sr-only">{t('focus.clock.label', { time: text })}</span>
      <span aria-hidden="true" className="tabular-nums">
        {text}
      </span>
    </p>
  )
}
