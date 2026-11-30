/**
 * Wrong passphrase attempts (spec 27.106, ENC-1044 and ENC-1045).
 *
 * Each wrong passphrase raises the wait before the next try, and the wait is kept on the device
 * (ENC-1044 rule 1). The first three tries have no wait and the fourth waits five seconds, then each
 * later one doubles up to fifteen minutes (rules 1 and 2). The counter survives a restart (rule 5) and
 * a right passphrase resets it (rule 6). The wait is measured from a monotonic reading plus the boot
 * id, so a clock change cannot shorten it (ENC-1045 rules 1 and 3): a different boot id means the full
 * wait applies (rule 4), and never more than fifteen minutes because of a clock change (rule 5).
 */

export const FREE_TRIES = 3
export const BASE_WAIT_MS = 5_000
export const MAX_WAIT_MS = 15 * 60 * 1000

export interface AttemptState {
  /** How many wrong tries have been recorded since the last success. */
  failures: number
  /** Monotonic reading at which the next try is allowed, or null when a try is allowed now. */
  nextAllowedAt: number | null
  /** The boot the reading belongs to, so a reboot can be told from a clock change. */
  bootId: string | null
}

export const EMPTY_ATTEMPTS: AttemptState = { failures: 0, nextAllowedAt: null, bootId: null }

/** ENC-1044 rules 1 and 2: nothing for the first three, then five seconds doubling to fifteen minutes. */
export function waitForFailures(failures: number): number {
  if (failures <= FREE_TRIES) return 0
  const doublings = failures - FREE_TRIES - 1
  return Math.min(BASE_WAIT_MS * 2 ** doublings, MAX_WAIT_MS)
}

/** Record a wrong try: the counter rises and the next allowed reading moves out. */
export function registerFailure(
  state: AttemptState,
  monotonicNow: number,
  bootId: string,
): AttemptState {
  const failures = state.failures + 1
  const wait = waitForFailures(failures)
  return {
    failures,
    nextAllowedAt: wait === 0 ? null : monotonicNow + wait,
    bootId,
  }
}

/**
 * How long is left before a try is allowed. A different boot id means the monotonic reading cannot be
 * compared, so the full wait for the current count applies (ENC-1045 rule 4), capped at fifteen
 * minutes (rule 5).
 */
export function remainingWait(state: AttemptState, monotonicNow: number, bootId: string): number {
  if (state.nextAllowedAt === null) return 0
  if (state.bootId !== null && state.bootId !== bootId)
    return Math.min(waitForFailures(state.failures), MAX_WAIT_MS)
  return Math.max(0, Math.min(state.nextAllowedAt - monotonicNow, MAX_WAIT_MS))
}

/** ENC-1044 rule 6: a right passphrase resets the counter and the wait. */
export function registerSuccess(): AttemptState {
  return { ...EMPTY_ATTEMPTS }
}

/** Whether the field may be typed in right now (rule 4: it is disabled during the wait). */
export function canAttempt(state: AttemptState, monotonicNow: number, bootId: string): boolean {
  return remainingWait(state, monotonicNow, bootId) === 0
}

/** Device storage, so the counter survives a restart (rule 5). */
export function parseAttemptState(raw: unknown): AttemptState {
  const input = (raw ?? {}) as Partial<AttemptState>
  const failures = Number(input.failures)
  const next = Number(input.nextAllowedAt)
  return {
    failures: Number.isFinite(failures) && failures > 0 ? Math.floor(failures) : 0,
    nextAllowedAt: Number.isFinite(next) && next > 0 ? next : null,
    bootId: typeof input.bootId === 'string' ? input.bootId : null,
  }
}

export function serializeAttemptState(state: AttemptState): string {
  return JSON.stringify(state)
}

/** ENC-1044 rule 7 and ENC-1045 rule 6: the two admitted limits. */
export const COPY_LIMIT_KEY = 'attempts.limit.copy'
export const ROOTED_LIMIT_KEY = 'attempts.limit.rooted'
