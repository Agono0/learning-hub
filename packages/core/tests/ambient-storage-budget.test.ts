import { describe, expect, it } from 'vitest'
import {
  STORAGE_CAPS,
  canDownload,
  cleanupPlan,
  storageUsage,
  type StorageItem,
} from '../src/ambient/storage-budget'

const MB = 1024 * 1024
const item = (over: Partial<StorageItem> = {}): StorageItem => ({
  id: 'scene-a',
  category: 'sceneAssets',
  bytes: 10 * MB,
  lastUsedAt: '2026-03-01T10:00:00+02:00',
  ...over,
})

describe('storageUsage (AMB-603 rules 1 and 4)', () => {
  it('sums one category against its cap', () => {
    const usage = storageUsage([item(), item({ id: 'b', bytes: 20 * MB })], 'sceneAssets')
    expect(usage.usedBytes).toBe(30 * MB)
    expect(usage.capBytes).toBe(200 * MB)
    expect(usage.freeBytes).toBe(170 * MB)
    expect(usage.overCap).toBe(false)
  })

  it('ignores other categories and reports an over cap state', () => {
    const usage = storageUsage(
      [item({ bytes: 210 * MB }), item({ id: 'p', category: 'samplePacks', bytes: 500 * MB })],
      'sceneAssets',
    )
    expect(usage.usedBytes).toBe(210 * MB)
    expect(usage.overCap).toBe(true)
    expect(usage.freeBytes).toBe(0)
  })

  it('holds the three caps from the spec', () => {
    expect(STORAGE_CAPS.sceneAssets).toBe(200 * MB)
    expect(STORAGE_CAPS.samplePacks).toBe(500 * MB)
    expect(STORAGE_CAPS.recordings).toBe(2 * 1024 * MB)
  })
})

describe('canDownload (AMB-603 rule 2)', () => {
  it('allows a download that fits and states the usage source', () => {
    const decision = canDownload({
      items: [item()],
      category: 'sceneAssets',
      bytes: 5 * MB,
      source: 'storage-estimate',
    })
    expect(decision.ok).toBe(true)
    if (decision.ok) expect(decision.source).toBe('storage-estimate')
  })

  it('refuses at the cap and names the largest removable items', () => {
    const items = [
      item({ id: 'big', bytes: 150 * MB }),
      item({ id: 'small', bytes: 10 * MB }),
      item({ id: 'mid', bytes: 45 * MB }),
    ]
    const decision = canDownload({
      items,
      category: 'sceneAssets',
      bytes: 10 * MB,
      source: 'manifest',
    })
    expect(decision.ok).toBe(false)
    if (!decision.ok) {
      expect(decision.reason).toBe('cap-reached')
      expect(decision.category).toBe('sceneAssets')
      expect(decision.largestRemovable.map((i) => i.id)).toEqual(['big', 'mid', 'small'])
      expect(decision.source).toBe('manifest')
    }
  })

  it('never offers the active scene or a pinned scene as removable', () => {
    const items = [
      item({ id: 'active', bytes: 150 * MB }),
      item({ id: 'pinned', bytes: 40 * MB, pinned: true }),
      item({ id: 'other', bytes: 20 * MB }),
    ]
    const decision = canDownload({
      items,
      category: 'sceneAssets',
      bytes: 10 * MB,
      activeSceneId: 'active',
      source: 'manifest',
    })
    expect(decision.ok).toBe(false)
    if (!decision.ok) expect(decision.largestRemovable.map((i) => i.id)).toEqual(['other'])
  })
})

describe('cleanupPlan (AMB-603 rules 3 and 7)', () => {
  it('removes least recently used first', () => {
    const items = [
      item({ id: 'old', lastUsedAt: '2026-02-01T10:00:00+02:00' }),
      item({ id: 'new', lastUsedAt: '2026-03-01T10:00:00+02:00' }),
      item({ id: 'middle', lastUsedAt: '2026-02-15T10:00:00+02:00' }),
    ]
    const plan = cleanupPlan({ items, category: 'sceneAssets' })
    expect(plan.remove.map((i) => i.id)).toEqual(['old', 'middle', 'new'])
    expect(plan.freedBytes).toBe(30 * MB)
  })

  it('keeps the active scene and pinned scenes with their reason', () => {
    const items = [
      item({ id: 'active', lastUsedAt: '2026-01-01T10:00:00+02:00' }),
      item({ id: 'pinned', lastUsedAt: '2026-01-02T10:00:00+02:00', pinned: true }),
      item({ id: 'free', lastUsedAt: '2026-01-03T10:00:00+02:00' }),
    ]
    const plan = cleanupPlan({ items, category: 'sceneAssets', activeSceneId: 'active' })
    expect(plan.remove.map((i) => i.id)).toEqual(['free'])
    expect(plan.kept).toEqual([
      { id: 'active', reason: 'active-scene' },
      { id: 'pinned', reason: 'pinned' },
    ])
  })

  it('stops once it has freed the target', () => {
    const items = [
      item({ id: 'a', bytes: 10 * MB, lastUsedAt: '2026-01-01T10:00:00+02:00' }),
      item({ id: 'b', bytes: 10 * MB, lastUsedAt: '2026-01-02T10:00:00+02:00' }),
      item({ id: 'c', bytes: 10 * MB, lastUsedAt: '2026-01-03T10:00:00+02:00' }),
    ]
    const plan = cleanupPlan({ items, category: 'sceneAssets', targetBytes: 15 * MB })
    expect(plan.remove.map((i) => i.id)).toEqual(['a', 'b'])
    expect(plan.freedBytes).toBe(20 * MB)
  })

  it('only touches the category it was asked about', () => {
    const items = [
      item({ id: 'pack', category: 'samplePacks', bytes: 8 * MB }),
      item({ id: 'scene' }),
    ]
    expect(cleanupPlan({ items, category: 'samplePacks' }).remove.map((i) => i.id)).toEqual([
      'pack',
    ])
  })
})
