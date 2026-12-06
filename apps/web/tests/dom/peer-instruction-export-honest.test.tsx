/**
 * The export button does not claim a save that never happened.
 *
 * Peer instruction builds its review cards on the client and writes nothing, but the button used
 * to relabel itself "Deck Synchronized!" for three seconds after a click - a past-tense success
 * with no request behind it. It now says what is true: the deck is here and it is not saved.
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { PeerInstructionStudio } from '../../src/components/PeerInstructionStudio'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

it('never claims the deck was synchronized', async () => {
  render(<PeerInstructionStudio />)

  await userEvent.click(screen.getByRole('tab', { name: /isomorphic q2 & cards/i }))

  const button = screen.getByRole('button', { name: /export to review deck/i })
  await userEvent.click(button)

  expect(screen.queryByText(/deck synchronized/i)).toBeNull()
  expect(screen.getByText(s4En['s4m.deck.builtNotSaved'])).toBeTruthy()
})
