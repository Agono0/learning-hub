/**
 * The two POSTs telemetry makes, and nothing else.
 *
 * Fetch is injected rather than imported: the same code runs in a browser, in the Next server, in
 * the headless REST server and in the Cloudflare Worker, and each of those has its own reason to
 * use its own fetch (the Tauri webview needs the native bridge, see `apps/web/src/server/net.ts`).
 *
 * Every function here is fire-and-forget and never throws: telemetry that can fail a request is
 * telemetry that will, on the day the collector is down.
 */
import type { TelemetryDsn } from './config'
import type { SentryEvent } from './event'

/** The slice of fetch this module needs. A real `fetch` satisfies it. */
export type TelemetryFetch = (
  url: string,
  init: {
    method: 'POST'
    headers: Record<string, string>
    body: string
    signal?: AbortSignal
  },
) => Promise<{ ok: boolean; status: number }>

export interface SendOptions {
  /** Abort after this long, so a hanging collector cannot hold a page or a request open. */
  timeoutMs?: number
}

/** The `X-Sentry-Auth` header the store endpoint expects. */
export function sentryAuthHeader(dsn: TelemetryDsn): string {
  return [
    'Sentry sentry_version=7',
    `sentry_key=${dsn.publicKey}`,
    'sentry_client=learning-hub-telemetry/1',
  ].join(', ')
}

function signalFor(timeoutMs: number): AbortSignal | undefined {
  if (typeof AbortSignal === 'undefined') return undefined
  const withTimeout = AbortSignal as typeof AbortSignal & {
    timeout?: (ms: number) => AbortSignal
  }
  return typeof withTimeout.timeout === 'function' ? withTimeout.timeout(timeoutMs) : undefined
}

/** One error event to GlitchTip's store endpoint. Resolves true when the collector took it. */
export async function sendErrorEvent(
  dsn: TelemetryDsn,
  event: SentryEvent,
  fetchImpl: TelemetryFetch,
  options: SendOptions = {},
): Promise<boolean> {
  try {
    const response = await fetchImpl(dsn.storeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sentry-Auth': sentryAuthHeader(dsn),
      },
      body: JSON.stringify(event),
      signal: signalFor(options.timeoutMs ?? 4000),
    })
    return response.ok
  } catch {
    return false
  }
}

/** A transaction event: one HTTP route, its duration, and nothing about its payload. */
export interface TransactionEvent {
  event_id: string
  type: 'transaction'
  transaction: string
  start_timestamp: number
  timestamp: number
  platform: 'node' | 'javascript'
  release: string
  environment: string
  contexts: {
    trace: { trace_id: string; span_id: string; op: string; status?: string }
  }
  tags: Record<string, string>
  measurements: Record<string, { value: number; unit: 'millisecond' }>
}

/**
 * A transaction goes to the envelope endpoint, which is where the Sentry protocol carries anything
 * that is not an error. The body is three newline-separated JSON lines: the envelope header, the
 * item header, the transaction.
 */
export async function sendTransaction(
  dsn: TelemetryDsn,
  transaction: TransactionEvent,
  fetchImpl: TelemetryFetch,
  options: SendOptions = {},
): Promise<boolean> {
  try {
    const envelopeUrl = dsn.storeUrl.replace(/\/store\/?$/, '/envelope/')
    const body = [
      JSON.stringify({ event_id: transaction.event_id, sent_at: new Date().toISOString() }),
      JSON.stringify({ type: 'transaction', length: JSON.stringify(transaction).length }),
      JSON.stringify(transaction),
    ].join('\n')
    const response = await fetchImpl(envelopeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': sentryAuthHeader(dsn),
      },
      body,
      signal: signalFor(options.timeoutMs ?? 4000),
    })
    return response.ok
  } catch {
    return false
  }
}

/** Deterministic sampling: the same request does not flip between sampled and not. */
export function sampled(id: string, rate: number): boolean {
  if (rate <= 0) return false
  if (rate >= 1) return true
  // The last 8 hex characters of an event id are 32 bits of the id, used as the sampling bucket.
  const bucket = Number.parseInt(id.slice(-8), 16)
  if (!Number.isFinite(bucket)) return false
  return bucket / 0xffffffff < rate
}
