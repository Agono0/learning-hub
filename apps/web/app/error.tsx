'use client'

/**
 * Route-segment error boundary — renders inside the app shell when a page
 * throws. Offers a retry (reset this boundary) and a way back to the dashboard.
 */
import { useEffect } from 'react'
import { AlertTriangle, Home, RotateCcw } from 'lucide-react'
import { appLog } from '@/lib/log'
import { reportCrash } from '@/lib/telemetry'
import { CrashReportPrompt } from '@/components/CrashReportPrompt'
import { MotionSurface } from '@/motion'

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // report to the console so devtools/server logs keep the stack
    console.error(error)
    // Local diagnostics log: the error name only, never the stack or message.
    appLog.crash(error)
    // The same seam the shell boundary uses: off drops it, automatic posts it, review parks it and
    // the prompt below asks. A page crash is the common one, and the in-memory log above dies with
    // the tab, so this is the only way the crash reaches whoever maintains the app.
    void reportCrash(error, { component: 'app/error' }, { ask: true })
  }, [error])

  return (
    // Gentle pop: the celebrate card rises 8px + fades once on mount. SSR-safe —
    // ClayIn renders the final state server-side and animates client-side only
    // when motionOK() allows (reduced-motion / e-ink users never see it).
    <MotionSurface id="app.error" y={8}>
      <div className="panel celebrate mx-auto max-w-md space-y-4 py-10 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-status-warning-text" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
          <p className="mt-1 text-sm text-tertiary">
            An unexpected error interrupted this page. Your data is safe — try again.
          </p>
          {error.digest && <p className="mt-1 text-xs text-faint">digest: {error.digest}</p>}
        </div>
        <div className="flex items-center justify-center gap-2">
          <button className="btn" onClick={reset}>
            <RotateCcw className="h-4 w-4" /> Try again
          </button>
          <a href="/" className="btn-ghost">
            <Home className="h-4 w-4" /> Dashboard
          </a>
        </div>
        <CrashReportPrompt />
      </div>
    </MotionSurface>
  )
}
