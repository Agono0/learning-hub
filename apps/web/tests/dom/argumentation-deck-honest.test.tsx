/**
 * A deck that was built on this device says so.
 *
 * Both studios fall back to a local generator when the server does not hand back a deck, which is
 * the right behaviour - the bug was that the fallback was silent, so a reader could not tell a
 * calibrated deck from one this browser invented. The notice now names which one they are looking
 * at, and the argumentation studio no longer swallows the rejection with `.catch(() => null)`.
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const send = vi.hoisted(() => vi.fn())

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiSend: send }
})

import { ArgumentationStudio } from '../../src/components/ArgumentationStudio'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'

const notice = s4En['s4m.argumentation.deck.builtLocally']

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
  send.mockReset()
})

it('says the deck was built here when no deck comes back, and stops saying it when one does', async () => {
  render(<ArgumentationStudio />)

  const button = screen.getByRole('button', { name: /^generate fsrs deck$/i })
  expect(screen.queryByText(notice)).toBeNull()

  // The server answers with nothing: the local generator stands in, and the reader is told.
  send.mockResolvedValueOnce(null)
  await userEvent.click(button)
  expect(screen.getByText(notice)).toBeTruthy()

  // A calibrated deck does come back: the notice goes, because it is no longer true.
  send.mockResolvedValueOnce({ cards: [] })
  await userEvent.click(button)
  expect(screen.queryByText(notice)).toBeNull()
})
