/**
 * Storage caps and cleanup for scenes, sample packs and recordings (spec 08
 * file 06, AMB-603).
 *
 * The caps, the refusal before a download, and the order cleanup removes
 * things in. Nothing here deletes anything: it decides, and the caller acts,
 * so the active scene and the user's pinned scenes are protected by a rule
 * that can be tested rather than by care at the call site.
 */

const MB = 1024 * 1024
const GB = 1024 * MB

/** Rule 1: the caps, in bytes. */
export const STORAGE_CAPS = {
  sceneAssets: 200 * MB,
  samplePacks: 500 * MB,
  recordings: 2 * GB,
} as const

export type StorageCategory = keyof typeof STORAGE_CAPS

export interface StorageItem {
  id: string
  category: StorageCategory
  bytes: number
  /** ISO instant of the last use; the eviction order reads this. */
  lastUsedAt: string
  /** Rule 7: a scene pinned for offline is exempt from automatic cleanup. */
  pinned?: boolean
}

export interface StorageUsage {
  category: StorageCategory
  usedBytes: number
  capBytes: number
  freeBytes: number
  overCap: boolean
}

/** Rule 4: usage per category, from whatever items the caller has. */
export function storageUsage(
  items: readonly StorageItem[],
  category: StorageCategory,
): StorageUsage {
  const usedBytes = items
    .filter((item) => item.category === category)
    .reduce((total, item) => total + Math.max(0, item.bytes), 0)
  const capBytes = STORAGE_CAPS[category]
  return {
    category,
    usedBytes,
    capBytes,
    freeBytes: Math.max(0, capBytes - usedBytes),
    overCap: usedBytes > capBytes,
  }
}

/** Rule 6: where a usage number came from, so the screen can say which. */
export type UsageSource = 'storage-estimate' | 'manifest'

export type DownloadDecision =
  | { ok: true; usage: StorageUsage; source: UsageSource }
  | {
      ok: false
      reason: 'cap-reached'
      category: StorageCategory
      /** Rule 2: the largest removable items, biggest first. */
      largestRemovable: { id: string; bytes: number }[]
      usage: StorageUsage
      source: UsageSource
    }

/**
 * Rule 2: may this download start. A cap reached refuses with the category and
 * the largest removable items, so the message can name what would free space.
 * Items of the active scene and pinned items are never offered as removable.
 */
export function canDownload(input: {
  items: readonly StorageItem[]
  category: StorageCategory
  bytes: number
  activeSceneId?: string
  source: UsageSource
}): DownloadDecision {
  const usage = storageUsage(input.items, input.category)
  if (usage.usedBytes + Math.max(0, input.bytes) <= usage.capBytes) {
    return { ok: true, usage, source: input.source }
  }
  const largestRemovable = input.items
    .filter((item) => item.category === input.category)
    .filter((item) => !isProtected(item, input.activeSceneId))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 3)
    .map((item) => ({ id: item.id, bytes: item.bytes }))
  return {
    ok: false,
    reason: 'cap-reached',
    category: input.category,
    largestRemovable,
    usage,
    source: input.source,
  }
}

function isProtected(item: StorageItem, activeSceneId?: string): boolean {
  return item.pinned === true || (activeSceneId !== undefined && item.id === activeSceneId)
}

export type KeepReason = 'active-scene' | 'pinned' | 'newest'

export interface CleanupPlan {
  remove: StorageItem[]
  freedBytes: number
  kept: { id: string; reason: KeepReason }[]
}

/**
 * Rule 3 and rule 7: least recently used first, never the active scene and
 * never a pinned scene. With `targetBytes` the plan stops once it would free
 * that much; without it, the plan is everything eligible.
 */
export function cleanupPlan(input: {
  items: readonly StorageItem[]
  category: StorageCategory
  activeSceneId?: string
  targetBytes?: number
}): CleanupPlan {
  const protectedItems = input.items.filter((item) => isProtected(item, input.activeSceneId))
  const eligible = input.items
    .filter((item) => item.category === input.category)
    .filter((item) => !isProtected(item, input.activeSceneId))
    .sort((a, b) => Date.parse(a.lastUsedAt) - Date.parse(b.lastUsedAt))

  const remove: StorageItem[] = []
  let freedBytes = 0
  for (const item of eligible) {
    if (input.targetBytes !== undefined && freedBytes >= input.targetBytes) break
    remove.push(item)
    freedBytes += Math.max(0, item.bytes)
  }
  return {
    remove,
    freedBytes,
    kept: protectedItems.map((item) => ({
      id: item.id,
      reason: item.id === input.activeSceneId ? 'active-scene' : 'pinned',
    })),
  }
}
