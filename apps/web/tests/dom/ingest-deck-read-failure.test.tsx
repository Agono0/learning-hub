/**
 * The ingest studio's deck select, when the deck read fails.
 *
 * `(decks.data?.decks ?? []).length === 0` is true for a failed read, so the select drew
 * "no decks" and Save stayed disabled with nothing saying the read had failed. The panel names the
 * read now, with a retry, and the "no decks" line is held back until a read has answered.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key, locale: 'en', dir: 'ltr' }),
}))
vi.mock('@/lib/analytics', () => ({ trackEvent: () => {} }))

import { UniversalIngestStudio } from '../../src/components/UniversalIngestStudio'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <UniversalIngestStudio />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path).startsWith('/api/decks')) throw new Error('Request failed (500)')
    return {}
  })
})
afterEach(() => cleanup())

describe('the ingest deck select when the deck read failed', () => {
  it('names the read and does not claim there are no decks', async () => {
    mount()
    await waitFor(() => {
      expect(screen.getByTestId('localized-load-failure')).toBeTruthy()
    })
    expect(document.body.textContent ?? '').not.toContain('studios.ingest.noDecks')
  })
})
