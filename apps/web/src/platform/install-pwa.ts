'use client'

/**
 * Install and browser-discovery fallbacks (spec 25 PLAT-154 rules 1 to 3).
 *
 * The browser cannot discover nearby devices at all, and an install can fail for reasons the app
 * does not control. Both are informational: the tab app keeps working, manual pairing codes stay
 * available, and nothing here shows an error screen. The caps and decisions come from
 * `@learning-hub/core/platform-storage` so the rules are tested once, in one place.
 */
import {
  browserDiscoveryBanner,
  canRetryInstall,
  workerUpdateFailure,
  type BrowserDiscoveryBanner,
  type InstallState,
  type WorkerUpdateOutcome,
} from '@learning-hub/core/platform-storage'

const DISCOVERY_BANNER_KEY = 'lh-web-discovery-banner-at'

function readNumber(key: string): number | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const value = Number.parseInt(raw, 10)
    return Number.isFinite(value) ? value : null
  } catch {
    return null
  }
}

function writeNumber(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(value))
  } catch {
    // A blocked store just means the banner shows again; it never blocks the attempt.
  }
}

/**
 * The "local discovery needs the app" banner for a browser discovery attempt, capped at once a
 * day (rule 1). Calling it records the show, so the caller only has to render what it returns.
 */
export function noteBrowserDiscoveryAttempt(now: number = Date.now()): BrowserDiscoveryBanner {
  const banner = browserDiscoveryBanner({ lastShownAt: readNumber(DISCOVERY_BANNER_KEY), now })
  if (banner.show) writeNumber(DISCOVERY_BANNER_KEY, now)
  return banner
}

/**
 * Whether the install button may prompt now (rule 2). The browser fires `beforeinstallprompt`
 * once in a while; a failed install is retried only when it fires again, never on a timer.
 */
export function canPromptInstall(state: InstallState): boolean {
  return canRetryInstall(state)
}

/** The outcome to apply when a service-worker update fails (rule 3): keep the old worker. */
export function keepWorkerAfterUpdateFailure(): WorkerUpdateOutcome {
  return workerUpdateFailure()
}
