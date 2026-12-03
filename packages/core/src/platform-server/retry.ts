/**
 * Delivery retry policy for outbound webhooks (spec PLAT-1774).
 *
 * The implementation of record delivers once, with a three-second timeout and
 * a logged failure: best-effort, never fatal. That is deliberate, and it means
 * the retry policy is a rule the server does not exercise today. It lives here
 * as data anyway, because the question "what happens when a webhook is down for
 * an hour" is asked every time somebody adds a subscriber, and the answer should
 * not have to be reverse-engineered from a `for` loop.
 *
 * The policy: at most five attempts, exponential backoff from one second, capped
 * at one minute, retrying only the failures that can plausibly succeed later.
 * A 4xx that is not 408 or 429 is the subscriber's own answer and is not retried;
 * retrying it would be a slow way of ignoring what they said.
 */

export interface RetryPolicy {
  /** Total attempts, including the first. */
  maxAttempts: number
  /** Delay before the second attempt. */
  baseDelayMs: number
  /** Ceiling for any single delay. */
  maxDelayMs: number
  /** Statuses that are worth another attempt. */
  retryableStatuses: readonly number[]
}

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 5,
  baseDelayMs: 1000,
  maxDelayMs: 60_000,
  retryableStatuses: [408, 429, 500, 502, 503, 504],
}

/** True when a response status is worth another attempt. */
export function isRetryableStatus(
  status: number | undefined,
  policy: RetryPolicy = DEFAULT_RETRY_POLICY,
): boolean {
  if (status === undefined) return true // a transport failure has no status, and may pass
  return policy.retryableStatuses.includes(status)
}

/**
 * The delay before attempt `attempt` (1 = the first retry).
 *
 * Exponential, capped, and without jitter: jitter is a decision for a caller
 * that knows whether it is one of many clients, and a pure function that
 * invented randomness could not be tested.
 */
export function delayBeforeAttempt(
  attempt: number,
  policy: RetryPolicy = DEFAULT_RETRY_POLICY,
): number {
  if (attempt < 1) return 0
  const raw = policy.baseDelayMs * 2 ** (attempt - 1)
  return Math.min(raw, policy.maxDelayMs)
}

/** The full schedule of delays for a policy, which is what a test can pin. */
export function retrySchedule(policy: RetryPolicy = DEFAULT_RETRY_POLICY): number[] {
  const delays: number[] = []
  for (let attempt = 1; attempt < policy.maxAttempts; attempt++) {
    delays.push(delayBeforeAttempt(attempt, policy))
  }
  return delays
}

/** Total time a policy can spend waiting, excluding the requests themselves. */
export function totalWaitMs(policy: RetryPolicy = DEFAULT_RETRY_POLICY): number {
  return retrySchedule(policy).reduce((sum, delay) => sum + delay, 0)
}

export type DeliveryOutcome =
  | { kind: 'delivered'; status: number }
  | { kind: 'retry'; status: number | undefined; delayMs: number }
  | { kind: 'give-up'; status: number | undefined; reason: 'not-retryable' | 'attempts-exhausted' }

/**
 * What to do after one attempt.
 *
 * `attempt` is the attempt that just finished, counting from 1. A 2xx is a
 * delivery; a retryable failure inside the budget is a retry with its delay; a
 * non-retryable failure, or a retryable one with the budget spent, is a give-up
 * that says which of the two it was.
 */
export function afterAttempt(
  status: number | undefined,
  attempt: number,
  policy: RetryPolicy = DEFAULT_RETRY_POLICY,
): DeliveryOutcome {
  if (status !== undefined && status >= 200 && status < 300) return { kind: 'delivered', status }
  if (!isRetryableStatus(status, policy))
    return { kind: 'give-up', status, reason: 'not-retryable' }
  if (attempt >= policy.maxAttempts)
    return { kind: 'give-up', status, reason: 'attempts-exhausted' }
  return { kind: 'retry', status, delayMs: delayBeforeAttempt(attempt, policy) }
}
