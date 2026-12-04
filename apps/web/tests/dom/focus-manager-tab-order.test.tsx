/**
 * The designer focus manager through the DOM, not through the pure function (DSG-300).
 *
 * `packages/core/tests/a11y-focus-order.test.ts` already proves the rules in isolation, which is
 * exactly why `focus-order.ts` looked healthy while no surface used it: its own docblock named
 * `apps/web/src/components/designer/FocusManager.tsx` and that file did not exist. These tests
 * render the manager on a designed surface and assert what the browser would do: the order of the
 * cells, which elements carry a tab stop, where the arrow keys land, and where focus goes when the
 * focused widget disappears.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  FocusManager,
  focusCellId,
  type FocusManagerItem,
} from '@/components/designer/FocusManager'
import { LiveAnnouncerProvider } from '@/ui/LiveAnnouncer'

function item(over: Partial<FocusManagerItem> & { id: string }): FocusManagerItem {
  return {
    title: over.id.toUpperCase(),
    x: 0,
    y: 0,
    w: 6,
    node: <button type="button">{over.id} action</button>,
    ...over,
  }
}

function cellOrder(): string[] {
  return Array.from(document.querySelectorAll('[data-focus-widget]')).map(
    (el) => el.getAttribute('data-focus-widget') ?? '',
  )
}

function buttonsOf(id: string): HTMLButtonElement[] {
  const cell = document.getElementById(focusCellId(id))
  return Array.from(cell?.querySelectorAll('button') ?? [])
}

/** A widget with `count` interactive children, which is what the collapse threshold counts. */
function busy(id: string, count: number, extra: Partial<FocusManagerItem> = {}): FocusManagerItem {
  return item({
    id,
    node: (
      <div>
        {Array.from({ length: count }, (_, index) => (
          <button key={index} type="button">
            {id} {index}
          </button>
        ))}
      </div>
    ),
    ...extra,
  })
}

afterEach(cleanup)

describe('tab order across the surface', () => {
  const row = [
    item({ id: 'c', x: 8, w: 4 }),
    item({ id: 'a', x: 0, w: 4 }),
    item({ id: 'b', x: 4, w: 4 }),
  ]

  it('renders the cells in reading order whatever order the caller passed them in', () => {
    render(<FocusManager items={row} locale="en" />)
    expect(cellOrder()).toEqual(['a', 'b', 'c'])
  })

  it('reads right to left on an RTL surface from the same stored layout', () => {
    // x counts from the inline start, so on an RTL surface the widget stored at x=0 is the
    // rightmost one and the first stop. Ordering by the mirrored physical x reversed this, which
    // is what the rule module did before this component existed.
    render(<FocusManager items={row} direction="rtl" locale="en" />)
    expect(cellOrder()).toEqual(['a', 'b', 'c'])
  })

  it('keeps rows above columns: a widget on row 0 comes before one on row 2', () => {
    render(
      <FocusManager
        items={[item({ id: 'later', x: 0, y: 2 }), item({ id: 'first', x: 8, y: 0, w: 4 })]}
        locale="en"
      />,
    )
    expect(cellOrder()).toEqual(['first', 'later'])
  })
})

describe('one tab stop per widget', () => {
  it('collapses a widget with six interactive children and walks it with the arrow keys', () => {
    render(<FocusManager items={[busy('busy', 6)]} locale="en" />)
    const buttons = buttonsOf('busy')
    expect(buttons.map((button) => button.tabIndex)).toEqual([0, -1, -1, -1, -1, -1])

    buttons[0]!.focus()
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(buttons[1])
    fireEvent.keyDown(buttons[1]!, { key: 'End' })
    expect(document.activeElement).toBe(buttons[5])
    fireEvent.keyDown(buttons[5]!, { key: 'Home' })
    expect(document.activeElement).toBe(buttons[0])
  })

  it('leaves a widget with five interactive children on the natural tab order', () => {
    render(<FocusManager items={[busy('calm', 5)]} locale="en" />)
    expect(buttonsOf('calm').map((button) => button.tabIndex)).toEqual([0, 0, 0, 0, 0])
    expect(document.getElementById(focusCellId('calm'))?.dataset.focusCollapsed).toBeUndefined()
  })

  it('mirrors the arrow keys on an RTL surface', () => {
    render(<FocusManager items={[busy('busy', 6)]} direction="rtl" locale="en" />)
    const buttons = buttonsOf('busy')
    buttons[1]!.focus()
    fireEvent.keyDown(buttons[1]!, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(buttons[0])
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(buttons[1])
  })

  it('keeps an errored widget expanded so its retry button stays a stop', () => {
    render(<FocusManager items={[busy('broken', 7, { errored: true })]} locale="en" />)
    expect(buttonsOf('broken').map((button) => button.tabIndex)).toEqual([0, 0, 0, 0, 0, 0, 0])
  })
})

describe('skip links', () => {
  it('puts a skip link before the surface that points at the first widget', () => {
    render(<FocusManager items={[item({ id: 'b', x: 6 }), item({ id: 'a', x: 0 })]} locale="en" />)
    const link = screen.getByText('Skip to widgets')
    expect(link.getAttribute('href')).toBe(`#${focusCellId('a')}`)
    expect(document.getElementById(focusCellId('a'))).not.toBeNull()
  })

  it('offers the return link after the surface', () => {
    render(<FocusManager items={[item({ id: 'a' })]} locale="en" />)
    expect(screen.getByText('Skip to navigation')).not.toBeNull()
  })

  it('renders no forward skip link on an empty surface', () => {
    render(<FocusManager items={[]} locale="en" />)
    expect(screen.queryByText('Skip to widgets')).toBeNull()
    expect(screen.getByText('Skip to navigation')).not.toBeNull()
  })
})

describe('focus after a layout change', () => {
  it('moves to the next surviving widget and announces it when the focused one is removed', async () => {
    const items = [item({ id: 'a', x: 0 }), item({ id: 'b', x: 6 }), item({ id: 'c', x: 0, y: 4 })]
    const { rerender } = render(
      <LiveAnnouncerProvider>
        <FocusManager items={items} locale="en" />
      </LiveAnnouncerProvider>,
    )
    document.getElementById(focusCellId('b'))!.focus()
    expect(document.activeElement).toBe(document.getElementById(focusCellId('b')))

    rerender(
      <LiveAnnouncerProvider>
        <FocusManager items={[items[0]!, items[2]!]} locale="en" />
      </LiveAnnouncerProvider>,
    )

    expect(document.activeElement).toBe(document.getElementById(focusCellId('c')))
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40))
    })
    expect(document.getElementById('a11y-live-polite')?.textContent).toBe('Focus moved to C')
  })

  it('leaves focus alone when the focused widget survives the change', async () => {
    const a = item({ id: 'a', x: 0 })
    const b = item({ id: 'b', x: 6 })
    const { rerender } = render(<FocusManager items={[a, b]} locale="en" />)
    document.getElementById(focusCellId('a'))!.focus()
    rerender(<FocusManager items={[a, b, item({ id: 'c', x: 0, y: 4 })]} locale="en" />)
    expect(document.activeElement).toBe(document.getElementById(focusCellId('a')))
  })
})
