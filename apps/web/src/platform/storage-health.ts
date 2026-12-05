/**
 * Browser storage health (spec 25, PLAT-787, PLAT-789, PLAT-790). Reads the storage APIs once and hands the
 * numbers to the core rules. Browsers without the API degrade silently to `unknown` and `unsupported`.
 */
import {
  assessQuota,
  privateModeBanner,
  type PersistenceStatus,
  type PrivateModeBanner,
  type QuotaAssessment,
} from '@learning-hub/core/platform-storage'

export interface StorageHealth {
  quota: QuotaAssessment
  persistence: PersistenceStatus
  privateMode: PrivateModeBanner
}

const DISMISS_KEY = 'lh-private-banner-dismissed'

/** Dismissal lasts the session (PLAT-789 rule 4), so it lives in sessionStorage. */
export function dismissPrivateBanner(): void {
  try {
    window.sessionStorage.setItem(DISMISS_KEY, '1')
  } catch {
    // sessionStorage may itself be blocked; the banner then shows again next load.
  }
}

function dismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

export async function readStorageHealth(): Promise<StorageHealth> {
  const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined
  let estimate: { usage?: number; quota?: number } | null = null
  let persistence: PersistenceStatus = 'unsupported'
  let writeFailed = false
  if (storage?.estimate) {
    try {
      estimate = await storage.estimate()
    } catch {
      estimate = null
    }
  }
  if (storage?.persisted) {
    try {
      persistence = (await storage.persisted()) ? 'granted' : 'not_asked'
    } catch {
      persistence = 'unsupported'
    }
  }
  try {
    const probe = '__lh_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
  } catch {
    writeFailed = true
  }
  return {
    quota: assessQuota(estimate),
    persistence,
    privateMode: privateModeBanner(
      { quotaBytes: estimate?.quota ?? null, storageWriteFailed: writeFailed },
      dismissed(),
    ),
  }
}
