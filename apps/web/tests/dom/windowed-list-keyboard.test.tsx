/**
 * The task list a keyboard user scrolls (TRW-102 rule 4).
 *
 * The scroll keys (arrows, PageDown, Home/End) are the browser's own once the scrolling box can
 * take focus, so the fix is `tabIndex` on that box. The server-rendered test beside this one matches
 * the attribute in a string; this checks the thing a string cannot show: the element that takes
 * focus is the same element that scrolls, and its content is taller than its viewport, so there is
 * something to scroll.
 *
 * Limit, stated: happy-dom has no layout, so scrollHeight and scrollTop stay 0 and no test here can
 * measure how far a PageDown moves. That half is the browser's, and is not exercised here.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { WindowedTaskList } from '../../src/components/tasks/WindowedTaskList'

const items = Array.from({ length: 60 }, (_, i) => i)
const renderItem = (n: number) => <span>{`Task ${n}`}</span>

afterEach(() => cleanup())

function list(props: Partial<{ items: number[] }> = {}) {
  return (
    <WindowedTaskList<number>
      items={props.items ?? items}
      rowHeight={40}
      height={400}
      ariaLabel="Tasks"
      renderItem={renderItem}
    />
  )
}

describe('the windowed task list from the keyboard', () => {
  it('is focused on the scrolling box itself, not a wrapper around it', () => {
    render(list())
    const box = screen.getByRole('list')
    expect(box.getAttribute('tabindex')).toBe('0')
    expect((box as HTMLElement).style.overflowY).toBe('auto')

    box.focus()
    expect(document.activeElement).toBe(box)
    expect(box.getAttribute('aria-label')).toBe('Tasks')
  })

  it('holds content taller than its viewport, so the scroll keys have somewhere to go', () => {
    render(list())
    const box = screen.getByRole('list')
    const content = box.querySelector('[role="presentation"]') as HTMLElement
    expect(Number.parseFloat(content.style.height)).toBeGreaterThan(
      Number.parseFloat(box.style.height),
    )
  })

  it('stays focusable when there is nothing to show', () => {
    render(list({ items: [] }))
    const box = screen.getByRole('list')
    expect(box.getAttribute('tabindex')).toBe('0')
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})
