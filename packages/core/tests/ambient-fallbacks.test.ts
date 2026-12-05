import { describe, expect, it } from 'vitest'
import { SCENE_CACHE_MAX_BYTES, evictToFit, sceneResourcePlan } from '../src/ambient/fallbacks'
import type { CacheEntry, SceneResourceRequest } from '../src/ambient/fallbacks'

const base: SceneResourceRequest = {
  kind: 'generated',
  cached: false,
  hasSampleChannel: false,
  sampleCached: false,
  offline: true,
}

describe('scenes with no connection (AMB-600)', () => {
  it('opens a generated scene as it is, offline, without waiting on the network', () => {
    const plan = sceneResourcePlan(base)
    expect(plan.background).toBe('as-is')
    expect(plan.offlineChip).toBe(false)
    expect(plan.blocksFirstPaint).toBe(false)
    expect(plan.retry).toBe(false)
  })

  it('replaces a missing cached image with a gradient and no error', () => {
    const plan = sceneResourcePlan({ ...base, kind: 'image', cached: false, accent: '#223344' })
    expect(plan.background).toBe('gradient')
    expect(plan.offlineChip).toBe(true)
    expect(plan.details).toContain('ambient.offline.gradient')
  })

  it('keeps a cached image as it is', () => {
    expect(sceneResourcePlan({ ...base, kind: 'image', cached: true }).background).toBe('as-is')
  })

  it('swaps a missing sample channel for its synthesized equivalent and says so', () => {
    const plan = sceneResourcePlan({ ...base, hasSampleChannel: true, sampleCached: false })
    expect(plan.channel).toBe('synthesized')
    expect(plan.channelNoteKey).toBe('ambient.offline.synthesized')
    expect(plan.offlineChip).toBe(true)
    expect(sceneResourcePlan({ ...base, hasSampleChannel: true, sampleCached: true }).channel).toBe(
      'as-is',
    )
  })

  it('shows a static placeholder for an online scene and never retries', () => {
    const plan = sceneResourcePlan({ ...base, kind: 'online', offline: true })
    expect(plan.background).toBe('placeholder')
    expect(plan.retry).toBe(false)
  })

  it('evicts the least recently used entries to stay under 200 MB', () => {
    expect(SCENE_CACHE_MAX_BYTES).toBe(200 * 1024 * 1024)
    const entries: CacheEntry[] = [
      { sceneId: 'a', hash: 'h1', bytes: 60, lastUsedAt: 1 },
      { sceneId: 'b', hash: 'h2', bytes: 60, lastUsedAt: 3 },
      { sceneId: 'c', hash: 'h3', bytes: 60, lastUsedAt: 2 },
    ]
    const out = evictToFit(entries, 60, 150)
    expect(out.evicted.map((e) => e.sceneId)).toEqual(['a', 'c'])
    expect(out.kept.map((e) => e.sceneId)).toEqual(['b'])
    expect(out.totalBytes).toBe(120)
    const fits = evictToFit(entries, 10, SCENE_CACHE_MAX_BYTES)
    expect(fits.evicted).toEqual([])
  })
})
