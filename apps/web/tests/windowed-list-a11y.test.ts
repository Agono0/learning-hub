/**
 * @file apps/web/tests/windowed-list-a11y.test.ts
 * @description What a screen reader gets from a 1200 item windowed list (LDG-001, LDG-008).
 *
 * Three things are asserted here: the real `windowRange` produces every window the spec documents, the
 * rendered rows carry the set size and their own position instead of reading as "20 items", and the
 * scroll writer coalesces a burst of scroll events into one write per frame.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DOCUMENTED_WINDOWS } from '@learning-hub/core/large/windowing'
import { windowRange } from '../src/lib/use-windowed-list'
import { createFrameWriter } from '../src/lib/scroll-frame'
import {
  WindowedTaskList,
  type WindowedTaskListProps,
} from '../src/components/tasks/WindowedTaskList'

const ItemList = WindowedTaskList as unknown as (
  props: WindowedTaskListProps<{ id: number; title: string }>,
) => React.ReactElement

describe('windowRange against the documented windows', () => {
  it.each(DOCUMENTED_WINDOWS.map((w) => [w.label, w] as const))('%s', (_label, win) => {
    expect(
      windowRange({
        scrollTop: win.scrollTop,
        viewportHeight: win.viewportHeight,
        rowHeight: win.rowHeight,
        itemCount: win.itemCount,
        overscan: win.overscan,
      }),
    ).toEqual({
      startIndex: win.startIndex,
      endIndex: win.endIndex,
      offsetY: win.offsetY,
      totalHeight: win.totalHeight,
    })
  })
})

describe('WindowedTaskList rows', () => {
  const ROW = 72
  const items = Array.from({ length: 1200 }, (_, i) => ({ id: i + 1, title: `Task ${i + 1}` }))

  function renderList(props: Partial<WindowedTaskListProps<{ id: number; title: string }>> = {}) {
    return renderToString(
      React.createElement(ItemList, {
        items,
        rowHeight: ROW,
        height: 600,
        renderItem: (item: { id: number; title: string }) =>
          React.createElement('div', { key: item.id }, item.title),
        ariaLabel: 'Virtualized tasks',
        ...props,
      }),
    )
  }

  it('tells a screen reader the list has 1200 items, not 20', () => {
    const html = renderList()
    expect(html).toContain('aria-setsize="1200"')
    expect(html).toContain('role="listitem"')
    expect(html).not.toContain('aria-setsize="20"')
  })

  it('gives each row its own position, starting at 1', () => {
    const html = renderList()
    expect(html).toContain('aria-posinset="1"')
    expect(html).toContain('aria-posinset="2"')
  })

  it('says which slice is on screen', () => {
    const html = renderList()
    // 600 / 72 → ceil(8.33) = 9 visible + 1 partial + 4 overscan below = 14 rows, so 1 to 14 of 1200.
    expect(html).toContain('Showing 1 to 14 of 1200')
  })

  it('still renders only the slice', () => {
    const html = renderList()
    const rendered = (html.match(/Task \d+/g) ?? []).length
    expect(rendered).toBeLessThanOrEqual(20)
  })

  it('says there are no items for an empty list', () => {
    const html = renderToString(
      React.createElement(ItemList, {
        items: [],
        rowHeight: ROW,
        height: 600,
        renderItem: () => null,
        ariaLabel: 'Virtualized tasks',
      }),
    )
    expect(html).toContain('No items')
  })

  it('can hide the count line', () => {
    expect(renderList({ showCount: false })).not.toContain('Showing 1 to')
  })
})

describe('createFrameWriter', () => {
  it('coalesces a burst of scroll events into one write', () => {
    const callbacks: Array<() => void> = []
    const write = vi.fn()
    const writer = createFrameWriter(write, {
      requestFrame: (cb) => {
        callbacks.push(cb)
        return callbacks.length
      },
      cancelFrame: () => {},
    })

    for (let i = 0; i < 100; i++) writer.push(i * 10)
    expect(write).not.toHaveBeenCalled()
    expect(writer.pending()).toBe(true)

    callbacks.forEach((cb) => cb())
    expect(write).toHaveBeenCalledTimes(1)
    expect(write).toHaveBeenCalledWith(990)
    expect(writer.pending()).toBe(false)
  })

  it('writes again on the next frame', () => {
    const callbacks: Array<() => void> = []
    const write = vi.fn()
    const writer = createFrameWriter(write, {
      requestFrame: (cb) => {
        callbacks.push(cb)
        return callbacks.length
      },
      cancelFrame: () => {},
    })

    writer.push(100)
    callbacks[0]!()
    writer.push(200)
    callbacks[1]!()
    expect(write).toHaveBeenNthCalledWith(1, 100)
    expect(write).toHaveBeenNthCalledWith(2, 200)
  })

  it('writes straight through when there is no frame scheduler', () => {
    const write = vi.fn()
    const writer = createFrameWriter(write, { requestFrame: undefined, cancelFrame: undefined })
    writer.push(42)
    expect(write).toHaveBeenCalledWith(42)
  })

  it('drops a waiting value on dispose', () => {
    const write = vi.fn()
    const cancel = vi.fn()
    const writer = createFrameWriter(write, { requestFrame: () => 1, cancelFrame: cancel })
    writer.push(7)
    writer.dispose()
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(writer.pending()).toBe(false)
    expect(write).not.toHaveBeenCalled()
  })
})
