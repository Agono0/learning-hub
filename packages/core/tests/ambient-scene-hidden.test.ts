import { describe, expect, it } from 'vitest'
import {
  hiddenSceneCount,
  hiddenScenesInOrder,
  sceneForSession,
  visibleScenes,
  withSceneHidden,
} from '../src/ambient/scene-hidden.js'

const SCENES = [
  { id: 'dawn', sortOrder: 0 },
  { id: 'rain', sortOrder: 1 },
  { id: 'cafe', sortOrder: 2 },
  { id: 'night', sortOrder: 3 },
]

describe('visibleScenes (AMB-14100 rule 2)', () => {
  it('drops a hidden scene and leaves the rest in the catalog order', () => {
    expect(visibleScenes(SCENES, ['cafe']).map((s) => s.id)).toEqual(['dawn', 'rain', 'night'])
  })

  it('shows every scene when nothing is hidden', () => {
    expect(visibleScenes(SCENES, [])).toEqual(SCENES)
  })

  it('puts a scene back in its own place, not at the end', () => {
    expect(visibleScenes(SCENES, []).map((s) => s.id)).toEqual(['dawn', 'rain', 'cafe', 'night'])
  })
})

describe('hiddenScenesInOrder (AMB-14102 rule 2)', () => {
  it('lists hidden scenes in the list order, not the order they were hidden', () => {
    expect(hiddenScenesInOrder(SCENES, ['night', 'rain']).map((s) => s.id)).toEqual([
      'rain',
      'night',
    ])
  })
})

describe('hiddenSceneCount (AMB-14102 rule 1)', () => {
  it('counts the hidden scenes the list still has', () => {
    expect(hiddenSceneCount(SCENES, ['rain', 'night'])).toBe(2)
  })

  it('does not count a hidden id whose scene was deleted', () => {
    expect(hiddenSceneCount(SCENES, ['rain', 'gone'])).toBe(1)
  })

  it('is zero when nothing is hidden, so the control has nothing to show', () => {
    expect(hiddenSceneCount(SCENES, [])).toBe(0)
  })
})

describe('sceneForSession (AMB-14101 rules 1 and 2)', () => {
  it('returns a hidden scene unchanged for a session that names it', () => {
    expect(sceneForSession(SCENES, 'cafe')?.id).toBe('cafe')
  })

  it('returns nothing for a scene that is gone, so the caller can pick a fallback', () => {
    expect(sceneForSession(SCENES, 'gone')).toBeUndefined()
  })
})

describe('withSceneHidden (AMB-14104)', () => {
  it('changes the flag and nothing else', () => {
    expect(withSceneHidden({ id: 'rain', sortOrder: 1, name: 'Rain' }, true)).toEqual({
      id: 'rain',
      sortOrder: 1,
      name: 'Rain',
      hidden: true,
    })
  })
})
