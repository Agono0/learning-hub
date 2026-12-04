/**
 * Web and PWA fallback rules (spec 25-platform-specific PLAT-154 rules 1 to 4, PLAT-165 rules 3
 * and 4).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Two families of "this did not work, and that is fine":
 * - Browser discovery does not exist. Any attempt shows the "use the app" banner once a day at
 *   most, manual pairing codes stay available, and nothing here is a red error screen.
 * - Install, worker updates, storage quota and sign-out. Each has a defined fallback: the tab app
 *   keeps working, the old worker keeps serving, sync pauses instead of corrupting, and a
 *   shared-device sign-out clears every origin store.
 *
 * The rules are pure so they can be tested without a browser; `apps/web/src/platform/` performs
 * the DOM work and asks these functions what to do.
 */

/** One calendar day in ms, used for the once-a-day banner caps. */
export const BANNER_DAY_MS = 24 * 60 * 60 * 1000

export interface BrowserDiscoveryBanner {
  show: boolean
  /** Informational, never an error screen (rule 4). */
  severity: 'info'
  copyKey: string
  manualPairingCode: true
}

/**
 * The "discovery needs the app" banner, capped at once a day (rule 1). `lastShownAt` is the stored
 * timestamp of the last show, or null when it never showed.
 */
export function browserDiscoveryBanner(input: {
  lastShownAt?: number | null
  now: number
}): BrowserDiscoveryBanner {
  const elapsed =
    input.lastShownAt === null || input.lastShownAt === undefined
      ? Infinity
      : input.now - input.lastShownAt
  return {
    show: elapsed >= BANNER_DAY_MS,
    severity: 'info',
    copyKey: 'platform.web.discovery_needs_app',
    manualPairingCode: true,
  }
}

export interface InstallState {
  /** When the browser's install prompt event last fired, or null. */
  promptFiredAt?: number | null
  /** When the app last tried to install, or null. */
  lastAttemptAt?: number | null
}

/**
 * Install is retried only when the prompt event fires again (rule 2): the browser owns the
 * prompt, and asking without one throws. A failed install leaves the tab app fully working.
 */
export function canRetryInstall(state: InstallState): boolean {
  const fired = state.promptFiredAt ?? null
  if (fired === null) return false
  const attempted = state.lastAttemptAt ?? null
  return attempted === null || fired > attempted
}

export interface WorkerUpdateOutcome {
  /** True when the app should keep serving from the current worker. */
  keepCurrentWorker: boolean
  retryAtNextVisit: boolean
  copyKey: string
}

/** A failed service-worker update keeps the old worker and retries next visit (rule 3). */
export function workerUpdateFailure(): WorkerUpdateOutcome {
  return {
    keepCurrentWorker: true,
    retryAtNextVisit: true,
    copyKey: 'platform.web.worker_update_failed',
  }
}

/** Every origin store a shared-device sign-out has to clear, in the order the adapter clears them. */
export const SIGN_OUT_CLEARED_STORES = [
  'indexed_db',
  'cache_storage',
  'local_storage',
  'session_storage',
  'service_worker',
] as const

export type OriginStore = (typeof SIGN_OUT_CLEARED_STORES)[number]

export interface SignOutResetPlan {
  stores: readonly OriginStore[]
  /** The worker is unregistered on a full reset, so a stale shell cannot serve a signed-out tab. */
  unregisterServiceWorker: boolean
  /** Nothing in the plan may fail the sign-out: a blocked store is reported, not thrown. */
  tolerateBlockedStores: true
}

/** What a shared-device sign-out clears (rule 3). Constant, so a new store cannot be forgotten. */
export function signOutResetPlan(input: { hasServiceWorker: boolean }): SignOutResetPlan {
  return {
    stores: SIGN_OUT_CLEARED_STORES,
    unregisterServiceWorker: input.hasServiceWorker,
    tolerateBlockedStores: true,
  }
}

export interface QuotaPause {
  /** Sync pauses rather than writing into a full origin. */
  pauseSync: boolean
  /** The named message carries the numbers, so the user sees what is wrong. */
  copyKey: string
  usedBytes?: number
  neededBytes?: number
}

/**
 * A quota-exceeded write pauses sync and produces a named message with the used and needed
 * amounts (rule 4). `neededBytes` is the write the app was about to make.
 */
export function quotaPause(input: {
  isQuotaError: boolean
  usedBytes?: number
  neededBytes?: number
}): QuotaPause {
  if (!input.isQuotaError) return { pauseSync: false, copyKey: 'platform.web.quota_ok' }
  return {
    pauseSync: true,
    copyKey: 'platform.web.quota_exceeded',
    usedBytes: input.usedBytes,
    neededBytes: input.neededBytes,
  }
}
