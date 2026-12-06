'use client'

import React from 'react'
import { classifyError } from '@learning-hub/core/errors'
import { Button, Callout } from '@/ui'
import { localizedFailureText } from '@/lib/localized-failure'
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
}: {
  error: unknown
  /** The thing that did not load, already translated ("your goals"). */
  what: string
  onRetry?: () => void
  /** What happens next, in this page's own words. Omit it and the classified line is used instead. */
  remedy?: string
}) {
  const { t } = useAppTranslator()
  const online = typeof navigator === 'undefined' ? true : navigator.onLine
  const { canRetry } = classifyError(error, { online })
  return (
    <Callout tone="danger">
      <div data-testid="localized-load-failure" className="flex flex-wrap items-center gap-2">
        <span>{localizedFailureText('load', error, what, t, remedy)}</span>
        {canRetry && onRetry ? (
          <Button type="button" variant="secondary" onClick={onRetry}>
            {t('s4.failure.retry')}
          </Button>
        ) : null}
      </div>
    </Callout>
  )
}
