/**
 * Crash capture for the headless REST server (spec 27.17, ENC-164).
 *
 * The same reporter the Next process uses, with this process's own environment. Before this the
 * server had no capture at all: a thrown handler was a 500 and one line on the console.
 *
 * The gate is the operator's environment (`GLITCHTIP_DSN`, or `TELEMETRY_OFF`), not a consent mode,
 * because a server has no device setting to read. The payload carries a route pattern, a method and
 * a redacted message; no body, no header, no query string, no principal.
 */
import { scrubRoutePath, serverReporter } from '@learning-hub/core/telemetry'

const reporter = serverReporter({
  env: process.env,
  fetchImpl: (url, init) => fetch(url, init),
  appVersion: process.env.LH_APP_VERSION || 'dev',
})

/** Whether a DSN is configured and telemetry is not switched off. */
export const crashCaptureEnabled = reporter.enabled

export function reportServerError(input: {
  error: unknown
  route?: string
  method?: string
  component?: string
}): void {
  reporter.reportError({
    error: input.error,
    ...(input.route ? { route: scrubRoutePath(input.route) } : {}),
    ...(input.method ? { method: input.method } : {}),
    ...(input.component ? { component: input.component } : {}),
  })
}
