/**
 * The matching board, played with the keyboard.
 *
 * The board registered only the pointer sensor, while dnd-kit's attributes give every chip
 * role="button" and tabIndex=0: a keyboard user could tab into the game, hear "button", and press
 * Enter, Space or the arrows with nothing happening. The KeyboardSensor with the board's own
 * coordinate getter gives the game the same path a mouse has - pick up, move, drop - and the drop is
 * resolved by the same `closestCenter` detection, so a match is a match either way.
 *
 * The layout is stubbed because dnd-kit measures live rectangles and this environment has none: two
 * prompt slots down the left, the answer chips down the right, one slot per row.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/transport', () => ({
  apiSend: vi.fn(() => Promise.resolve({ ok: true, xp: 10, streak: { current: 1, best: 1 } })),
}))

import MatchingBoard, { type MatchingPair } from '../../src/components/games/MatchingBoard'

const pairs: MatchingPair[] = [
  { cardId: 1, left: 'Q one', right: 'A one' },
  { cardId: 2, left: 'Q two', right: 'A two' },
]

afterEach(cleanup)

const rect = (left: number, top: number) =>
  ({
    left,
    top,
    width: 200,
    height: 48,
    right: left + 200,
    bottom: top + 48,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect

/** Prompt slots down the left column, answer chips down the right, one row per pair. */
function stubLayout(slots: HTMLElement[], chips: HTMLElement[]) {
  const map = new WeakMap<Element, DOMRect>()
  slots.forEach((el, i) => map.set(el, rect(0, 100 + i * 60)))
  chips.forEach((el, i) => map.set(el, rect(300, 100 + i * 60)))
  Element.prototype.getBoundingClientRect = function () {
    return map.get(this) ?? rect(0, 0)
  }
}

function renderBoard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MatchingBoard deckId={1} game={{ pairs, lefts: pairs, rights: pairs }} onPlayed={() => {}} />
    </QueryClientProvider>,
  )
}

/** Let dnd-kit's animation frame and collision detection settle between key presses. */
const settle = () => act(async () => await new Promise((resolve) => setTimeout(resolve, 40)))

describe('matching board keyboard play', () => {
  it('picks a chip up with Space, moves it with an arrow and drops it on its prompt', async () => {
    renderBoard()
    const chips = pairs.map((pair) => screen.getByRole('button', { name: pair.right }))
    const slots = pairs.map((pair) => screen.getByText(pair.left))
    stubLayout(slots, chips)

    chips[0].focus()
    fireEvent.keyDown(chips[0], { code: 'Space' })
    await settle()
    fireEvent.keyDown(document, { code: 'ArrowLeft' })
    await settle()
    fireEvent.keyDown(document, { code: 'Space' })

    // The match registered: the slot shows its answer and the counter moves.
    await waitFor(() => expect(screen.getByText('✓ A one')).toBeTruthy())
    expect(screen.getByText(/1\/2/)).toBeTruthy()
  })

  it('counts a miss when the chip is dropped on the wrong prompt', async () => {
    renderBoard()
    const chips = pairs.map((pair) => screen.getByRole('button', { name: pair.right }))
    const slots = pairs.map((pair) => screen.getByText(pair.left))
    stubLayout(slots, chips)

    // Chip one goes down one row, onto the second prompt.
    chips[0].focus()
    fireEvent.keyDown(chips[0], { code: 'Space' })
    await settle()
    fireEvent.keyDown(document, { code: 'ArrowLeft' })
    await settle()
    fireEvent.keyDown(document, { code: 'ArrowDown' })
    await settle()
    fireEvent.keyDown(document, { code: 'Space' })

    await waitFor(() => expect(screen.getByText(/1 miss/)).toBeTruthy())
  })
})
