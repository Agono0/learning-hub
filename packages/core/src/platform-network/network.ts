/**
 * @file network.ts
 * @description Network client rules shared by every platform (spec 25, PLAT-754..761).
 *
 * Pure and clock-injected. Classifies failures into distinct user-facing kinds, decides retries with
 * idempotency, tracks offline state from two signals with flap damping, and builds redacted request metrics.
 * A TLS failure never offers an insecure continue.
 */

export type NetworkFailureKind =
  | 'tls_expired'
  | 'tls_untrusted'
  | 'tls_mismatch'
  | 'tls_revoked'
  | 'tls_pin_failed'
  | 'tls_intercepted'
  | 'proxy_auth'
  | 'captive_portal'
  | 'offline'
  | 'timeout'
  | 'server_down'
  | 'other'

export interface FailureInput {
  /** Error name or code from the platform client, e.g. `CERT_HAS_EXPIRED`. */
  code?: string
  message?: string
  /** HTTP status when a response arrived. */
  status?: number
  /** Response content type, used to spot a portal login page. */
  contentType?: string
  /** True when the issuer chain names a known interception product or a private root. */
  privateRootIssuer?: boolean
}

const TLS_PATTERNS: [RegExp, NetworkFailureKind][] = [
  [/PIN(NING)?_?(FAIL|MISMATCH)|pin(ning)? (fail|mismatch)/i, 'tls_pin_failed'],
  [/CERT(IFICATE)?_?(HAS_)?EXPIRED|certificate has expired|ERR_CERT_DATE_INVALID/i, 'tls_expired'],
  [/CERT(IFICATE)?_?REVOKED|ERR_CERT_REVOKED/i, 'tls_revoked'],
  [/HOSTNAME_MISMATCH|ERR_CERT_COMMON_NAME_INVALID|altnames|does not match/i, 'tls_mismatch'],
  [
    /UNABLE_TO_VERIFY|SELF.SIGNED|DEPTH_ZERO|ERR_CERT_AUTHORITY_INVALID|UNTRUSTED|unknown ca/i,
    'tls_untrusted',
  ],
]

/** Classify one failure. A private-root issuer on an untrusted chain reads as interception guidance. */
export function classifyFailure(input: FailureInput): NetworkFailureKind {
  const text = `${input.code ?? ''} ${input.message ?? ''}`
  for (const [pattern, kind] of TLS_PATTERNS) {
    if (pattern.test(text)) {
      if (kind === 'tls_untrusted' && input.privateRootIssuer) return 'tls_intercepted'
      return kind
    }
  }
  if (input.status === 407) return 'proxy_auth'
  if (
    input.status !== undefined &&
    input.status >= 200 &&
    input.status < 400 &&
    (input.contentType ?? '').toLowerCase().includes('text/html')
  ) {
    // A cloud API call that answers with an HTML page is a portal login, not a server answer.
    return 'captive_portal'
  }
  if (/ETIMEDOUT|ECONNABORTED|timeout|timed out|AbortError/i.test(text)) return 'timeout'
  if (
    /ENOTFOUND|ECONNREFUSED|ENETUNREACH|EAI_AGAIN|ERR_INTERNET_DISCONNECTED|Failed to fetch|NetworkError/i.test(
      text,
    )
  ) {
    return 'offline'
  }
  if (input.status !== undefined && input.status >= 500) return 'server_down'
  return 'other'
}

/** TLS kinds never offer an insecure-continue option (PLAT-755 rule 3). */
export function isTlsFailure(kind: NetworkFailureKind): boolean {
  return kind.startsWith('tls_')
}

export function allowsInsecureContinue(_kind: NetworkFailureKind): false {
  return false
}

/** Kinds that count as server errors in metrics. A portal or an offline device is not the server's fault. */
export function countsAsServerError(kind: NetworkFailureKind): boolean {
  return kind === 'server_down' || kind === 'timeout'
}

/** A portal puts the app in a waiting state, not an error state (PLAT-756 rule 2). */
export function isWaitingState(kind: NetworkFailureKind): boolean {
  return kind === 'captive_portal' || kind === 'offline'
}

export type RequestClass = 'read' | 'mutate' | 'upload' | 'background'

export interface RetryPolicy {
  maxAttempts: number
  baseMs: number
  maxMs: number
}

/** Budgets per class (PLAT-760 rule 2, proposal: 3 attempts, exponential). */
export const RETRY_POLICIES: Record<RequestClass, RetryPolicy> = {
  read: { maxAttempts: 3, baseMs: 500, maxMs: 8000 },
  mutate: { maxAttempts: 3, baseMs: 500, maxMs: 8000 },
  upload: { maxAttempts: 4, baseMs: 1000, maxMs: 30000 },
  background: { maxAttempts: 5, baseMs: 2000, maxMs: 60000 },
}

export interface RetryInput {
  cls: RequestClass
  /** Zero-based count of attempts already made. */
  attempt: number
  status?: number
  failure?: NetworkFailureKind
  /** True when the request carries an idempotency key. */
  hasIdempotencyKey: boolean
  /** Retry-After in ms from a 429 or 503, if any. */
  retryAfterMs?: number
}

export type RetryDecision =
  | { retry: true; delayMs: number }
  | {
      retry: false
      reason: 'budget' | 'client_error' | 'not_retryable' | 'unsafe_without_key' | 'tls'
    }

/**
 * Decide a retry. 5xx and network errors retry, 4xx never retries unchanged (except 408 and 429), TLS never
 * retries, and a mutating request retries only with an idempotency key (PLAT-760 rules 1, 2 and 4).
 */
export function decideRetry(input: RetryInput): RetryDecision {
  const policy = RETRY_POLICIES[input.cls]
  if (input.attempt + 1 >= policy.maxAttempts) return { retry: false, reason: 'budget' }
  if (input.failure && isTlsFailure(input.failure)) return { retry: false, reason: 'tls' }
  const status = input.status
  if (status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 429) {
    return { retry: false, reason: 'client_error' }
  }
  const transient =
    input.failure === 'offline' ||
    input.failure === 'timeout' ||
    input.failure === 'server_down' ||
    (status !== undefined && (status >= 500 || status === 408 || status === 429))
  if (!transient) return { retry: false, reason: 'not_retryable' }
  if (input.cls === 'mutate' && !input.hasIdempotencyKey)
    return { retry: false, reason: 'unsafe_without_key' }
  const exp = Math.min(policy.baseMs * 2 ** input.attempt, policy.maxMs)
  const delay = Math.max(exp, Math.min(input.retryAfterMs ?? 0, policy.maxMs))
  return { retry: true, delayMs: delay }
}

/** Offline needs the platform signal and a probe failure to agree (PLAT-759 rule 1). */
export type ConnectivityState = 'online' | 'offline' | 'server_down'

export function connectivityFrom(signals: {
  platformOnline: boolean
  probeReachable: boolean
  apiReachable: boolean
}): ConnectivityState {
  if (!signals.platformOnline && !signals.probeReachable) return 'offline'
  // The device reaches the network but our API does not answer: the server, not the client.
  if (signals.probeReachable && !signals.apiReachable) return 'server_down'
  return 'online'
}

export const FLAP_LIMIT = 4
export const FLAP_WINDOW_MS = 60_000

export interface FlapState {
  stable: ConnectivityState
  transitions: number[]
}

/**
 * Hold state changes while the connection flaps (PLAT-759 rule 3, proposal: 4 transitions per minute). The
 * visible state stays put until the link has been quiet for a full window.
 */
export function applyConnectivity(
  state: FlapState,
  observed: ConnectivityState,
  nowMs: number,
): { state: FlapState; changed: boolean } {
  const recent = state.transitions.filter((t) => nowMs - t < FLAP_WINDOW_MS)
  if (observed === state.stable)
    return { state: { stable: state.stable, transitions: recent }, changed: false }
  const transitions = [...recent, nowMs]
  if (transitions.length >= FLAP_LIMIT) {
    return { state: { stable: state.stable, transitions }, changed: false }
  }
  return { state: { stable: observed, transitions }, changed: true }
}

export interface RequestMetric {
  host: string
  cls: RequestClass
  latencyMs: number
  outcome: 'ok' | NetworkFailureKind
  slow: boolean
}

export const SLOW_REQUEST_MS = 5000

/** Build a metric from a URL. Only the host is kept: never the path, query or body (PLAT-761 rule 1). */
export function buildRequestMetric(input: {
  url: string
  cls: RequestClass
  latencyMs: number
  outcome: 'ok' | NetworkFailureKind
}): RequestMetric {
  let host = 'unknown'
  try {
    host = new URL(input.url).hostname.toLowerCase() || 'unknown'
  } catch {
    // Unparseable URLs keep the placeholder; nothing from the string is retained.
  }
  const latency = Number.isFinite(input.latencyMs) ? Math.max(0, Math.round(input.latencyMs)) : 0
  return {
    host,
    cls: input.cls,
    latencyMs: latency,
    outcome: input.outcome,
    slow: latency > SLOW_REQUEST_MS,
  }
}

/** A stable idempotency key for one logical mutation, reused on every retry of it. */
export function idempotencyKey(randomHex: string): string {
  return `idem-${randomHex
    .replace(/[^a-f0-9]/gi, '')
    .slice(0, 32)
    .toLowerCase()}`
}
