/** Motion rules for a scene pack (spec 08 file 35, AMB-3302). */
import { describe, expect, it } from 'vitest'
import {
  SCENE_ASSET_CAP_MB,
  SCENE_CLOCK_CONTRAST,
  SCENE_MAX_FPS,
  SCENE_MAX_MOVING_LAYERS,
  sceneFailures,
} from '../src/audio/pack-rules/scene-rules'

const good = {
  movingLayers: 2,
  fps: 30,
  usesFlashOrStrobe: false,
  stillFrameChosen: true,
  brightestContrast: 5,
  darkestContrast: 4.6,
  animatesWithActivity: false,
  sizeMb: 6,
  frameBudgetMissesInReview: 0,
}

describe('the scene checks', () => {
  it('passes a calm scene inside every limit', () => {
    expect(sceneFailures(good)).toEqual([])
    expect([SCENE_MAX_MOVING_LAYERS, SCENE_MAX_FPS, SCENE_ASSET_CAP_MB]).toEqual([3, 30, 8])
  })

  it('names a scene that moves too much or too fast', () => {
    expect(sceneFailures({ ...good, movingLayers: 4 })).toEqual(['more than three moving layers'])
    expect(sceneFailures({ ...good, fps: 60 })).toEqual(['frame rate over 30'])
    expect(sceneFailures({ ...good, usesFlashOrStrobe: true })).toEqual(['flash or strobe'])
  })

  it('requires a chosen still frame and clock contrast at both ends', () => {
    expect(sceneFailures({ ...good, stillFrameChosen: false })).toEqual([
      'still frame not chosen by the author',
    ])
    expect(sceneFailures({ ...good, darkestContrast: SCENE_CLOCK_CONTRAST - 0.1 })).toEqual([
      'clock contrast below 4.5',
    ])
  })

  it('refuses activity-bound motion, an oversized pack and two budget misses', () => {
    expect(sceneFailures({ ...good, animatesWithActivity: true })).toEqual([
      'motion bound to activity',
    ])
    expect(sceneFailures({ ...good, sizeMb: 9 })).toEqual(['assets are 9 MB, over the 8 MB cap'])
    expect(sceneFailures({ ...good, frameBudgetMissesInReview: 2 })).toEqual([
      'frame budget missed twice in review',
    ])
  })
})
