/**
 * /canvas: a card moves with the keyboard, and only when the card itself has the focus.
 *
 * Page audit #2888: the item drag was pointer-only, so a reader without a mouse could not place a
 * card at all. The node now mirrors the sibling editor's arrow model (10px, Shift 50px) through the
 * same `setItems` update the pointer drag uses, which is why the position, the clamp and the dirty
 * flag behave identically for both paths.
 *
 * The load-bearing line is the caret guard in `onNodeKeyDown`. A node's main child is a textarea, so
 * an arrow key inside it belongs to the caret; without the guard the card walks away from the cursor
 * on every keystroke. The sibling editor guards only Delete because its cards hold no textarea.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { canvasRow } = vi.hoisted(() => ({
  canvasRow: {
    id: 1,
    title: 'Test canvas',
    items: [
      { id: 'it-1', kind: 'note' as const, text: 'seed note', x: 100, y: 100, w: 200 },
      { id: 'it-2', kind: 'note' as const, text: 'second note', x: 400, y: 100, w: 200 },
    ],
    edges: [],
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
}))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(() => Promise.resolve({ canvases: [canvasRow] })),
  apiSend: vi.fn(() => Promise.resolve({})),
}))

import CanvasPage from '../../app/canvas/page'

afterEach(cleanup)

/** Mount the page and open the one canvas the mocked transport returns. */
async function openCanvas(): Promise<HTMLElement> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <CanvasPage />
    </QueryClientProvider>,
  )
  const option = await screen.findByRole('option', { name: 'Test canvas' })
  fireEvent.change(option.closest('select') as HTMLSelectElement, { target: { value: '1' } })
  return screen.findByRole('group', { name: /Canvas item: seed note/ })
}

describe('/canvas keyboard move', () => {
  it('moves a focused card 10px with an arrow and 50px with Shift+arrow', async () => {
    const node = await openCanvas()
    node.focus()
    expect(document.activeElement).toBe(node)
    expect(node.style.left).toBe('100px')

    fireEvent.keyDown(node, { key: 'ArrowRight' })
    expect(node.style.left).toBe('110px')

    fireEvent.keyDown(node, { key: 'ArrowRight', shiftKey: true })
    expect(node.style.left).toBe('160px')
  })

  it('leaves the card alone, and leaves the caret its arrow, when the textarea has focus', async () => {
    const node = await openCanvas()
    node.focus()
    fireEvent.keyDown(node, { key: 'ArrowRight' })
    expect(node.style.left).toBe('110px')

    const textarea = within(node).getByRole('textbox')
    textarea.focus()
    expect(document.activeElement).toBe(textarea)

    const inside = createEvent.keyDown(textarea, { key: 'ArrowRight' })
    fireEvent(textarea, inside)
    fireEvent.keyDown(textarea, { key: 'ArrowRight', shiftKey: true })

    // The card did not move, and the key was not consumed: the caret still gets it.
    expect(node.style.left).toBe('110px')
    expect(inside.defaultPrevented).toBe(false)
  })

  it('keeps the pointer drag working the same way after a keyboard move', async () => {
    const node = await openCanvas()
    const board = node.parentElement?.parentElement as HTMLElement

    node.focus()
    fireEvent.keyDown(node, { key: 'ArrowRight' })
    expect(node.style.left).toBe('110px')

    // Board rect is 0,0 in happy-dom, so board space equals client space here: a 40px pointer
    // travel must produce exactly a 40px move, from where the keyboard left the card.
    fireEvent.pointerDown(node, { clientX: 300, clientY: 300, pointerId: 1 })
    fireEvent.pointerMove(board, { clientX: 340, clientY: 300, pointerId: 1 })
    fireEvent.pointerUp(board, { clientX: 340, clientY: 300, pointerId: 1 })

    expect(node.style.left).toBe('150px')
    expect(node.style.top).toBe('100px')
  })

  it('does not let Enter or Escape delete or save the card', async () => {
    const node = await openCanvas()
    node.focus()
    fireEvent.keyDown(node, { key: 'Enter' })
    fireEvent.keyDown(node, { key: 'Escape' })
    expect(screen.getByRole('group', { name: /Canvas item: seed note/ })).toBe(node)
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('/canvas link target', () => {
  it('keeps the note a group with its own name, and offers no link control until a connection starts', async () => {
    const node = await openCanvas()
    expect(node.tagName).not.toBe('BUTTON')
    expect(within(node).queryByRole('button', { name: /^Connect to note/ })).toBeNull()
    expect(within(node).getByRole('textbox')).toBeTruthy()
  })

  it('offers a real button on the other notes while a connection is being drawn, and activating it draws the edge', async () => {
    await openCanvas()
    fireEvent.click(screen.getByRole('button', { name: 'Connect two items' }))

    // The note the connection starts from is picked, not connected to itself.
    const seed = screen.getByRole('group', { name: /Canvas item: seed note/ })
    fireEvent.click(within(seed).getByRole('button', { name: 'Connect to note seed note' }))
    expect(screen.getByText('Edges (0)')).toBeTruthy()

    const other = screen.getByRole('group', { name: /Canvas item: second note/ })
    const target = within(other).getByRole('button', { name: 'Connect to note second note' })

    // A real control, not a role borrowed for the duration of the gesture: a button element in the
    // tab order, so Enter and Space reach it the way they reach any button.
    expect(target.tagName).toBe('BUTTON')
    expect(target.getAttribute('type')).toBe('button')
    expect(target.tabIndex).toBeGreaterThanOrEqual(0)
    target.focus()
    expect(document.activeElement).toBe(target)

    fireEvent.click(target)
    expect(screen.getByText('Edges (1)')).toBeTruthy()
    expect(screen.getByText('seed note \u2192 second note')).toBeTruthy()
  })
})
