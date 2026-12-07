/**
 * A deck list that failed to read is not an empty deck list (#2995).
 *
 * `ScanToCards` caught the rejection from `/api/decks` and wrote `[]`, the same value a successful
 * read with no decks leaves, so the deck picker showed a dropdown with only "Choose a deck" in it
 * on a request that never came back. The guard keeps the two apart: the failure is drawn as a
 * failure with a retry, and the empty dropdown is kept for a read that answered.
 *
 * The read goes through the real transport, so the fetch stub below answers it by path.
 */
import React from 'react'
import { en as captureEn } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { ScanToCards } from '@/components/capture/ScanToCards'

let fail = false
let body: unknown = { decks: [] }

beforeEach(() => {
  fail = false
  body = { decks: [] }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(typeof input === 'string' ? input : (input as Request).url)
      if (url.includes('/api/decks')) {
        if (fail) {
          return new Response(JSON.stringify({ error: 'boom' }), {
            status: 500,
            headers: { 'content-type': 'application/json' },
          })
        }
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function loadDecks() {
  render(<ScanToCards />)
  fireEvent.click(screen.getByRole('button', { name: /load decks/i }))
}

describe('ScanToCards deck read', () => {
  it('says the deck read failed instead of drawing an empty deck list', async () => {
    fail = true
    loadDecks()
    await screen.findByTestId('localized-load-failure')
    // The only option left is the placeholder: no deck is offered from a read that never answered.
    expect(
      screen.queryByRole('option', { name: captureEn['l6.automation.reviewTitle'] }),
    ).toBeNull()
  })

  it('keeps the empty dropdown for a read that answered with no decks', async () => {
    loadDecks()
    await vi.waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
    expect(screen.getAllByRole('option').length).toBe(1)
  })

  it('draws the decks a successful read returned', async () => {
    body = { decks: [{ id: 3, name: captureEn['l6.automation.reviewTitle'] }] }
    loadDecks()
    await screen.findByRole('option', { name: captureEn['l6.automation.reviewTitle'] })
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
