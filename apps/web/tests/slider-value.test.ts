/**
 * Slider typed input (spec 16.77 UIK-003): the number a person types lands on the same scale as the
 * track, and text that cannot be read leaves the setting alone instead of resetting it.
 */
import { describe, expect, it } from 'vitest'
import { clampToBounds, nextSliderValue, parseSliderInput, snapToStep } from '@/lib/slider-value'

const bounds = { min: 5, max: 60, step: 5 }

describe('slider bounds and steps', () => {
  it('clamps into range', () => {
    expect(clampToBounds(2, bounds)).toBe(5)
    expect(clampToBounds(90, bounds)).toBe(60)
    expect(clampToBounds(25, bounds)).toBe(25)
  })

  it('snaps to the nearest step from the minimum', () => {
    expect(snapToStep(23, bounds)).toBe(25)
    expect(snapToStep(21, bounds)).toBe(20)
    expect(snapToStep(200, bounds)).toBe(60)
  })

  it('keeps a fractional step exact', () => {
    expect(snapToStep(0.31, { min: 0, max: 1, step: 0.1 })).toBe(0.3)
  })
})

describe('typed input', () => {
  it('reads a typed number onto the step grid', () => {
    expect(parseSliderInput('23', bounds)).toBe(25)
    expect(parseSliderInput(' 60 ', bounds)).toBe(60)
  })

  it('refuses empty and unreadable text', () => {
    expect(parseSliderInput('', bounds)).toBeNull()
    expect(parseSliderInput('   ', bounds)).toBeNull()
    expect(parseSliderInput('abc', bounds)).toBeNull()
    expect(parseSliderInput('1e', bounds)).toBeNull()
  })

  it('leaves the current value alone when the text cannot be read', () => {
    expect(nextSliderValue('abc', 30, bounds)).toBe(30)
    expect(nextSliderValue('', 30, bounds)).toBe(30)
    expect(nextSliderValue('45', 30, bounds)).toBe(45)
  })
})
