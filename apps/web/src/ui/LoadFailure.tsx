'use client'

import { Button } from './Button'
import { Callout } from './Feedback'
import { loadFailureNotice } from '@/lib/load-failure'

/**
 * The honest answer to a load that failed: name what did not load, say whether a retry
 * can help, and offer the retry. Without this a failed query looks like an empty page,
 * which reads as "you have nothing here" instead of "we could not reach the server".
 */
export function LoadFailure({
  error,
  what,
  onRetry,
}: {
  error: unknown
  what: string
  onRetry?: () => void
}) {
  const notice = loadFailureNotice(error, {
    what,
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
  })
  return (
    <Callout tone={notice.tone} title={notice.title}>
      <div className="flex flex-wrap items-center gap-2">
        <span>{notice.description}</span>
        {notice.canRetry && onRetry ? (
          <Button type="button" variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </div>
    </Callout>
  )
}
