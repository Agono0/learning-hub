/**
 * @file packages/core/tests/windowing.test.ts
 * @description The documented windows of a large list (LDG-008).
 *
 * The windowing math itself lives in `apps/web/src/lib/use-windowed-list.ts` and is asserted against
 * this table in `apps/web/tests/windowed-list-a11y.test.ts`. This file checks the table is what the
 * documented arithmetic says it is, so a wrong expected value fails here rather than silently
 * blessing a wrong implementation.
 */

import { describe, expect, it } from 'vitest'
import { DOCUMENTED_WINDOWS, WINDOWING_FIXTURE, WINDOWING_GAPS } from '../src/large/windowing'

/** The arithmetic as the spec writes it, over one documented window. */
function compute(win: (typeof DOCUMENTED_WINDOWS)[number]) {
  const totalHeight = win.itemCount * win.rowHeight
  if (win.itemCount === 0 || win.rowHeight <= 0) {
    return { startIndex: 0, endIndex: 0, offsetY: 0, totalHeight: 0 }
  }
  const firstVisible = Math.floor(Math.max(0, win.scrollTop) / win.rowHeight)
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
  const startIndex = clamp(firstVisible - win.overscan, 0, win.itemCount)
  const visibleCount = Math.ceil(win.viewportHeight / win.rowHeight) + 1
  const endIndex = clamp(firstVisible + visibleCount + win.overscan, 0, win.itemCount)
  return { startIndex, endIndex, offsetY: startIndex * win.rowHeight, totalHeight }
}

describe('DOCUMENTED_WINDOWS', () => {
  it.each(DOCUMENTED_WINDOWS.map((w) => [w.label, w] as const))(
    'matches the documented arithmetic: %s',
    (_label, win) => {
      expect(compute(win)).toEqual({
        startIndex: win.startIndex,
        endIndex: win.endIndex,
        offsetY: win.offsetY,
        totalHeight: win.totalHeight,
      })
    },
  )

  it('covers the top, a scrolled position, both ends of the clamp and both degenerate cases', () => {
    const scrollTops = DOCUMENTED_WINDOWS.map((w) => w.scrollTop)
    expect(scrollTops).toContain(0)
    expect(scrollTops).toContain(4000)
    expect(scrollTops).toContain(99999)
    expect(scrollTops).toContain(47400)
    expect(DOCUMENTED_WINDOWS.some((w) => w.itemCount === 0)).toBe(true)
    expect(DOCUMENTED_WINDOWS.some((w) => w.rowHeight === 0)).toBe(true)
  })

  it('says a 1200 item list of 40 px rows is 48000 px tall', () => {
    const win = DOCUMENTED_WINDOWS.find((w) => w.label === 'scrollTop 4000')
    expect(win?.totalHeight).toBe(48000)
    expect(win?.endIndex).toBe(120)
  })
})

describe('WINDOWING_FIXTURE', () => {
  it('covers the sizes the spec names', () => {
    expect(WINDOWING_FIXTURE.itemCounts).toEqual([0, 1, 20, 1200, 50000])
    expect(WINDOWING_FIXTURE.rowHeights).toEqual([40, 56])
    expect(WINDOWING_FIXTURE.viewportHeights).toEqual([300, 600, 900])
  })
})

describe('WINDOWING_GAPS', () => {
  it('records the three gaps the renderer closed in this batch', () => {
    expect(WINDOWING_GAPS.map((g) => g.id)).toEqual([
      'rows-have-no-set-size',
      'focus-lost-on-recycle',
      'scroll-unthrottled',
    ])
  })

  it('gives every gap a fix', () => {
    for (const gap of WINDOWING_GAPS) {
      expect(gap.fix.length).toBeGreaterThan(0)
    }
  })
})
