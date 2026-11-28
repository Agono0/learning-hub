/**
 * Tolerant read of the stored channel subscriptions. Both the share panel and the update banner
 * cast the stored JSON straight to an array; a value that parsed fine but had the wrong shape
 * (an object, a null entry, a record with no localItems) crashed the page on `.map`/`.find`
 * every time it loaded, with no way to recover short of clearing site data.
 */
export interface StoredSubscriptionShape {
  manifest: Record<string, unknown>
  localItems: unknown[]
  localVersion: number
}

export function parseStoredSubscriptions<T extends StoredSubscriptionShape>(
  raw: string | null,
): T[] {
  if (!raw) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  return parsed.filter((item): item is T => {
    if (typeof item !== 'object' || item === null) return false
    const r = item as Record<string, unknown>
    return (
      typeof r['manifest'] === 'object' &&
      r['manifest'] !== null &&
      Array.isArray(r['localItems']) &&
      typeof r['localVersion'] === 'number' &&
      Number.isFinite(r['localVersion'])
    )
  })
}

/** Persist subscriptions; returns false (instead of throwing) when storage is full or blocked. */
export function writeStoredSubscriptions(key: string, subs: unknown[]): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(subs))
    return true
  } catch {
    return false
  }
}

/** Shape of a pre-SQLite subscription, kept only for the one-time migration. */
export interface LegacySubscription {
  manifest: {
    channelId: string
    title?: string
    currentVersion?: number
    visibility?: string
    type?: string
    authorHandle?: string
    versions?: unknown[]
  }
  localItems: unknown[]
  localVersion: number
  hostBaseUrl?: string
  inviteToken?: string
}

export const LEGACY_SUBSCRIPTIONS_KEY = 'lh-share-channels-v1'
export const LEGACY_MIGRATION_MARKER = 'lh-share-channels-migrated-v2'

export function readLegacySubscriptions(): LegacySubscription[] {
  try {
    return parseStoredSubscriptions<LegacySubscription>(
      window.localStorage.getItem(LEGACY_SUBSCRIPTIONS_KEY),
    )
  } catch {
    return []
  }
}

export function legacyMigrationDone(): boolean {
  try {
    return window.localStorage.getItem(LEGACY_MIGRATION_MARKER) !== null
  } catch {
    return true
  }
}

/**
 * Mark the legacy roster as migrated. The legacy data itself is KEPT: it is
 * only removed after every subscription was written to SQLite, and even then
 * a reader can still recover it if the database is ever reset.
 */
export function markLegacyMigrated(): void {
  try {
    window.localStorage.setItem(LEGACY_MIGRATION_MARKER, new Date().toISOString())
  } catch {
    /* nothing to do */
  }
}
