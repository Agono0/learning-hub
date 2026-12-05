import { describe, expect, it } from 'vitest'
import {
  arrowStep,
  atLogicalEnd,
  atLogicalStart,
  edgeIndex,
  indexForKey,
  logicalDelta,
  pointerFraction,
  scrollFraction,
  scrollOffsetFor,
  stepIndex,
} from '../src/i18n/rtl-interaction'

describe('arrowStep', () => {
  it('maps the physical arrow to the reading direction', () => {
    expect(arrowStep('ArrowRight', 'ltr')).toBe('forward')
    expect(arrowStep('ArrowLeft', 'ltr')).toBe('backward')
    expect(arrowStep('ArrowRight', 'rtl')).toBe('backward')
    expect(arrowStep('ArrowLeft', 'rtl')).toBe('forward')
  })

  it('never mirrors vertical keys or other keys', () => {
    for (const key of ['ArrowUp', 'ArrowDown', 'Home', 'End', 'a', 'Tab']) {
      expect(arrowStep(key, 'rtl'), key).toBeNull()
    }
  })
})

describe('stepIndex', () => {
  it('wraps when looping and clamps when not', () => {
    expect(stepIndex(2, 3, 'forward')).toBe(0)
    expect(stepIndex(0, 3, 'backward')).toBe(2)
    expect(stepIndex(2, 3, 'forward', false)).toBe(2)
    expect(stepIndex(0, 3, 'backward', false)).toBe(0)
  })

  it('enters an empty or unfocused collection sensibly', () => {
    expect(stepIndex(0, 0, 'forward')).toBe(-1)
    expect(stepIndex(-1, 4, 'forward')).toBe(0)
    expect(stepIndex(-1, 4, 'backward')).toBe(3)
  })
})

describe('indexForKey', () => {
  it('walks the tabs the way the reader sees them', () => {
    expect(indexForKey('ArrowRight', 0, 3, 'ltr')).toBe(1)
    expect(indexForKey('ArrowRight', 0, 3, 'rtl')).toBe(2)
    expect(indexForKey('ArrowLeft', 0, 3, 'rtl')).toBe(1)
    expect(indexForKey('ArrowDown', 0, 3, 'rtl')).toBeNull()
  })

  it('keeps Home and End at the logical edges', () => {
    expect(edgeIndex('Home', 3)).toBe(0)
    expect(edgeIndex('End', 3)).toBe(2)
    expect(edgeIndex('End', 0)).toBeNull()
  })
})

describe('pointerFraction', () => {
  const track = { left: 100, width: 200 }

  it('measures from the start edge in both directions', () => {
    expect(pointerFraction(100, track, 'ltr')).toBe(0)
    expect(pointerFraction(300, track, 'ltr')).toBe(1)
    expect(pointerFraction(300, track, 'rtl')).toBe(0)
    expect(pointerFraction(100, track, 'rtl')).toBe(1)
    expect(pointerFraction(200, track, 'rtl')).toBe(0.5)
  })

  it('clamps outside the track and survives a zero width', () => {
    expect(pointerFraction(0, track, 'ltr')).toBe(0)
    expect(pointerFraction(999, track, 'rtl')).toBe(0)
    expect(pointerFraction(50, { left: 0, width: 0 }, 'ltr')).toBe(0)
  })
})

describe('logicalDelta', () => {
  it('flips the sign in right-to-left', () => {
    expect(logicalDelta(12, 'ltr')).toBe(12)
    expect(logicalDelta(12, 'rtl')).toBe(-12)
  })
})

describe('scroll position', () => {
  const width = 1000
  const client = 400

  it('reads the same progress from either scroll convention', () => {
    expect(scrollFraction(0, width, client, 'ltr')).toBe(0)
    expect(scrollFraction(600, width, client, 'ltr')).toBe(1)
    expect(scrollFraction(0, width, client, 'rtl')).toBe(0)
    expect(scrollFraction(-600, width, client, 'rtl')).toBe(1)
    expect(scrollFraction(300, width, client, 'rtl')).toBe(0.5)
  })

  it('turns a fraction back into the offset the browser expects', () => {
    expect(scrollOffsetFor(0.5, width, client, 'ltr')).toBe(300)
    expect(scrollOffsetFor(0.5, width, client, 'rtl')).toBe(-300)
    expect(scrollOffsetFor(2, width, client, 'ltr')).toBe(600)
  })

  it('reports the logical edges', () => {
    expect(atLogicalStart(0, width, client, 'rtl')).toBe(true)
    expect(atLogicalStart(-600, width, client, 'rtl')).toBe(false)
    expect(atLogicalEnd(-600, width, client, 'rtl')).toBe(true)
    expect(atLogicalEnd(0, width, client, 'rtl')).toBe(false)
    expect(atLogicalEnd(600, width, client, 'ltr')).toBe(true)
  })

  it('a track that fits is at both edges at once', () => {
    expect(scrollFraction(0, 400, 400, 'rtl')).toBe(0)
    expect(atLogicalStart(0, 400, 400, 'ltr')).toBe(true)
    expect(atLogicalEnd(0, 400, 400, 'ltr')).toBe(true)
  })
})
