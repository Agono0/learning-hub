/** Keyboard focus order across a designed surface (DSG-300). */
import { describe, expect, it } from 'vitest'
import {
  FOCUS_COLLAPSE_THRESHOLD,
  errorCardTabStops,
  focusAfterLayoutChange,
  focusOrder,
  focusablePlacements,
  physicalX,
  skipLinks,
  tabStops,
} from '../src/a11y/focus-order'

const dashboard = [
  { id: 'b', x: 6, y: 0, w: 6 },
  { id: 'a', x: 0, y: 0, w: 6 },
  { id: 'c', x: 0, y: 4, w: 12 },
]

describe('tab order', () => {
  it('follows visual reading order, top to bottom then start to end', () => {
    expect(focusOrder(dashboard)).toEqual(['a', 'b', 'c'])
  })

  it('reads right to left in RTL from the same stored layout', () => {
    // `x` counts from the inline start, so the widget stored at x=0 is the rightmost one on an
    // RTL surface and it is the first stop. Ordering by the mirrored physical x reversed this.
    expect(focusOrder(dashboard, { direction: 'rtl' })).toEqual(['a', 'b', 'c'])
    expect(focusOrder(dashboard)).toEqual(focusOrder(dashboard, { direction: 'rtl' }))
  })

  it('mirrors x without touching stored positions', () => {
    expect(physicalX({ id: 'a', x: 0, y: 0, w: 4 }, 'rtl')).toBe(8)
    expect(physicalX({ id: 'a', x: 0, y: 0, w: 4 }, 'ltr')).toBe(0)
  })
})

describe('tab stops', () => {
  it('collapses a widget with more than five interactive children', () => {
    const stops = tabStops([
      { id: 'busy', x: 0, y: 0, interactiveChildren: FOCUS_COLLAPSE_THRESHOLD + 1 },
      { id: 'calm', x: 0, y: 2, interactiveChildren: FOCUS_COLLAPSE_THRESHOLD },
    ])
    expect(stops).toEqual([
      { id: 'busy', collapsed: true },
      { id: 'calm', collapsed: false },
    ])
  })

  it('never sends focus to a widget that is not mounted', () => {
    const placements = [...dashboard, { id: 'lazy', x: 0, y: 8, mounted: false }]
    expect(focusablePlacements(placements).map((p) => p.id)).not.toContain('lazy')
    expect(focusOrder(focusablePlacements(placements))).not.toContain('lazy')
  })

  it('offers a skip link to the first widget and back to navigation', () => {
    expect(skipLinks(dashboard)).toEqual({ toWidgets: 'a', toNavigation: 'navigation' })
    expect(skipLinks([])).toEqual({ toWidgets: null, toNavigation: 'navigation' })
  })

  it('keeps a retry button reachable on an error card', () => {
    expect(
      errorCardTabStops([
        { id: 'a', x: 0, y: 0 },
        { id: 'broken', x: 0, y: 2, errored: true },
      ]),
    ).toEqual(['broken'])
  })
})

describe('focus after a layout change', () => {
  it('keeps focus on the same widget when it survives', () => {
    expect(focusAfterLayoutChange(['a', 'b', 'c'], 'b', dashboard)).toEqual({
      id: 'b',
      moved: false,
      announce: null,
    })
  })

  it('moves to the next surviving widget and announces it when the focused one is removed', () => {
    const result = focusAfterLayoutChange(['a', 'b', 'c'], 'b', [
      { id: 'a', x: 0, y: 0 },
      { id: 'c', x: 0, y: 4 },
    ])
    expect(result).toEqual({ id: 'c', moved: true, announce: 'focus-moved:c' })
  })

  it('falls back to the previous widget when nothing follows', () => {
    expect(focusAfterLayoutChange(['a', 'b', 'c'], 'c', [dashboard[0], dashboard[1]]).id).toBe('b')
  })
})
