'use client'

/**
 * Pre-session countdown (AMB-2701): a few seconds between pressing
 * start and the timer running. Any key or tap starts immediately
 * (rule 2); the count is announced as a live region (rule 5); the
 * countdown makes no sound on its own (rule 3); leaving the screen
 * cancels (rule 6 - the page unmounts this overlay and calls
 * cancelCountdown).
 *
 * Accessibility (PLAT-763 rule 1, PLAT-914 rule 3): the count is announced through the app's live
 * announcer, politely, and at most once per `ANNOUNCEMENT_RATE_LIMIT_MS`. The number used to be its
 * own `aria-live="assertive"` region, which interrupted whatever a screen-reader user was hearing
 * once a second for the length of the countdown. The rate comes from the platform rule, not from a
 * second number chosen here.
 */

import React, { useEffect, useRef } from 'react'
import {
  ANNOUNCEMENT_RATE_LIMIT_MS,
  announcementPriority,
} from '@learning-hub/core/platform-accessibility'
import { useAnnounce } from '@/ui/LiveAnnouncer'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'

interface Props {
  remainingSeconds: number
  onSkip(): void
  locale: string
}

export function CountdownOverlay({ remainingSeconds, onSkip, locale }: Props) {
  const { t } = useAppTranslator(locale)
  const announce = useAnnounce()
  const lastAnnouncedAt = useRef(0)

  useEffect(() => {
    const now = Date.now()
    if (now - lastAnnouncedAt.current < ANNOUNCEMENT_RATE_LIMIT_MS) return
    lastAnnouncedAt.current = now
    announce(
      t('focus.countdown.aria', { n: String(remainingSeconds) }),
      announcementPriority(false),
    )
  }, [remainingSeconds, announce, t])

  useEffect(() => {
    const onKey = () => onSkip()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onSkip])

  return (
    <button
      type="button"
      onClick={onSkip}
      className="panel flex w-full flex-col items-center gap-2 p-10 text-center"
      aria-label={t('focus.countdown.skip')}
    >
      <span className="text-7xl font-bold tabular-nums" aria-hidden="true">
        {remainingSeconds}
      </span>
      <span className="text-sm text-tertiary">{t('focus.countdown.skip')}</span>
    </button>
  )
}
