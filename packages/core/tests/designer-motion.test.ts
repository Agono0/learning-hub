/** Motion tokens and the reduced-motion path (DSG-303). */
import { describe, expect, it } from 'vitest'
import {
  MAX_AUTHORED_MS,
  MOTION_TOKENS,
  clampAuthoredMs,
  hoverAffordance,
  normalizeMotionToken,
  resolveMotion,
  slideInOffset,
  widgetsMissingStaticState,
} from '../src/designer/motion'

describe('tokens', () => {
  it('zeroes every token under reduced motion', () => {
    for (const name of ['calm', 'quick', 'none'] as const) {
      expect(resolveMotion(name, { reducedMotion: true })).toMatchObject({
        durationMs: 0,
        paintFinalState: true,
      })
    }
  })

  it('keeps authored durations under the ceiling and refuses longer ones', () => {
    expect(resolveMotion('calm', { reducedMotion: false }).durationMs).toBeLessThanOrEqual(
      MAX_AUTHORED_MS,
    )
    expect(() => clampAuthoredMs(MAX_AUTHORED_MS + 1)).toThrow(RangeError)
    expect(clampAuthoredMs(MAX_AUTHORED_MS)).toBe(MAX_AUTHORED_MS)
  })

  it('disables parallax entirely rather than shortening it', () => {
    expect(resolveMotion('calm', { reducedMotion: true }).parallax).toBe(false)
    expect(resolveMotion('calm', { reducedMotion: false }).parallax).toBe(true)
  })

  it('treats an unknown token as calm and never as a free duration', () => {
    expect(normalizeMotionToken('slow-ish')).toBe('calm')
    expect(normalizeMotionToken(undefined)).toBe('calm')
    expect(Object.keys(MOTION_TOKENS)).toEqual(['calm', 'quick', 'none'])
  })
})

describe('static affordances', () => {
  it('turns hover lift into a border change under reduced motion', () => {
    expect(hoverAffordance({ reducedMotion: true }).transform).toBe('none')
    expect(hoverAffordance({ reducedMotion: true }).border).not.toBe('1px solid transparent')
    expect(hoverAffordance({ reducedMotion: false }).transform).toContain('translateY')
  })

  it('slides in from the reading side', () => {
    expect(slideInOffset('ltr')).toBe('-24px')
    expect(slideInOffset('rtl')).toBe('24px')
  })

  it('requires every animated widget to expose a static state', () => {
    const widgets = [
      { id: 'ring', animated: true, staticStateAttribute: 'data-state' },
      { id: 'burst', animated: true },
      { id: 'label', animated: false },
    ]
    expect(widgetsMissingStaticState(widgets)).toEqual(['burst'])
  })
})
