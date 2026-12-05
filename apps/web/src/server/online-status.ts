/**
 * The marketplace's status as this device last saw it (spec 07.03 MKT-207).
 *
 * The rules live in `@learning-hub/core/online/status`; this keeps the one cached answer they act
 * on. Two things read it: the status route, which refreshes it, and the library route, which uses it
 * to stop calling a worker it already knows is down or switched off. Installed items keep working
 * whatever it says, and nothing installed is removed because the marketplace is closed.
 */
import {
  describeChange,
  installedItemsWork,
  shouldStopAsking,
  statusAnswer,
  statusFresh,
  type CachedStatus,
  type KillSwitch,
} from '@learning-hub/core/online/status'

let cached: CachedStatus | null = null
/** Failed calls since the last answer. Kept apart from the flag: a worker that never answered has
 * no flag to hang a failure count on, and it is exactly the case that must stop being asked. */
let failures = 0

/** The cached answer, for tests and for the route. */
export function cachedStatus(): CachedStatus | null {
  return cached
}

/** Record an answer from the worker: the flag as it stands, with no failures behind it. */
export function recordFlag(flag: KillSwitch, now = Date.now()): CachedStatus {
  failures = 0
  cached = { flag, fetchedAt: now, failures: 0 }
  return cached
}

/** Record a failed call. The flag stays as it was; the failure count is what stops the retries. */
export function recordFailure(): number {
  failures += 1
  if (cached) cached = { ...cached, failures }
  return failures
}

export interface MarketState {
  /** True when a caller should not reach the worker: it is switched off, or it stopped answering. */
  closed: boolean
  reason: KillSwitch['reason']
  /** True when the last answer is still inside its five minutes. */
  fresh: boolean
  /** True when the worker stopped answering and this device has stopped asking. */
  stopAsking: boolean
  /** Installed items keep working and nothing installed is deleted (rule 3). */
  installedItemsWork: true
  describe: string | null
}

/** What a route needs to know before it calls the worker. */
export function marketState(now = Date.now()): MarketState {
  const stopAsking = shouldStopAsking(failures)
  if (!cached) {
    return {
      closed: stopAsking,
      reason: null,
      fresh: false,
      stopAsking,
      installedItemsWork: installedItemsWork({
        enabled: true,
        reason: null,
        changedBy: '',
        changedAt: now,
      }),
      describe: null,
    }
  }
  return {
    closed: !cached.flag.enabled || stopAsking,
    reason: cached.flag.reason,
    fresh: statusFresh(cached, now),
    stopAsking,
    installedItemsWork: installedItemsWork(cached.flag),
    describe: describeChange(cached.flag),
  }
}

/** The HTTP answer a library route gives while the marketplace is off (rules 1 and 5). */
export function closedAnswer(now = Date.now()) {
  const state = marketState(now)
  const answer = statusAnswer({
    enabled: false,
    reason: state.reason,
    changedBy: '',
    changedAt: now,
  })
  return { status: answer.status, body: { ...answer.body, stopAsking: state.stopAsking } }
}

/** Forget the cached answer. Used by tests and when a person asks to check again. */
export function forgetStatus(): void {
  cached = null
  failures = 0
}
