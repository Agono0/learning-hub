'use client'

/**
 * Pre-session countdown (AMB-2701): a few seconds between pressing
 * start and the timer running. Any key or tap starts immediately
 * (rule 2); the count is announced as a live region (rule 5); the
 * countdown makes no sound on its own (rule 3); leaving the screen
 * cancels (rule 6 - the page unmounts this overlay and calls
 * cancelCountdown).
 */

import { useEffect } from 'react'
import { useAppTranslator } from '@/lib/use-app-translator'

interface Props {
  remainingSeconds: number
  onSkip(): void
  locale: string
}

export function CountdownOverlay({ remainingSeconds, onSkip, locale }: Props) {
  const { t } = useAppTranslator(locale)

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
      <span
        className="text-7xl font-bold tabular-nums"
        role="status"
        aria-live="assertive"
        aria-label={t('focus.countdown.aria', { n: String(remainingSeconds) })}
      >
        {remainingSeconds}
      </span>
      <span className="text-sm text-tertiary">{t('focus.countdown.skip')}</span>
    </button>
  )
}
