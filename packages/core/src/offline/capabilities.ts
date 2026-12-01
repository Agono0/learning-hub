/**
 * What works offline, and what says it cannot (ODN-003).
 *
 * Offline behaviour was undefined per screen, so each one failed in its own way and some failed with
 * a generic error that reads like a bug. This module states the answer once: for every feature, whether
 * it works with the network off, whether it works but cannot reach the server, or whether it is
 * blocked with a reason and an action that stays visible.
 *
 * The table carries catalog keys rather than sentences, so the reason line follows the interface
 * language. The default for a feature nobody listed is `blocked`: a screen that forgot to say is not
 * allowed to pretend it works.
 *
 * It decides nothing about the connection itself; that is `connectivityFrom` in
 * `@learning-hub/core/platform-network/network`, and a caller passes the state in.
 */

/** How a feature behaves with the network off. */
export type OfflineLevel =
  | 'works' // fully usable, nothing leaves the device
  | 'queues' // usable, and the change waits in the write queue
  | 'read-only' // the local copy is readable, changes are blocked
  | 'blocked' // not usable, and says why

export interface OfflineCapability {
  /** Stable feature id, also what a screen asks with. */
  feature: string
  level: OfflineLevel
  /** Catalog key for the one line a blocked or read-only feature shows. Empty when it just works. */
  reasonKey: string
  /** True when the action becomes available again without the reader doing anything. */
  retriesOnReconnect: boolean
}

/**
 * The stated list. Reading and annotating a downloaded document, capturing into the inbox and
 * reviewing cards already on the device work; anything that needs the server is blocked and says so.
 */
export const OFFLINE_CAPABILITIES: readonly OfflineCapability[] = [
  {
    feature: 'document.read',
    level: 'works',
    reasonKey: '',
    retriesOnReconnect: false,
  },
  {
    feature: 'document.annotate',
    level: 'queues',
    reasonKey: '',
    retriesOnReconnect: true,
  },
  {
    feature: 'capture.inbox',
    level: 'queues',
    reasonKey: '',
    retriesOnReconnect: true,
  },
  {
    feature: 'review.session',
    level: 'works',
    reasonKey: '',
    retriesOnReconnect: false,
  },
  {
    feature: 'library.search',
    level: 'read-only',
    reasonKey: 'offline.search.localOnly',
    retriesOnReconnect: false,
  },
  {
    feature: 'library.import',
    level: 'blocked',
    reasonKey: 'offline.blocked.needsServer',
    retriesOnReconnect: true,
  },
  {
    feature: 'library.export',
    level: 'blocked',
    reasonKey: 'offline.blocked.needsServer',
    retriesOnReconnect: true,
  },
  {
    feature: 'account.change',
    level: 'blocked',
    reasonKey: 'offline.blocked.needsServer',
    retriesOnReconnect: true,
  },
  {
    feature: 'settings.sync',
    level: 'blocked',
    reasonKey: 'offline.blocked.needsServer',
    retriesOnReconnect: true,
  },
]

const BY_FEATURE = new Map(OFFLINE_CAPABILITIES.map((row) => [row.feature, row]))

/** The row for a feature, or the honest default for one nobody listed. */
export function offlineCapability(feature: string): OfflineCapability {
  return (
    BY_FEATURE.get(feature) ?? {
      feature,
      level: 'blocked',
      reasonKey: 'offline.blocked.unknown',
      retriesOnReconnect: true,
    }
  )
}

/** True when the feature can be used at all with the network off. */
export function worksOffline(feature: string): boolean {
  const level = offlineCapability(feature).level
  return level === 'works' || level === 'queues' || level === 'read-only'
}

/** True when the change a feature makes has to wait in the write queue rather than fail. */
export function queuesOffline(feature: string): boolean {
  return offlineCapability(feature).level === 'queues'
}

/**
 * The one line a blocked or read-only feature shows, as a catalog key, or null when there is nothing
 * to say because the feature simply works.
 */
export function offlineReasonKey(feature: string): string | null {
  const row = offlineCapability(feature)
  return row.reasonKey ? row.reasonKey : null
}

/**
 * Whether the action comes back on its own when the connection does. A blocked action keeps its
 * place on the screen either way; this only decides whether the reader has to press something.
 */
export function retriesOnReconnect(feature: string): boolean {
  return offlineCapability(feature).retriesOnReconnect
}

/**
 * A check a caller can run in a test: every blocked or read-only row states a reason, and no row
 * claims to work while carrying a reason line.
 */
export function auditCapabilities(): string[] {
  const problems: string[] = []
  const seen = new Set<string>()
  for (const row of OFFLINE_CAPABILITIES) {
    if (seen.has(row.feature)) problems.push(`${row.feature} appears twice`)
    seen.add(row.feature)
    const needsReason = row.level === 'blocked' || row.level === 'read-only'
    if (needsReason && !row.reasonKey) problems.push(`${row.feature} says nothing about why`)
    if (!needsReason && row.reasonKey) problems.push(`${row.feature} works but carries a reason`)
  }
  return problems
}
