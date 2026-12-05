/**
 * Scene labels (spec 08.09, AMB-956): which name a reader sees, and the fallback when there is no
 * reviewed translation or the scene is not a bundled one.
 */
import { describe, expect, it } from 'vitest'
import { sceneLabel } from '@/lib/scene-labels'

describe('a bundled scene', () => {
  it('shows the reviewed Arabic name to an Arabic reader', () => {
    expect(sceneLabel('builtin-scene-rainy-cafe', 'Rainy cafe', 'ar')).toEqual({
      name: 'مقهى تحت المطر',
      translated: true,
    })
  })

  it('shows the English name to everyone else', () => {
    expect(sceneLabel('builtin-scene-rainy-cafe', 'Rainy cafe', 'en')).toEqual({
      name: 'Rainy cafe',
      translated: false,
    })
    expect(sceneLabel('builtin-scene-rainy-cafe', 'Rainy cafe', 'fr')).toEqual({
      name: 'Rainy cafe',
      translated: false,
    })
  })

  it('treats any Arabic locale tag as Arabic', () => {
    expect(sceneLabel('builtin-scene-night-study', 'Night study', 'ar-EG').name).toBe('دراسة ليلية')
  })
})

describe('a scene the person made', () => {
  it('keeps its own name in every locale', () => {
    expect(sceneLabel('scene-01HXYZ', 'My rainy room', 'ar')).toEqual({
      name: 'My rainy room',
      translated: false,
    })
  })

  it('never returns an empty label for a named scene', () => {
    expect(sceneLabel('scene-01HXYZ', '  Reading nook  ', 'ar').name).toBe('Reading nook')
  })
})
