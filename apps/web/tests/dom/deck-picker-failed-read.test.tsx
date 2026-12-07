/**
 * A deck list that did not load names what did not load and reads again (#3953).
 *
 * The picker reads `/api/decks` and used to answer a failure with a write's sentence -
 * "Could not load your decks: <error>" - and no control to try again, so the only way forward was
 * to reload the wizard. This drives the failure and then the retry, which is the part that was
 * missing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn()
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => (apiGet as (...a: unknown[]) => unknown)(...args),
  }
})

import { DeckPicker } from '../../src/components/share/DeckPicker'

beforeEach(() => {
  apiGet.mockReset()
})

afterEach(cleanup)

describe('the deck picker when the read fails', () => {
  it('says what did not load and reads the decks again when asked', async () => {
    apiGet
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue({ decks: [{ id: 4, name: 'Biology', emoji: null }] })
    render(<DeckPicker selectedId={null} onSelect={() => {}} />)

    const retry = await screen.findByRole('button', { name: /Try again/i })
    expect(screen.getByText(/Couldn.t load your decks/i)).toBeTruthy()
    expect(apiGet).toHaveBeenCalledTimes(1)

    fireEvent.click(retry)
    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('Biology')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Try again/i })).toBeNull()
  })
})
