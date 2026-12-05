/** TRW-102 rule 4: the windowed task list's scroll container takes keyboard focus. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WindowedTaskList } from '../src/components/tasks/WindowedTaskList'

const render = (count: number) =>
  renderToString(
    React.createElement(WindowedTaskList<number>, {
      items: Array.from({ length: count }, (_, i) => i),
      rowHeight: 40,
      height: 400,
      ariaLabel: 'Tasks',
      renderItem: (n: number) => React.createElement('span', null, `Task ${n}`),
    }),
  ).replace(/<!-- -->/g, '')

describe('WindowedTaskList keyboard access', () => {
  it('makes the list container focusable so arrow keys and PageDown can scroll it', () => {
    const html = render(60)
    expect(html).toMatch(/<div[^>]*role="list"[^>]*tabindex="0"/)
  })

  it('keeps the container labelled and the rows as listitems with the real set size', () => {
    const html = render(60)
    expect(html).toContain('aria-label="Tasks"')
    expect(html).toContain('role="listitem"')
    expect(html).toContain('aria-setsize="60"')
  })

  it('renders nothing extra for an empty list but stays focusable', () => {
    const html = render(0)
    expect(html).toContain('tabindex="0"')
    expect(html).not.toContain('role="listitem"')
  })
})
