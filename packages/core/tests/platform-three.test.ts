import { describe, expect, it } from 'vitest'
import { calculateHourglassProgress, getDecorPlacement } from '../src/world/procedural'
import {
  COMPOSER_PASSES,
  WORLD_MOODS,
  decorPlacement,
  growthIsProgressDriven,
  hourglassProgress,
  moodRebuildsScene,
  networkAssetRequests,
  scenesDispose,
  usesTextures,
} from '../src/platform-three'

describe('3D world layer (PLAT-985)', () => {
  it('is procedural with no asset requests (rule 1, acceptance 1)', () => {
    expect(networkAssetRequests()).toBe(0)
    expect(usesTextures()).toBe(false)
  })

  it('takes placement and progress from core (rule 2, acceptance 2)', () => {
    expect(decorPlacement('tree')).toEqual(getDecorPlacement('tree'))
    expect(hourglassProgress(0.5)).toEqual(calculateHourglassProgress(0.5))
  })

  it('keeps one composer pipeline and progress-driven growth (rules 3-4)', () => {
    expect(COMPOSER_PASSES).toEqual(['render', 'bloom', 'output'])
    expect(growthIsProgressDriven()).toBe(true)
  })

  it('disposes scenes and treats moods as data (rules 5-6, acceptance 3)', () => {
    expect(scenesDispose()).toBe(true)
    expect(WORLD_MOODS).toEqual(['dawn', 'day', 'dusk', 'night'])
    expect(moodRebuildsScene()).toBe(false)
  })
})
