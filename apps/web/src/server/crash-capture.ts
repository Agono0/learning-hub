/**
 * Server-side crash capture for the Next process (spec 27.17, ENC-164).
 *
 * One reporter for the whole process. `withRoute` reports the errors its catch turns into a JSON
 * 500, and `instrumentation.ts` reports what escapes every request. The gate is the operator's
 * environment, not a consent mode: a server has no device setting to read, and what it reports is
 * its own failure. The payload carries a route pattern, a method and a redacted message, never a
 * body, a header or a query string.
 *
 * Nothing here throws or is awaited. A request that has already failed must not fail again because
 * the collector is down.
 */
import { scrubRoutePath, serverReporter } from '@learning-hub/core/telemetry'
import { APP_VERSION } from '@/lib/updates'

const reporter = serverReporter({
  env: process.env,
  fetchImpl: (url, init) => fetch(url, init),
  appVersion: APP_VERSION || 'dev',
})

/** Whether a DSN is configured and telemetry is not switched off. */
export const serverCrashCaptureEnabled = reporter.enabled

export interface ServerErrorReport {
  error: unknown
  /** The request path; it is scrubbed here, so the caller can pass the raw one. */
  route?: string
  method?: string
  /** Which capture point this is: `withRoute`, `process`, `dispatch`. */
  component?: string
}

export function reportServerError(input: ServerErrorReport): void {
  reporter.reportError({
    error: input.error,
    ...(input.route ? { route: scrubRoutePath(input.route) } : {}),
    ...(input.method ? { method: input.method } : {}),
    ...(input.component ? { component: input.component } : {}),
  })
}

export function recordServerTransaction(input: {
  route: string
  method: string
  ms: number
  status: number
}): void {
  reporter.recordTransaction({ ...input, route: scrubRoutePath(input.route) })
}
