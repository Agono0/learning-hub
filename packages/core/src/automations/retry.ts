/**
 * Failure classification and backoff (AUE-005, WHK-003; spec 14.5/14.6).
 *
 * Only transient failures are retried; a permanent one (bad parameters, missing target,
 * permission) is final the first time, because retrying cannot change the answer.
 * Backoff is exponential with jitter from an injected random source so tests are exact.
 */

export type FailureClass = 'transient' | 'permanent'

/** Retry schedule base delays in seconds (`proposal`): 1 min, 5 min, 30 min, 2 h, 6 h. */
export const RETRY_DELAYS_S = [60, 300, 1800, 7200, 21600] as const

export const MAX_ATTEMPTS = RETRY_DELAYS_S.length + 1

/** Classify by a status code or an error code string. Unknown means permanent: do not loop. */
export function classifyFailure(input: { status?: number; code?: string }): FailureClass {
  if (input.status !== undefined) {
    if (input.status === 408 || input.status === 429) return 'transient'
    if (input.status >= 500) return 'transient'
    return 'permanent'
  }
  const transient = ['timeout', 'network', 'unavailable', 'rate_limited', 'busy']
  return input.code !== undefined && transient.includes(input.code) ? 'transient' : 'permanent'
}

/**
 * Delay before attempt number `attempt` (1 is the first try and has no delay). Jitter is
 * +-20 percent of the base. `random` returns [0,1).
 */
export function backoffMs(attempt: number, random: () => number = Math.random): number | null {
  if (attempt <= 1) return 0
  const base = RETRY_DELAYS_S[attempt - 2]
  if (base === undefined) return null
  return Math.round(base * 1000 * (0.8 + random() * 0.4))
}

/** Keys whose values are secrets, by name. Matched case-insensitively on the whole key. */
const SECRET_KEY = /(secret|token|password|authorization|api[-_]?key|signature)/i

/**
 * Copy a value with secret-looking keys replaced, for run logs and delivery records
 * (AUE-005 rule 7): a log is read by many people, a secret by none.
 */
export function redactSecrets(value: unknown, depth = 0): unknown {
  if (depth > 8) return '[deep]'
  if (Array.isArray(value)) return value.map((v) => redactSecrets(v, depth + 1))
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = SECRET_KEY.test(k) ? '[redacted]' : redactSecrets(v, depth + 1)
    }
    return out
  }
  return value
}
