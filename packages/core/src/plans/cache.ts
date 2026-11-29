/**
 * Offline plan cache (ENT-006, spec 15.2).
 *
 * The resolved entitlement set is cached in the existing settings store with
 * the time it was resolved, so the app can show plan state offline (rule 1).
 * The cache never contains a payment method or an invoice line, only the set
 * and its timestamp (rule 8). A stale cache shows hosted state as UNKNOWN,
 * not as free, so a paid user is never told they lost features while offline
 * (rule 4). Local features do not read this cache at all (rule 3, PLN-001).
 */

import type { EntitlementSet } from './resolve'

export interface PlanCache {
  entitlements: EntitlementSet
  resolvedAt: string
}

/** Settings key the cache lives under in the existing settings store. */
export const PLAN_CACHE_SETTINGS_KEY = 'plans.entitlementCache'

/** Serialize for the settings store; returns null-safe JSON text. */
export function serializePlanCache(cache: PlanCache): string {
  return JSON.stringify({
    entitlements: cache.entitlements,
    resolvedAt: cache.resolvedAt,
  })
}

/**
 * Parse a cached value. A malformed or payment-shaped entry is dropped, not
 * repaired: the cache is a convenience, and a bad one re-resolves (rule 7).
 */
export function parsePlanCache(raw: string | null | undefined): PlanCache | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<PlanCache>
    if (
      !value ||
      typeof value !== 'object' ||
      !value.entitlements ||
      typeof value.resolvedAt !== 'string' ||
      Number.isNaN(Date.parse(value.resolvedAt))
    ) {
      return null
    }
    const set = value.entitlements as Partial<EntitlementSet>
    if (typeof set !== 'object' || !set || typeof set.limits !== 'object' || !set.limits)
      return null
    if (typeof set.features !== 'object' || !set.features) return null
    return {
      entitlements: {
        plan: set.plan === 'paid' ? 'paid' : 'free',
        limits: set.limits as Record<string, number>,
        features: set.features as Record<string, boolean>,
        restricted: Array.isArray(set.restricted) ? (set.restricted as string[]) : [],
        warnings: [],
      },
      resolvedAt: value.resolvedAt,
    }
  } catch {
    return null
  }
}

/** What the app should show for hosted state, given the cache and the time. */
export type HostedDisplayState =
  | { kind: 'known'; entitlements: EntitlementSet; resolvedAt: string }
  | { kind: 'unknown'; reason: 'no-cache' | 'stale-cache'; lastResolvedAt: string | null }

/**
 * Decide the display state. `maxAgeSeconds` is the cache's freshness window;
 * past it the answer is `unknown`, never `free` (rule 4).
 */
export function hostedDisplayState(
  cache: PlanCache | null,
  now: string,
  maxAgeSeconds: number,
): HostedDisplayState {
  if (!cache) return { kind: 'unknown', reason: 'no-cache', lastResolvedAt: null }
  const ageSeconds = (Date.parse(now) - Date.parse(cache.resolvedAt)) / 1000
  if (ageSeconds > maxAgeSeconds) {
    return { kind: 'unknown', reason: 'stale-cache', lastResolvedAt: cache.resolvedAt }
  }
  return { kind: 'known', entitlements: cache.entitlements, resolvedAt: cache.resolvedAt }
}

/**
 * True when a key list contains nothing payment-shaped. The cache writer
 * asserts this before storing (rule 8); the test pins the key list.
 */
export function cacheContainsNoPaymentData(cache: PlanCache): boolean {
  const text = serializePlanCache(cache).toLowerCase()
  for (const forbidden of ['card', 'invoice', 'payment', 'iban', 'swift', 'cvc', 'cvv']) {
    if (text.includes(forbidden)) return false
  }
  return true
}
