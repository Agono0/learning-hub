'use client'

/**
 * Origin storage for the browser app (spec 25 PLAT-165 rules 3 and 4).
 *
 * Two jobs, both decided by the pure rules in `@learning-hub/core/platform-storage`:
 * - A shared-device sign-out clears every origin store, including the service worker, so a
 *   signed-out tab cannot serve a cached shell of someone else's session (rule 3).
 * - A quota-exceeded write pauses sync and reports a named message with the used and needed
 *   amounts instead of writing into a full origin (rule 4).
 *
 * Every store is cleared defensively: one blocked store (private mode, an enterprise policy)
 * must not stop the sign-out, so failures are counted and returned, never thrown.
 */
import {
  isStorageFullError,
  quotaPause,
  signOutResetPlan,
  type QuotaPause,
} from '@learning-hub/core/platform-storage'

export interface SignOutResetResult {
  cleared: string[]
  failed: string[]
}

type DatabasesCapableFactory = IDBFactory & {
  databases?: () => Promise<{ name?: string }[]>
}

async function clearIndexedDb(): Promise<void> {
  const factory: DatabasesCapableFactory | null =
    typeof indexedDB === 'undefined' ? null : (indexedDB as DatabasesCapableFactory)
  if (!factory || typeof factory.databases !== 'function') return
  const databases = await factory.databases()
  await Promise.all(
    databases
      .map((info) => info.name)
      .filter((name): name is string => typeof name === 'string' && name.length > 0)
      .map(
        (name) =>
          new Promise<void>((resolve) => {
            const request = factory.deleteDatabase(name)
            request.onsuccess = () => resolve()
            request.onerror = () => resolve()
            request.onblocked = () => resolve()
          }),
      ),
  )
}

/** Clears every origin store a shared-device sign-out has to clear (rule 3). */
export async function clearOriginStorage(): Promise<SignOutResetResult> {
  const plan = signOutResetPlan({
    hasServiceWorker: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
  })
  const cleared: string[] = []
  const failed: string[] = []

  for (const store of plan.stores) {
    try {
      if (store === 'indexed_db') {
        await clearIndexedDb()
        cleared.push(store)
      } else if (store === 'cache_storage') {
        if (typeof caches === 'undefined') {
          cleared.push(store)
          continue
        }
        const keys = await caches.keys()
        await Promise.all(keys.map((key) => caches.delete(key)))
        cleared.push(store)
      } else if (store === 'local_storage') {
        window.localStorage.clear()
        cleared.push(store)
      } else if (store === 'session_storage') {
        window.sessionStorage.clear()
        cleared.push(store)
      } else if (store === 'service_worker' && plan.unregisterServiceWorker) {
        const registrations = await navigator.serviceWorker.getRegistrations()
        await Promise.all(registrations.map((registration) => registration.unregister()))
        cleared.push(store)
      }
    } catch {
      failed.push(store)
    }
  }

  return { cleared, failed }
}

/**
 * Turns a failed write into the quota decision (rule 4). Sync pauses when the error is a quota
 * error; the caller renders the named message with the numbers it gets back.
 */
export function quotaPauseFor(
  error: unknown,
  amounts: { usedBytes?: number; neededBytes?: number } = {},
): QuotaPause {
  return quotaPause({ isQuotaError: isStorageFullError(error), ...amounts })
}
