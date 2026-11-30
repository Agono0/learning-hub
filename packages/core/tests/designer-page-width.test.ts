import { describe, expect, it } from 'vitest'
import {
  PAGE_WIDTH_DEFAULT,
  PAGE_WIDTH_MAX,
  PAGE_WIDTH_MIN,
  PAGE_WIDTH_STEPS,
  activeStep,
  layoutWidth,
  normalizePageWidth,
} from '../src/pages/page-width'

describe('page width (DSG-13500)', () => {
  it('clamps to 480..1200 and rounds', () => {
    expect(normalizePageWidth(100)).toBe(PAGE_WIDTH_MIN)
    expect(normalizePageWidth(5000)).toBe(PAGE_WIDTH_MAX)
    expect(normalizePageWidth(700.6)).toBe(701)
  })

  it('falls back to the default for anything that is not a number', () => {
    for (const v of [undefined, null, 'wide', NaN, Infinity]) {
      expect(normalizePageWidth(v)).toBe(PAGE_WIDTH_DEFAULT)
    }
  })

  it('keeps the chosen width in a wide window and never exceeds a narrow one', () => {
    expect(layoutWidth(1100, 1600)).toBe(1100)
    expect(layoutWidth(1100, 700)).toBe(700)
    expect(layoutWidth(1100, 1600)).toBe(1100)
  })

  it('ignores an unusable window width', () => {
    expect(layoutWidth(800, 0)).toBe(800)
    expect(layoutWidth(800, NaN)).toBe(800)
  })

  it('marks a step only when the width equals it', () => {
    expect(activeStep(560)).toBe('narrow')
    expect(activeStep(800)).toBe('medium')
    expect(activeStep(1100)).toBe('wide')
    expect(activeStep(900)).toBeNull()
  })

  it('has three steps inside the range', () => {
    expect(PAGE_WIDTH_STEPS).toHaveLength(3)
    for (const s of PAGE_WIDTH_STEPS) expect(normalizePageWidth(s.width)).toBe(s.width)
  })
})
