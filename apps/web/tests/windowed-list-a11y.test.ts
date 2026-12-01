/**
 * @file apps/web/tests/windowed-list-a11y.test.ts
 * @description A windowed list tells the truth about its size (spec 16.69 LDG-008).
 *
 * Only the visible slice of a windowed list is in the DOM. Without `aria-setsize` and
 * `aria-posinset` a screen reader announces a 1200 item list as "list, 20 items" and counts
 * positions from the top of the window, so item 1186 reads as item 1. These tests pin the row
 * attributes, the count line and the window arithmetic they depend on.
 */

import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { windowCountText, windowRange } from '../src/lib/use-windowed-list'
import { WindowedTaskList } from '../src/components/tasks/WindowedTaskList'

const h = React.createElement

const items = Array.from({ length: 1200 }, (_, i) => `Task ${i + 1}`)

describe('the count line', () => {
  it('says what the window shows out of the whole list', () => {
    expect(windowCountText(0, 20, 1200)).toBe('Showing 1 to 20 of 1200')
  })

  it('counts from one, not from the window start', () => {
    expect(windowCountText(96, 120, 1200)).toBe('Showing 97 to 120 of 1200')
  })

  it('handles an empty list without pretending', () => {
    expect(windowCountText(0, 0, 0)).toBe('No items')
  })

  it('never reports a last row past the end of the list', () => {
    expect(windowCountText(1195, 1300, 1200)).toBe('Showing 1196 to 1200 of 1200')
  })

  it('handles a one item list', () => {
    expect(windowCountText(0, 1, 1)).toBe('Showing 1 to 1 of 1')
  })
})

describe('the window arithmetic the attributes rely on', () => {
  it('matches the documented values for 1200 rows of 40 px', () => {
    const top = windowRange({ scrollTop: 0, viewportHeight: 600, rowHeight: 40, itemCount: 1200 })
    expect(top).toEqual({ startIndex: 0, endIndex: 20, offsetY: 0, totalHeight: 48000 })

    const mid = windowRange({
      scrollTop: 4000,
      viewportHeight: 600,
      rowHeight: 40,
      itemCount: 1200,
    })
    expect(mid).toEqual({ startIndex: 96, endIndex: 120, offsetY: 3840, totalHeight: 48000 })

    // A real browser clamps scrollTop to totalHeight - viewportHeight.
    const bottom = windowRange({
      scrollTop: 47400,
      viewportHeight: 600,
      rowHeight: 40,
      itemCount: 1200,
    })
    expect(bottom.startIndex).toBe(1181)
    expect(bottom.endIndex).toBe(1200)
    expect(windowCountText(bottom.startIndex, bottom.endIndex, 1200)).toBe(
      'Showing 1182 to 1200 of 1200',
    )
  })

  it('returns an empty window for an empty list', () => {
    expect(windowRange({ scrollTop: 0, viewportHeight: 600, rowHeight: 40, itemCount: 0 })).toEqual(
      {
        startIndex: 0,
        endIndex: 0,
        offsetY: 0,
        totalHeight: 0,
      },
    )
  })
})

describe('the rows carry their position in the whole list', () => {
  const render = (count: number): string =>
    renderToStaticMarkup(
      h(WindowedTaskList<string>, {
        items: items.slice(0, count),
        rowHeight: 40,
        height: 600,
        ariaLabel: 'Tasks',
        renderItem: (item: string) => h('span', null, item),
      }),
    )

  it('gives every rendered row a listitem role with the real set size', () => {
    const html = render(1200)
    expect(html).toContain('role="listitem"')
    expect(html).toContain('aria-setsize="1200"')
    expect(html).toContain('aria-posinset="1"')
    expect(html).toContain('aria-posinset="20"')
  })

  it('keeps the list itself labelled and the positioning wrapper transparent', () => {
    const html = render(1200)
    expect(html).toContain('role="list"')
    expect(html).toContain('aria-label="Tasks"')
    expect(html).toContain('role="presentation"')
  })

  it('shows the count line for the reader who cannot see the scrollbar', () => {
    expect(render(1200)).toContain('Showing 1 to 20 of 1200')
  })

  it('says so when there is nothing to show', () => {
    expect(render(0)).toContain('No items')
  })
})
