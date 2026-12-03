import { describe, expect, it } from 'vitest'
import { stepKey } from '../src/components/graph/TimeSlider'

describe('time slider keys follow the reading direction', () => {
  it('moves forward with the arrow the reader sees as forward', () => {
    expect(stepKey('ArrowRight', false, 'ltr')).toBe(1)
    expect(stepKey('ArrowLeft', false, 'ltr')).toBe(-1)
    expect(stepKey('ArrowLeft', false, 'rtl')).toBe(1)
    expect(stepKey('ArrowRight', false, 'rtl')).toBe(-1)
  })

  it('keeps a week per Shift and a month per Page key in both directions', () => {
    expect(stepKey('ArrowLeft', true, 'rtl')).toBe(7)
    expect(stepKey('ArrowRight', true, 'rtl')).toBe(-7)
    expect(stepKey('ArrowRight', true, 'ltr')).toBe(7)
    expect(stepKey('PageUp', false, 'rtl')).toBe('month')
    expect(stepKey('PageDown', false, 'rtl')).toBe('month')
  })

  it('leaves vertical and unrelated keys alone', () => {
    for (const key of ['ArrowUp', 'ArrowDown', 'Home', 'End', 'Tab', 'a']) {
      expect(stepKey(key, false, 'rtl'), key).toBeNull()
    }
  })

  it('defaults to left-to-right when no direction is given', () => {
    expect(stepKey('ArrowRight', false)).toBe(1)
  })
})
