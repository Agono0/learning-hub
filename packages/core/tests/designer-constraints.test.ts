/** Per-widget size constraints (DSG-901). */
import { describe, expect, it } from 'vitest'
import {
  GRID_WIDTH_UNITS,
  clampSize,
  dropSize,
  effectiveMax,
  repairLayout,
  repairPlacement,
  snapToAspect,
  withinConstraint,
  type SizeConstraint,
} from '../src/designer/constraints'

const chart: SizeConstraint = { minW: 3, minH: 2, maxW: 12, maxH: 6 }
const square: SizeConstraint = { minW: 2, minH: 2, maxW: 6, maxH: 6, aspect: 1 }

describe('range', () => {
  it('clamps into range and never past the grid width', () => {
    expect(clampSize(chart, { w: 1, h: 1 })).toEqual({ w: 3, h: 2 })
    expect(clampSize(chart, { w: 20, h: 20 })).toEqual({ w: 12, h: 6 })
    expect(effectiveMax({ ...chart, maxW: 40 }).w).toBe(GRID_WIDTH_UNITS)
    expect(withinConstraint(chart, { w: 3, h: 2 })).toBe(true)
    expect(withinConstraint(chart, { w: 2, h: 2 })).toBe(false)
  })
})

describe('aspect', () => {
  it('snaps to the nearest valid square', () => {
    expect(snapToAspect(square, { w: 4, h: 2 })).toEqual({ w: 2, h: 2 })
    expect(snapToAspect(square, { w: 4, h: 4 })).toEqual({ w: 4, h: 4 })
    expect(snapToAspect(square, { w: 6, h: 1 })).toEqual({ w: 2, h: 2 })
  })
})

describe('drops and repairs', () => {
  it('places a too-small drop at the minimum and says so', () => {
    expect(dropSize(chart, { w: 1, h: 1 })).toEqual({
      size: { w: 3, h: 2 },
      note: 'placed-at-minimum',
    })
    expect(dropSize(chart, { w: 4, h: 3 }).note).toBeNull()
  })

  it('reports the reason a placement was repaired', () => {
    expect(repairPlacement(chart, { id: 'chart:1', w: 2, h: 2 })?.reason).toBe('below-minimum')
    expect(repairPlacement(chart, { id: 'chart:1', w: 13, h: 2 })?.reason).toBe('above-maximum')
    expect(repairPlacement(chart, { id: 'chart:1', w: 4, h: 3 })).toBeNull()
    expect(repairPlacement(square, { id: 'sq:1', w: 5, h: 2 })?.reason).toBe('aspect')
  })

  it('repairs a whole layout on open and skips unknown widget types', () => {
    const repairs = repairLayout({ chart, square }, [
      { id: 'chart:1', w: 1, h: 1 },
      { id: 'square:1', w: 4, h: 4 },
      { id: 'gone:1', w: 1, h: 1 },
    ])
    expect(repairs).toHaveLength(1)
    expect(repairs[0].id).toBe('chart:1')
  })
})
