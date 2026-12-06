/**
 * A failed save in the deck options sheet says so in words, not in the transport's message.
 *
 * The catch used to put the caught error's message into the sheet's own error state, so a failed
 * PATCH to /api/decks/:id showed the response body inside the sheet.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
  apiSend: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
  apiUpload: vi.fn(() => Promise.reject(new Error('HTTP 500: {"error":"boom"}'))),
}))

import { DeckOptionsSheet } from '../../src/components/DeckOptionsSheet'

const en = createTranslator('en').t
const noop = () => {}

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

function renderSheet() {
  return render(
    <DeckOptionsSheet
      open
      deckId={1}
      deckName="Biology"
      options={null}
      onClose={noop}
      onSaved={noop}
    />,
  )
}

describe('DeckOptionsSheet when the save fails', () => {
  it('says the save failed in words and never prints the error message', async () => {
    renderSheet()
    fireEvent.click(screen.getByText(en('l6.deckOptions.save')))

    await waitFor(() => expect(screen.getByText(en('l6.deckOptions.saveFailed'))).toBeTruthy())
    expect(document.body.textContent ?? '').not.toContain('boom')
  })
})
