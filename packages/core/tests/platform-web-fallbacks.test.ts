/** Spec 25 PLAT-154 rules 1 to 3 and PLAT-165 rules 3 and 4: web and PWA fallbacks. */
import { describe, expect, it } from 'vitest'
import {
  BANNER_DAY_MS,
  SIGN_OUT_CLEARED_STORES,
  browserDiscoveryBanner,
  canRetryInstall,
  quotaPause,
  signOutResetPlan,
  workerUpdateFailure,
} from '../src/platform-storage/web-fallbacks'

const now = Date.parse('2026-12-01T22:00:00Z')

describe('the browser discovery banner (PLAT-154 rule 1)', () => {
  it('shows on a first attempt and stays informational', () => {
    const banner = browserDiscoveryBanner({ now })
    expect(banner.show).toBe(true)
    expect(banner.severity).toBe('info')
    expect(banner.manualPairingCode).toBe(true)
  })

  it('caps at once a day', () => {
    expect(browserDiscoveryBanner({ lastShownAt: now, now: now + BANNER_DAY_MS - 1 }).show).toBe(
      false,
    )
    expect(browserDiscoveryBanner({ lastShownAt: now, now: now + BANNER_DAY_MS }).show).toBe(true)
  })
})

describe('install and worker fallbacks (PLAT-154 rules 2 and 3)', () => {
  it('retries install only after the prompt fires again', () => {
    expect(canRetryInstall({})).toBe(false)
    expect(canRetryInstall({ promptFiredAt: now })).toBe(true)
    expect(canRetryInstall({ promptFiredAt: now, lastAttemptAt: now })).toBe(false)
    expect(canRetryInstall({ promptFiredAt: now + 1, lastAttemptAt: now })).toBe(true)
  })

  it('keeps the old worker after a failed update and retries next visit', () => {
    expect(workerUpdateFailure()).toEqual({
      keepCurrentWorker: true,
      retryAtNextVisit: true,
      copyKey: 'platform.web.worker_update_failed',
    })
  })
})

describe('shared-device sign-out (PLAT-165 rule 3)', () => {
  it('clears every origin store and unregisters the worker', () => {
    const plan = signOutResetPlan({ hasServiceWorker: true })
    expect(plan.stores).toEqual([...SIGN_OUT_CLEARED_STORES])
    expect(plan.stores).toContain('indexed_db')
    expect(plan.stores).toContain('cache_storage')
    expect(plan.stores).toContain('local_storage')
    expect(plan.unregisterServiceWorker).toBe(true)
    expect(plan.tolerateBlockedStores).toBe(true)
  })

  it('skips the worker step when there is none', () => {
    expect(signOutResetPlan({ hasServiceWorker: false }).unregisterServiceWorker).toBe(false)
  })
})

describe('quota pause (PLAT-165 rule 4)', () => {
  it('pauses sync on a quota error and carries the numbers', () => {
    const pause = quotaPause({ isQuotaError: true, usedBytes: 900, neededBytes: 200 })
    expect(pause.pauseSync).toBe(true)
    expect(pause.copyKey).toBe('platform.web.quota_exceeded')
    expect(pause.usedBytes).toBe(900)
    expect(pause.neededBytes).toBe(200)
  })

  it('does nothing for an ordinary write error', () => {
    expect(quotaPause({ isQuotaError: false }).pauseSync).toBe(false)
  })
})
