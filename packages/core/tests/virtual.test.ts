/**
 * @file packages/core/tests/virtual.test.ts
 * @description Position, count and focus for a virtualized list (LDG-001).
 *
 * The cases follow the rules in order: set size and position on every row, paging by a viewport, a
 * focused row kept mounted when the window moves past it, jumping to an item, and the count line for
 * the slice on screen. All of it is arithmetic, so nothing here needs a browser.
 */

import { describe, expect, it } from 'vitest'
import {
  countLineParts,
  focusedRowOutside,
  pageScrollTop,
  rowA11yProps,
  scrollTopForIndex,
} from '../src/large/virtual'

describe('rowA11yProps', () => {
  it('gives the first row of a 1200 item list set size 1200 and position 1', () => {
    expect(rowA11yProps(0, 1200)).toEqual({
      role: 'listitem',
      'aria-setsize': 1200,
      'aria-posinset': 1,
    })
  })

  it('gives the last row position 1200', () => {
    expect(rowA11yProps(1199, 1200)['aria-posinset']).toBe(1200)
  })

  it('clamps an index outside the list instead of emitting a zero or a negative position', () => {
    expect(rowA11yProps(-5, 1200)['aria-posinset']).toBe(1)
    expect(rowA11yProps(9999, 1200)['aria-posinset']).toBe(1200)
    expect(rowA11yProps(0, 0)['aria-setsize']).toBe(0)
  })

  it('floors a fractional index', () => {
    expect(rowA11yProps(3.7, 10)['aria-posinset']).toBe(4)
  })
})

describe('countLineParts', () => {
  it('reports the slice at scrollTop 4000 as 97 to 120 of 1200', () => {
    expect(countLineParts({ startIndex: 96, endIndex: 120 }, 1200)).toEqual({
      from: 97,
      to: 120,
      total: 1200,
    })
  })

  it('reports nothing for an empty list', () => {
    expect(countLineParts({ startIndex: 0, endIndex: 0 }, 0)).toBeNull()
  })

  it('reports nothing for a window that scrolled past the end', () => {
    expect(countLineParts({ startIndex: 1200, endIndex: 1200 }, 1200)).toBeNull()
  })

  it('clamps a window that runs past the item count', () => {
    expect(countLineParts({ startIndex: 1181, endIndex: 1205 }, 1200)).toEqual({
      from: 1182,
      to: 1200,
      total: 1200,
    })
  })
})

describe('focusedRowOutside', () => {
  it('keeps a focused row that the window has moved past', () => {
    expect(focusedRowOutside({ startIndex: 96, endIndex: 120 }, 500, 1200)).toBe(500)
    expect(focusedRowOutside({ startIndex: 96, endIndex: 120 }, 40, 1200)).toBe(40)
  })

  it('adds nothing when the focused row is already rendered', () => {
    expect(focusedRowOutside({ startIndex: 96, endIndex: 120 }, 100, 1200)).toBeNull()
    expect(focusedRowOutside({ startIndex: 0, endIndex: 20 }, 0, 1200)).toBeNull()
  })

  it('adds nothing for no focus or an index outside the list', () => {
    expect(focusedRowOutside({ startIndex: 0, endIndex: 20 }, null, 1200)).toBeNull()
    expect(focusedRowOutside({ startIndex: 0, endIndex: 20 }, -1, 1200)).toBeNull()
    expect(focusedRowOutside({ startIndex: 0, endIndex: 20 }, 1200, 1200)).toBeNull()
  })
})

describe('pageScrollTop', () => {
  it('moves one viewport per page key', () => {
    expect(
      pageScrollTop({
        direction: 'pageDown',
        scrollTop: 0,
        viewportHeight: 600,
        totalHeight: 48000,
      }),
    ).toBe(600)
    expect(
      pageScrollTop({
        direction: 'pageUp',
        scrollTop: 600,
        viewportHeight: 600,
        totalHeight: 48000,
      }),
    ).toBe(0)
  })

  it('never scrolls above the top or past the last full viewport', () => {
    expect(
      pageScrollTop({ direction: 'pageUp', scrollTop: 0, viewportHeight: 600, totalHeight: 48000 }),
    ).toBe(0)
    expect(
      pageScrollTop({
        direction: 'pageDown',
        scrollTop: 47300,
        viewportHeight: 600,
        totalHeight: 48000,
      }),
    ).toBe(47400)
  })
})

describe('scrollTopForIndex', () => {
  it('puts the requested item at the top of the viewport', () => {
    expect(
      scrollTopForIndex({ index: 97, rowHeight: 40, viewportHeight: 600, totalHeight: 48000 }),
    ).toBe(3880)
  })

  it('clamps to the last full viewport at the end of the list', () => {
    expect(
      scrollTopForIndex({ index: 1199, rowHeight: 40, viewportHeight: 600, totalHeight: 48000 }),
    ).toBe(47400)
  })

  it('returns zero for a degenerate row height', () => {
    expect(
      scrollTopForIndex({ index: 5, rowHeight: 0, viewportHeight: 600, totalHeight: 48000 }),
    ).toBe(0)
  })
})
