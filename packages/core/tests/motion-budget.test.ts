/** Scene motion budget (spec 08 file 28, AMB-2800). */
import { describe, expect, it } from 'vitest'
import {
  FRAME_BUDGET_MS,
  LOW_BATTERY_FPS,
  MAX_CONTINUOUS_FPS,
  MAX_MOVING_LAYERS,
  continuousFpsAllowed,
  frameRateFor,
  frameVerdict,
  manifestErrors,
  paintAllowed,
  reduceLayers,
  transitionFpsAllowed,
  visibilityChange,
} from '../src/motion/budget'

const layer = (id: string, moving = true) => ({ id, moving, paint: 'canvas' as const })

describe('layer budget', () => {
  it('keeps three moving layers and drops the rest', () => {
    const budget = reduceLayers([layer('a'), layer('b'), layer('c'), layer('d'), layer('e')])
    expect(budget.moving.map((l) => l.id)).toEqual(['a', 'b', 'c'])
    expect(budget.dropped).toEqual(['d', 'e'])
    expect(budget.moving.length).toBe(MAX_MOVING_LAYERS)
  })

  it('leaves still layers alone', () => {
    const budget = reduceLayers([layer('a', false), layer('b'), layer('c', false)])
    expect(budget.moving.map((l) => l.id)).toEqual(['b'])
    expect(budget.dropped).toEqual([])
  })
})

describe('manifest', () => {
  it('accepts a scene inside the budget', () => {
    expect(manifestErrors({ movingLayers: 3, frameBudgetMs: FRAME_BUDGET_MS })).toEqual([])
  })

  it('refuses a scene over three moving layers or over the frame budget', () => {
    expect(manifestErrors({ movingLayers: 4, frameBudgetMs: 16 })).toHaveLength(1)
    expect(manifestErrors({ movingLayers: 1, frameBudgetMs: 33 })).toHaveLength(1)
  })
})

describe('frame verdict', () => {
  it('tolerates one slow frame', () => {
    expect(frameVerdict([10, 12, 40, 11, 12])).toBe('ok')
  })

  it('goes still after sustained misses', () => {
    // 30 ms a frame, so a hundred missed frames is the three seconds of rule 2.
    expect(frameVerdict([10, ...Array<number>(100).fill(30)])).toBe('still')
    expect(frameVerdict([10, ...Array<number>(50).fill(30)])).toBe('ok')
  })

  it('resets the run when a frame meets the budget', () => {
    expect(frameVerdict([30, 30, 10, 30, 30, 10, 30, 30])).toBe('ok')
  })
})

describe('rates and visibility', () => {
  it('caps continuous motion at 30 and allows a faster transition', () => {
    expect(continuousFpsAllowed(MAX_CONTINUOUS_FPS)).toBe(true)
    expect(continuousFpsAllowed(45)).toBe(false)
    expect(transitionFpsAllowed(45)).toBe(true)
  })

  it('pauses when hidden and resumes on return', () => {
    expect(visibilityChange(true)).toBe('pause')
    expect(visibilityChange(false)).toBe('resume')
  })

  it('lowers the rate on a low battery device', () => {
    expect(frameRateFor({ lowBattery: true })).toBe(LOW_BATTERY_FPS)
    expect(frameRateFor({ lowBattery: false })).toBe(MAX_CONTINUOUS_FPS)
  })

  it('paints with canvas or transform, never layout', () => {
    expect(paintAllowed('canvas')).toBe(true)
    expect(paintAllowed('transform')).toBe(true)
    expect(paintAllowed('layout')).toBe(false)
  })
})
