'use client'

import React from 'react'
import { classifyError } from '@learning-hub/core/errors'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { localizedFailureText } from '@/lib/localized-failure'
import { seatRefusalOf } from '@/lib/seat-refusal'
import { useAppTranslator } from '@/lib/use-app-translator'

/**
 * A load that failed, said in the person's language: names what did not load (already translated
 * by the caller), says what to do, and offers a retry when a retry can help. The classification is
 * the same one `LoadFailure` uses; only the words come from the catalog.
 */
export function LocalizedLoadFailure({
  error,
  what,
  onRetry,
  remedy,
  retryLabel,
}: {
  error: unknown
  /** The thing that did not load, already translated ("your goals"). */
  what: string
  onRetry?: () => void
  /** What happens next, in this page's own words. Omit it and the classified line is used instead. */
  remedy?: string
  /**
   * The retry's own name, when a page shows two failures at once: two buttons both called
   * "Try again" retry different requests, and nothing in the label says which.
   */
  retryLabel?: string
}) {
  const { t } = useAppTranslator()
  const online = typeof navigator === 'undefined' ? true : navigator.onLine
  // A seat refusal is not a failure (#7592): nothing was lost, a retry answers the same 403, and
  // the sentence names whose data it is. Drawn neutral, with no button.
  const seat = seatRefusalOf(error)
  if (seat !== null) {
    return (
      <Callout tone="neutral">
        <div data-testid="seat-refusal" className="flex flex-wrap items-center gap-2">
          <span>
            {seat === 'owner'
              ? t('s4.failure.seat.ownerOnly', { what })
              : t('s4.failure.seat.capability', { what })}
          </span>
        </div>
      </Callout>
    )
  }
  const { canRetry } = classifyError(error, { online })
  return (
    <Callout tone="danger">
      <div data-testid="localized-load-failure" className="flex flex-wrap items-center gap-2">
        <span>{localizedFailureText('load', error, what, t, remedy)}</span>
        {canRetry && onRetry ? (
          <Button type="button" variant="secondary" onClick={onRetry}>
            {retryLabel ?? t('s4.failure.retry')}
          </Button>
        ) : null}
      </div>
    </Callout>
  )
}
