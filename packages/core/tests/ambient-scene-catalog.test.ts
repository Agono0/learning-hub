import { describe, expect, it } from 'vitest'
import { createDefaultScene } from '../src/ambient/scene'
import {
  DEFAULT_SLOT_HOURS,
  SCENE_LIMITS,
  assignSortOrders,
  canAddScene,
  collectSceneAssets,
  moveScene,
  normalizeSceneName,
  orderScenes,
  resetSceneToDefaults,
  resolveSceneForSlot,
  sceneNameTaken,
  slotForHour,
  stripMissingAssets,
  uniqueSceneName,
  validateSceneName,
} from '../src/ambient/scene-catalog'

const HASH_A = 'a'.repeat(64)
const HASH_B = 'b'.repeat(64)

describe('scene catalog (AMB-1206)', () => {
  it('collapses whitespace so two names that look alike compare equal', () => {
    expect(normalizeSceneName('  Deep   work  ')).toBe('Deep work')
    expect(normalizeSceneName('Deep\twork')).toBe('Deep work')
  })

  it('refuses an empty name and one past the limit', () => {
    expect(validateSceneName('   ')).toEqual({ ok: false, name: '', error: 'empty' })
    expect(validateSceneName('x'.repeat(SCENE_LIMITS.nameMax + 1)).ok).toBe(false)
    expect(validateSceneName('Deep work')).toEqual({ ok: true, name: 'Deep work' })
  })

  it('gives a duplicate the next free suffix instead of failing the save', () => {
    expect(uniqueSceneName('Deep work', ['Deep work'])).toBe('Deep work (2)')
    expect(uniqueSceneName('deep WORK', ['Deep work'])).toBe('deep WORK (2)')
    expect(uniqueSceneName('Deep work', ['Deep work', 'Deep work (2)'])).toBe('Deep work (3)')
    expect(uniqueSceneName('Focus', ['Deep work'])).toBe('Focus')
  })

  it('detects a name another scene already uses, ignoring the scene being renamed', () => {
    const scenes = [
      { id: 'a', name: 'Deep work' },
      { id: 'b', name: 'Reading' },
    ]
    expect(sceneNameTaken('deep work', scenes)).toBe(true)
    expect(sceneNameTaken('deep work', scenes, 'a')).toBe(false)
    expect(sceneNameTaken('Focus', scenes)).toBe(false)
  })

  it('orders by explicit sort order and breaks ties by id', () => {
    const ordered = orderScenes([
      { id: 'c', name: 'C', sortOrder: 20 },
      { id: 'b', name: 'B', sortOrder: 10 },
      { id: 'a', name: 'A', sortOrder: 10 },
    ])
    expect(ordered.map((s) => s.id)).toEqual(['a', 'b', 'c'])
  })

  it('assigns spaced sort values and moves a scene to a clamped index', () => {
    expect(assignSortOrders(['a', 'b'])).toEqual({ a: 10, b: 20 })
    expect(moveScene(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b'])
    expect(moveScene(['a', 'b', 'c'], 'a', 99)).toEqual(['b', 'c', 'a'])
    expect(moveScene(['a', 'b', 'c'], 'a', -5)).toEqual(['a', 'b', 'c'])
    expect(moveScene(['a', 'b', 'c'], 'zz', 1)).toEqual(['a', 'b', 'c'])
  })

  it('refuses the scene past the catalog limit and names it', () => {
    expect(canAddScene(SCENE_LIMITS.maxScenes - 1)).toEqual({ ok: true })
    expect(canAddScene(SCENE_LIMITS.maxScenes)).toEqual({ ok: false, error: 'scene-limit' })
  })
})

describe('time of day defaults (AMB-1203)', () => {
  it('maps every hour to a slot at the default boundaries', () => {
    expect(slotForHour(0)).toBe('night')
    expect(slotForHour(4)).toBe('night')
    expect(slotForHour(5)).toBe('morning')
    expect(slotForHour(8)).toBe('morning')
    expect(slotForHour(9)).toBe('day')
    expect(slotForHour(17)).toBe('day')
    expect(slotForHour(18)).toBe('evening')
    expect(slotForHour(20)).toBe('evening')
    expect(slotForHour(21)).toBe('night')
    expect(slotForHour(23)).toBe('night')
  })

  it('honours moved boundaries and wraps odd hours', () => {
    const hours = { ...DEFAULT_SLOT_HOURS, morning: 6, day: 10 }
    expect(slotForHour(6, hours)).toBe('morning')
    expect(slotForHour(10, hours)).toBe('day')
    expect(slotForHour(25, hours)).toBe('night')
    expect(slotForHour(-1, hours)).toBe('night')
  })

  it('opens the scene bound to the slot', () => {
    const resolved = resolveSceneForSlot({ morning: 'a', day: 'b' }, 10, ['a', 'b'])
    expect(resolved).toEqual({ slot: 'day', sceneId: 'b', viaFallback: false })
  })

  it('falls back to the nearest earlier slot, then to the default scene', () => {
    const earlier = resolveSceneForSlot({ morning: 'a' }, 10, ['a', 'b'])
    expect(earlier).toEqual({ slot: 'day', sceneId: 'a', viaFallback: true })
    const viaDefault = resolveSceneForSlot({}, 10, ['a', 'b'], 'b')
    expect(viaDefault).toEqual({ slot: 'day', sceneId: 'b', viaFallback: true })
    const none = resolveSceneForSlot({}, 10, ['a'])
    expect(none).toEqual({ slot: 'day', sceneId: null, viaFallback: true })
  })

  it('ignores a slot that points at a scene the user deleted', () => {
    const resolved = resolveSceneForSlot({ day: 'gone', night: 'a' }, 10, ['a'])
    expect(resolved.sceneId).toBe('a')
    expect(resolved.viaFallback).toBe(true)
  })
})

describe('scene reset and cleanup (AMB-1205)', () => {
  it('resets the document and keeps the id and name', () => {
    const scene = {
      ...createDefaultScene('s1', 'Deep work'),
      background: { kind: 'image' as const, assetHash: HASH_A, dim: 0.2, blur: 4 },
      mixer: {
        channels: [{ sound: 'rain_ambience', volume: 0.4, on: true }],
        masterVolume: 0.6,
        duckingEnabled: false,
      },
      tags: ['night'],
      themeRef: 'theme-1',
    }
    const reset = resetSceneToDefaults(scene)
    expect(reset.id).toBe('s1')
    expect(reset.name).toBe('Deep work')
    expect(reset.background.kind).toBe('gradient')
    expect(reset.mixer.channels).toEqual([])
    expect(reset.mixer.masterVolume).toBe(0)
    expect(reset.tags).toEqual([])
    expect(reset.themeRef).toBeUndefined()
  })

  it('collects the asset hashes a scene references', () => {
    const scene = {
      ...createDefaultScene('s1', 'A'),
      background: {
        kind: 'video' as const,
        assetHash: HASH_A,
        loop: true as const,
        posterHash: HASH_B,
      },
    }
    expect(collectSceneAssets(scene).sort()).toEqual([HASH_A, HASH_B].sort())
  })

  it('replaces a background whose bytes are gone and reports the hash', () => {
    const scene = {
      ...createDefaultScene('s1', 'A'),
      background: { kind: 'image' as const, assetHash: HASH_A, dim: 0, blur: 0 },
    }
    const cleaned = stripMissingAssets(scene, () => false)
    expect(cleaned.missing).toEqual([HASH_A])
    expect(cleaned.scene.background.kind).toBe('gradient')
  })

  it('leaves a scene whose assets are all present untouched', () => {
    const scene = {
      ...createDefaultScene('s1', 'A'),
      background: { kind: 'image' as const, assetHash: HASH_A, dim: 0, blur: 0 },
    }
    const cleaned = stripMissingAssets(scene, () => true)
    expect(cleaned.missing).toEqual([])
    expect(cleaned.scene).toBe(scene)
  })
})
