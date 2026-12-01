import { describe, expect, it } from 'vitest'
import { DEFAULT_TAP_ZONES, TAP_ZONE_STEPS, swipeTarget, tapTarget } from '../src/reading/tap-zones'

describe('tap zones', () => {
  it('turns back on the left edge and forward on the right', () => {
    expect(tapTarget(20, 1000)).toBe('previous')
    expect(tapTarget(980, 1000)).toBe('next')
  })

  it('toggles the toolbars in the middle', () => {
    expect(tapTarget(500, 1000)).toBe('toolbars')
  })

  it('swaps the edges in a right-to-left document', () => {
    expect(tapTarget(20, 1000, { rtl: true })).toBe('next')
    expect(tapTarget(980, 1000, { rtl: true })).toBe('previous')
  })

  it('does nothing on an ink page or when switched off', () => {
    expect(tapTarget(20, 1000, { inkPage: true })).toBe('none')
    expect(tapTarget(20, 1000, { zones: { ...DEFAULT_TAP_ZONES, enabled: false } })).toBe('none')
  })

  it('keeps the edge inside the offered range whatever is stored', () => {
    expect(tapTarget(400, 1000, { zones: { ...DEFAULT_TAP_ZONES, widthPercent: 99 } })).toBe(
      'toolbars',
    )
    expect(tapTarget(150, 1000, { zones: { ...DEFAULT_TAP_ZONES, widthPercent: 10 } })).toBe(
      'toolbars',
    )
    expect(TAP_ZONE_STEPS).toContain(25)
  })
})

describe('swipes', () => {
  it('turns a page once the drag passes the threshold', () => {
    expect(swipeTarget(-60, 5, { zones: DEFAULT_TAP_ZONES })).toBe('next')
    expect(swipeTarget(60, 5, { zones: DEFAULT_TAP_ZONES })).toBe('previous')
  })

  it('ignores a short drag and a mostly vertical one', () => {
    expect(swipeTarget(-10, 2, { zones: DEFAULT_TAP_ZONES })).toBeNull()
    expect(swipeTarget(-60, 90, { zones: DEFAULT_TAP_ZONES })).toBeNull()
  })

  it('swaps direction in a right-to-left document', () => {
    expect(swipeTarget(-60, 5, { zones: DEFAULT_TAP_ZONES, rtl: true })).toBe('previous')
  })
})
