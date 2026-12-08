/**
 * @file server.ts
 * @description Server-side crash capture (spec 27.17, ENC-164).
 *
 * The client has a consent mode because a device belongs to a person. A server does not: what it
 * reports is its own failure, so the gate here is the operator's configuration (the DSN, or
 * `TELEMETRY_OFF`), not a consent mode. What it may carry is the same allow list the client payload
 * uses: an error name, a redacted message, a redacted stack, a route pattern and a method. No
 * request body, no header, no query string, no user id.
 *
 * Every function returns void and swallows its own failure. A collector that is down must never
 * fail a request that has already failed, and a server that buffered reports would need a place to
 * keep them across a restart; it does not have one, so a crash with nowhere to go is one line on
 * the console and nothing else.
 */
import { parseTelemetryConfig } from './config'
import { buildErrorEvent, newEventId } from './event'
import {
  sendErrorEvent,
  sendTransaction,
  sampled,
  type TelemetryFetch,
  type TransactionEvent,
} from './transport'
import {
  crashFingerprint,
  shouldReportCrash,
  CRASH_DEDUPE_WINDOW_MS,
} from '../platform-telemetry/index'

/** An id-shaped path segment becomes `:id`, so a route pattern travels and a record id does not. */
const ID_SEGMENT = new RegExp(
  '^(?:' +
    '\\d+' +
    '|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' +
    '|[0-9a-f]{16,}' +
    '|[A-Za-z0-9_-]{20,}' +
    '|(?=(?:[^0-9]*[0-9]){2})[A-Za-z0-9_-]{10,}' +
    ')$',
  'i',
)

/** A path that is safe to send: no query string, and no id in a segment. */
export function scrubRoutePath(path: string): string {
  const cut = path.split('?')[0]?.split('#')[0] ?? ''
  const clean = cut.startsWith('/') ? cut : `/${cut}`
  return clean
    .split('/')
    .map((segment) => (segment && ID_SEGMENT.test(segment) ? ':id' : segment))
    .join('/')
}

function hex(bytes: number): string {
  const out: string[] = []
  for (let i = 0; i < bytes; i++)
    out.push(
      Math.floor(Math.random() * 256)
        .toString(16)
        .padStart(2, '0'),
    )
  return out.join('')
}

/** 32 hex characters, the shape the protocol wants for an event id. */
export function randomEventId(): string {
  return newEventId()
}

export interface ServerReporterOptions {
  /** The process environment. Read once, at construction. */
  env: Record<string, string | undefined>
  /** The platform's fetch, injected so this module stays runtime-neutral. */
  fetchImpl: TelemetryFetch
  /** Used for the release when `GLITCHTIP_RELEASE` is unset. */
  appVersion?: string
  /** Injectable clock, so the dedupe window is testable. */
  now?: () => number
  /** How long a send may take before it is abandoned. */
  timeoutMs?: number
}

export interface ServerErrorInput {
  error: unknown
  /** The route pattern, already scrubbed by the caller or by `scrubRoutePath`. */
  route?: string
  method?: string
  /** Which capture point this is: `withRoute`, `process`, `dispatch`. */
  component?: string
}

export interface ServerTransactionInput {
  route: string
  method: string
  ms: number
  status: number
}

export interface ServerReporter {
  /** Whether a DSN is configured and telemetry is not switched off. */
  enabled: boolean
  reportError(input: ServerErrorInput): void
  recordTransaction(input: ServerTransactionInput): void
}

/**
 * A reporter bound to one process's configuration.
 *
 * Two processes means two reporters: `apps/web` and `apps/server` each build one, and neither can
 * see the other's dedupe cache. That is the point of a per-process cache, not a limitation.
 */
export function serverReporter(options: ServerReporterOptions): ServerReporter {
  const config = parseTelemetryConfig(options.env, options.appVersion ?? '')
  const now = options.now ?? Date.now
  const timeoutMs = options.timeoutMs ?? 2000
  const sent = new Map<string, number>()

  const glitchTip = config.off ? null : config.glitchTip

  return {
    enabled: Boolean(glitchTip),

    reportError(input: ServerErrorInput): void {
      if (!glitchTip) return
      try {
        const event = buildErrorEvent({
          error: input.error,
          platform: 'node',
          release: glitchTip.release,
          environment: glitchTip.environment,
          ...(input.route ? { transaction: input.route } : {}),
          tags: {
            ...(input.component ? { component: input.component } : {}),
            ...(input.route ? { route: input.route } : {}),
            ...(input.method ? { method: input.method } : {}),
          },
        })
        if (!event) return

        // The same 60-second rule the client uses: one crash loop is one report.
        const at = now()
        const key = crashFingerprint(
          event.exception.values[0]?.type ?? 'Error',
          event.exception.values[0]?.value ?? '',
        )
        if (!shouldReportCrash(sent.get(key), at, CRASH_DEDUPE_WINDOW_MS)) return
        sent.set(key, at)
        if (sent.size > 200) {
          for (const [k, when] of sent) {
            if (at - when >= CRASH_DEDUPE_WINDOW_MS) sent.delete(k)
          }
        }

        void sendErrorEvent(glitchTip.dsn, event, options.fetchImpl, { timeoutMs })
      } catch {
        // A reporter that throws is worse than a report that is lost.
      }
    },

    recordTransaction(input: ServerTransactionInput): void {
      if (!glitchTip || glitchTip.tracesSampleRate <= 0) return
      try {
        const eventId = randomEventId()
        if (!sampled(eventId, glitchTip.tracesSampleRate)) return
        const end = now()
        const transaction: TransactionEvent = {
          event_id: eventId,
          type: 'transaction',
          transaction: input.route,
          start_timestamp: end - Math.max(0, input.ms),
          timestamp: end,
          platform: 'node',
          release: glitchTip.release,
          environment: glitchTip.environment,
          contexts: {
            trace: {
              trace_id: randomEventId(),
              span_id: hex(8),
              op: 'http.server',
              status: input.status >= 500 ? 'internal_error' : 'ok',
            },
          },
          tags: { route: input.route, method: input.method, status: String(input.status) },
          measurements: { duration: { value: Math.max(0, input.ms), unit: 'millisecond' } },
        }
        void sendTransaction(glitchTip.dsn, transaction, options.fetchImpl, { timeoutMs })
      } catch {
        // Same rule as above: a lost span is cheaper than a broken request.
      }
    },
  }
}
