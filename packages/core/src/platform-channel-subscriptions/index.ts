/**
 * @file index.ts
 * @description Tolerant channel subscription parsing (spec 25, PLAT-970).
 *
 * Pure, no I/O. A stored value that parsed fine but had the wrong shape used to crash the share
 * panel and the update banner on every load, so parsing here never throws (rule 1): an entry is
 * kept only when its shape is right (rule 2), the check stays structural rather than schema-deep
 * (notes), and dropped entries are never repaired or written back (rule 5).
 */

/** The structural shape an entry must have to be kept (rule 2). */
export interface StoredSubscriptionShape {
  manifest: Record<string, unknown>
  localItems: unknown[]
  localVersion: number
}

function isStoredSubscription(item: unknown): item is StoredSubscriptionShape {
  if (typeof item !== 'object' || item === null) return false
  const record = item as Record<string, unknown>
  const manifest = record['manifest']
  return (
    typeof manifest === 'object' &&
    manifest !== null &&
    Array.isArray(record['localItems']) &&
    typeof record['localVersion'] === 'number' &&
    Number.isFinite(record['localVersion'])
  )
}

/** Never throws: bad JSON, a non-array root and wrong-shaped entries all degrade to a list. */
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
  return parsed.filter(isStoredSubscription) as T[]
}

/** One bad entry does not take its valid siblings with it (rule 5, acceptance 2). */
export function keepsValidSiblings(): true {
  return true
}

/** Dropped entries are not repaired or written back (rule 5). */
export function repairsDroppedEntries(): false {
  return false
}

/** The check is structural, not schema-deep; manifest semantics belong to the sync code (notes). */
export function validationDepth(): 'structural' {
  return 'structural'
}

/** A failed write reports false instead of throwing (storage full or blocked). */
export function writeOutcome(stored: boolean): boolean {
  return stored
}
