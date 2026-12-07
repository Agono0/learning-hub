'use client'

/**
 * Segment error boundary for /tasks (#2896).
 *
 * The page already handles a read that fails: `loadError` and `LocalizedLoadFailure` say the list
 * could not be loaded and offer a retry. What it had no answer for is a render that throws - and
 * without a boundary here that throw unwinds to the app-wide one, which replaces the whole shell
 * with "Something went wrong" for a defect confined to this route.
 *
 * So this boundary does the smallest useful thing: it keeps the person inside the app, says the
 * same localized sentence the page says when the list cannot be read, and offers a retry that
 * re-renders the segment rather than reloading the tab. The crash is logged and reported through
 * the same seam `app/error.tsx` uses, so it reaches whoever maintains the app.
 */
import { useEffect } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { appLog } from '@/lib/log'
import { reportCrash } from '@/lib/telemetry'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function TasksError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const { t } = useAppTranslator()

  useEffect(() => {
    // Console for devtools and server logs; the local diagnostics log keeps the error name only.
    console.error(error)
    appLog.crash(error)
    void reportCrash(error, { component: 'app/tasks/error' }, { ask: true })
  }, [error])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
      <LocalizedLoadFailure
        error={error}
        what={t('s4.failure.what.tasks')}
        onRetry={reset}
      />
    </div>
  )
}
