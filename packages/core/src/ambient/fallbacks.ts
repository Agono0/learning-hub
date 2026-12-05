/**
 * Scenes that work with no connection (AMB-600).
 *
 * A scene opens offline when its background and sounds are local or generated.
 * When something is missing the screen degrades quietly: a missing cached image
 * becomes a gradient from the scene accent, a missing sample pack channel
 * becomes its synthesized equivalent and the channel row says so, and an online
 * scene or music embed becomes a static placeholder that never retries in a
 * loop. The header shows an offline chip while anything is missing, and the
 * cache is capped at 200 MB with least-recently-used eviction.
 */

/** Cache cap and eviction order (rule 6). */
export const SCENE_CACHE_MAX_BYTES = 200 * 1024 * 1024

export const SYNTHESIZED_OFFLINE_KEY = 'ambient.offline.synthesized'
export const OFFLINE_CHIP_KEY = 'ambient.offline.chip'
export const PLACEHOLDER_KEY = 'ambient.offline.placeholder'

export type BackgroundKind = 'bundled' | 'generated' | 'image' | 'video' | 'online'

export interface SceneResourceRequest {
  kind: BackgroundKind
  /** True when the asset is present in the local cache. */
  cached: boolean
  /** True when the scene has at least one sample pack channel. */
  hasSampleChannel: boolean
  /** The channel's sample pack is cached. */
  sampleCached: boolean
  /** True when the user is offline. */
  offline: boolean
  /** The scene's accent colour, used for the generated gradient. */
  accent?: string
}

export interface SceneResourcePlan {
  background: 'as-is' | 'gradient' | 'placeholder'
  /** The channel plays its synthesized equivalent and the row says so. */
  channel: 'as-is' | 'synthesized'
  channelNoteKey: string | null
  /** The header chip is shown while anything was substituted (rule 5). */
  offlineChip: boolean
  /** Online scenes never retry in a loop (rule 4). */
  retry: false
  /** First paint never waits on the network (rule 7). */
  blocksFirstPaint: false
  details: string[]
}

/** What a scene draws offline, given what is cached. */
export function sceneResourcePlan(req: SceneResourceRequest): SceneResourcePlan {
  const details: string[] = []
  let background: SceneResourcePlan['background'] = 'as-is'
  let channel: SceneResourcePlan['channel'] = 'as-is'

  if (req.kind === 'online' && req.offline) {
    background = 'placeholder'
    details.push(PLACEHOLDER_KEY)
  } else if ((req.kind === 'image' || req.kind === 'video') && !req.cached) {
    background = 'gradient'
    details.push('ambient.offline.gradient')
  }

  if (req.hasSampleChannel && !req.sampleCached) {
    channel = 'synthesized'
    details.push(SYNTHESIZED_OFFLINE_KEY)
  }

  return {
    background,
    channel,
    channelNoteKey: channel === 'synthesized' ? SYNTHESIZED_OFFLINE_KEY : null,
    offlineChip: details.length > 0,
    retry: false,
    blocksFirstPaint: false,
    details,
  }
}

export interface CacheEntry {
  sceneId: string
  hash: string
  bytes: number
  lastUsedAt: number
}

/** Drops least recently used entries until the total fits the cap (rule 6). */
export function evictToFit(
  entries: readonly CacheEntry[],
  incomingBytes: number,
  maxBytes: number = SCENE_CACHE_MAX_BYTES,
): { kept: CacheEntry[]; evicted: CacheEntry[]; totalBytes: number } {
  const sorted = [...entries].sort((a, b) => a.lastUsedAt - b.lastUsedAt)
  let total = sorted.reduce((sum, e) => sum + e.bytes, 0) + Math.max(0, incomingBytes)
  const evicted: CacheEntry[] = []
  while (total > maxBytes && sorted.length > 0) {
    const next = sorted.shift() as CacheEntry
    evicted.push(next)
    total -= next.bytes
  }
  return { kept: sorted, evicted, totalBytes: total }
}
