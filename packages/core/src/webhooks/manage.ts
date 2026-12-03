/**
 * Webhook management surfaces (WMG-001 to WMG-003, spec 14.20): the derived health an
 * endpoint card shows, the failing-first ordering of the subscriptions list, the
 * delivery-body retention rule, and the replay marker scheme. Storage lives in
 * `@learning-hub/db` (`repos/webhooks.ts`); everything here is pure so the routes, the
 * worker and the screens agree on the same rules.
 */

/** The three states an endpoint card shows (WMG-001 rules 1 and 2). */
export type ManageHealth = 'healthy' | 'failing' | 'dead-lettered'

/** Fields the health derivation reads. `PublicEndpoint` satisfies it. */
export interface ManageHealthInput {
  enabled: boolean
  disabledAt: number | null
  failingSince: number | null
  failureCount: number
}

/**
 * One endpoint's health. Disabled (by hand or by the failure threshold) is dead-lettered;
 * any open failure streak is failing; anything else is healthy (WMG-001 rules 1 and 2).
 */
export function manageHealth(e: ManageHealthInput): ManageHealth {
  if (!e.enabled || e.disabledAt !== null) return 'dead-lettered'
  if (e.failingSince !== null || e.failureCount > 0) return 'failing'
  return 'healthy'
}

const RANK: Record<ManageHealth, number> = { failing: 0, 'dead-lettered': 1, healthy: 2 }

/**
 * The subscriptions list order: failing and dead-lettered endpoints sort first, then the
 * most recently delivered; endpoints that never delivered sort below delivered ones, newest
 * first (WMG-001 rule 3).
 */
export function orderForManage<
  T extends ManageHealthInput & { lastDeliveryAt: number | null; createdAt: number },
>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => {
    const rank = RANK[manageHealth(a)] - RANK[manageHealth(b)]
    if (rank !== 0) return rank
    if (a.lastDeliveryAt !== null || b.lastDeliveryAt !== null) {
      if (a.lastDeliveryAt === null) return 1
      if (b.lastDeliveryAt === null) return -1
      if (a.lastDeliveryAt !== b.lastDeliveryAt) return b.lastDeliveryAt - a.lastDeliveryAt
    }
    return b.createdAt - a.createdAt
  })
}

/**
 * Payload and response bodies are kept this many days, then the row is trimmed to metadata
 * (WMG-002 rule 3). The constant is stated so the screen and the trim job never disagree.
 */
export const DELIVERY_BODY_RETENTION_DAYS = 7
export const DELIVERY_BODY_RETENTION_MS = DELIVERY_BODY_RETENTION_DAYS * 24 * 3_600_000

/** True when a delivery row this old no longer keeps its body. */
export function bodyTrimmed(createdAt: number, now: number): boolean {
  return now - createdAt > DELIVERY_BODY_RETENTION_MS
}

/**
 * A replay's delivery key derives from the original attempt's key, so the delivery still
 * links back to the event and a receiver that de-duplicates on the key can tell the replay
 * apart (WMG-002 rule 5).
 */
export function replayDeliveryKey(originalKey: string, replayNumber: number): string {
  return `${originalKey}:replay:${replayNumber}`
}
