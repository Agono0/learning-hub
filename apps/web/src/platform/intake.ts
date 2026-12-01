/**
 * Platform intake router (spec 25, PLAT-538..545, PLAT-551). The one place incoming custom-scheme links pass
 * through on every platform. It applies the core rules in a fixed order: rate limit, parse and validate, hold
 * while the app cannot act, then navigate. A bad link falls back to home without a dialog and leaves a
 * reason code in the device-local log. Nothing here mutates data: a link only navigates.
 */
import {
  createHoldingQueue,
  createRateLimiter,
  parseDeepLink,
  blockingReason,
  type AppGateState,
  type ParsedDeepLink,
} from '@learning-hub/core/platform-intake'
import { apiSend } from '@/lib/transport'
import { currentPlatform } from '@/platform/permissions'

export interface IntakeRouterDeps {
  /** Open an in-app route. */
  navigate(route: string): void
  /** Current app gate. Read on every call, so a lock or an update takes effect at once. */
  gate(): AppGateState
  /** Record a set-aside event. Defaults to the device-local log route. */
  log?(entry: {
    outcome: 'rejected' | 'dropped' | 'held' | 'expired'
    reason: string
    count?: number
  }): void
  now?(): number
}

export type IntakeResult =
  { status: 'opened'; route: string } | { status: 'held' } | { status: 'ignored'; reason: string }

function defaultLog(entry: { outcome: string; reason: string; count?: number }): void {
  void apiSend('/api/platform/intake', 'POST', {
    action: 'log',
    kind: 'deep_link',
    platform: currentPlatform(),
    ...entry,
  }).catch(() => undefined)
}

export function createIntakeRouter(deps: IntakeRouterDeps) {
  const now = deps.now ?? (() => Date.now())
  const log = deps.log ?? defaultLog
  const limiter = createRateLimiter()
  const queue = createHoldingQueue<string>()
  let reportedDrops = 0

  function flushDrops() {
    const total = limiter.dropped()
    if (total > reportedDrops) {
      // Counts only, one row for the whole flood (PLAT-545 rule 3).
      log({ outcome: 'dropped', reason: 'rate_limited', count: total - reportedDrops })
      reportedDrops = total
    }
  }

  function open(parsed: Extract<ParsedDeepLink, { ok: true }>): IntakeResult {
    const block = blockingReason(deps.gate(), parsed.needsAccount)
    if (block) {
      queue.hold(parsed.route, parsed.needsAccount, now())
      return { status: 'held' }
    }
    deps.navigate(parsed.route)
    return { status: 'opened', route: parsed.route }
  }

  return {
    /** Handle one incoming link. Never throws, never shows an error dialog. */
    handle(raw: unknown, source?: string): IntakeResult {
      if (!limiter.allow(now(), source)) {
        // Counted, not logged per link: the whole flood becomes one row when traffic settles.
        return { status: 'ignored', reason: 'rate_limited' }
      }
      flushDrops()
      const parsed = parseDeepLink(raw)
      if (!parsed.ok) {
        log({ outcome: 'rejected', reason: parsed.reason })
        return { status: 'ignored', reason: parsed.reason }
      }
      return open(parsed)
    },
    /** Call when the lock, onboarding, sign-in or update state changes. Opens the held link if it can. */
    releaseHeld(): IntakeResult | null {
      const route = queue.release(deps.gate(), now())
      if (!route) return null
      deps.navigate(route)
      return { status: 'opened', route }
    },
    /** Abandoned onboarding drops the held link without a word (PLAT-541 rule 3). */
    dropHeld(): void {
      queue.clear()
    },
    isHolding(): boolean {
      return queue.isHolding(now())
    },
    flushDrops,
  }
}
