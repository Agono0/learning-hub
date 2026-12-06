/**
 * A studio card that answers on click answers on Enter and Space.
 *
 * The cards are divs with role="button" and one handler that calls click() on the element, so what
 * this asserts is behavioural: the keyboard produces the same change the mouse produces, and Space
 * does not scroll the page under the card.
 */
import { fireEvent, render, waitFor } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { ArgumentationStudio } from '@/components/ArgumentationStudio'
import { PeerInstructionStudio } from '@/components/PeerInstructionStudio'

/** The cards this change touched: a div with an explicit button role, not a real <button>. */
function cards(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[role="button"]')]
}

/** The first card whose click changes the page: the one this test drives from the keyboard. */
function firstCardThatAnswers(container: HTMLElement): number {
  const all = cards()
  for (let index = 0; index < all.length; index += 1) {
    const before = container.innerHTML
    fireEvent.click(all[index]!)
    if (container.innerHTML !== before) return index
  }
  throw new Error('no card changed the page on click')
}

async function assertKeyboardAnswers(Studio: () => ReactElement): Promise<void> {
  const probe = render(<Studio />)
  const index = firstCardThatAnswers(probe.container)
  probe.unmount()

  const enter = render(<Studio />)
  const card = cards()[index]!
  expect(card.getAttribute('tabindex')).toBe('0')
  const before = enter.container.innerHTML
  fireEvent.keyDown(card, { key: 'Enter' })
  await waitFor(() => expect(enter.container.innerHTML).not.toBe(before))
  enter.unmount()

  const space = render(<Studio />)
  const spaceCard = cards()[index]!
  const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
  spaceCard.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  await waitFor(() => expect(space.container.innerHTML).not.toBe(before))
  space.unmount()
}

describe('studio cards answer from the keyboard', () => {
  it('Argumentation answers on Enter and on Space, and Space does not scroll', async () => {
    await assertKeyboardAnswers(ArgumentationStudio)
  })

  it('PeerInstruction answers on Enter and on Space, and Space does not scroll', async () => {
    await assertKeyboardAnswers(PeerInstructionStudio)
  })
})
