/**
 * A failed reply can be tried again from the error line (#2428, item 2).
 *
 * The page rendered every failure in one amber box with no action, so a turn whose reply never
 * arrived left the reader's message with no answer and the only way forward was to retype it. The
 * box now offers the failed turn again, and a dismiss for the cases where retrying is not what the
 * reader wants.
 *
 * On main this fails for the right reason: there is no retry control, so there is nothing to click
 * and the stream is called once.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn(), stream: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send, apiStream: stub.stream }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    // Identity for every key, except the one this case reads: the page takes the failure copy
    // through the catalog, so the mock answers it the way the catalog does and the assertion stays
    // about the sentence a reader sees rather than about the key.
    t: (key: string) =>
      key === 'tutorChat.error.reply' ? 'The reply could not be loaded. Try sending again.' : key,
  }),
}))
vi.mock('@/components/TransportPanel', () => ({
  TransportPanel: () => null,
  useAiStatus: () => ({ data: { configured: true } }),
}))

import TutorPage from '../../app/tutor/page'

const FAILED = 'The reply could not be loaded. Try sending again.'

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.stream.mockReset()
  stub.get.mockImplementation((url: string) => {
    if (url.includes('/api/notes')) return Promise.resolve({ notes: [] })
    if (url.includes('/api/curriculum')) return Promise.resolve({ tracks: [] })
    if (url.includes('/api/decks')) return Promise.resolve({ decks: [] })
    if (url.includes('/api/ai/chat/sessions')) return Promise.resolve({ sessions: [] })
    return Promise.resolve({})
  })
  stub.stream.mockImplementation(() => Promise.reject(new Error('boom')))
})
afterEach(cleanup)

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <TutorPage />
    </QueryClientProvider>,
  )
}

async function sendMessage(text: string) {
  const input = await screen.findByPlaceholderText('tutorChat.input.placeholder')
  fireEvent.change(input, { target: { value: text } })
  fireEvent.click(screen.getByLabelText('tutorChat.send'))
  await screen.findByText(FAILED)
}

describe('TutorPage failed reply', () => {
  it('offers the failed turn again, without sending the message twice', async () => {
    renderPage()
    await sendMessage('hello there')

    expect(screen.getAllByText('hello there')).toHaveLength(1)
    expect(stub.stream).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByLabelText('tutorChat.error.retry'))

    await waitFor(() => expect(stub.stream).toHaveBeenCalledTimes(2))
    expect(screen.getAllByText('hello there')).toHaveLength(1)
  })

  it('dismisses the error line', async () => {
    renderPage()
    await sendMessage('hello there')

    fireEvent.click(screen.getByLabelText('tutorChat.error.dismiss'))

    await waitFor(() => expect(screen.queryByText(FAILED)).toBeNull())
  })
})
