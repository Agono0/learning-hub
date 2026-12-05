/**
 * Paging follows the page size the reader chose (#2796).
 *
 * Both pager buttons stepped a hardcoded 50 while the page-size field is the reader's (1 to 500),
 * so with a page size of 10 and 100 matching cards the second page started at 50 and forty rows
 * were never shown; at 500 the second page was nine tenths of the first. The step now follows the
 * page the server actually returned, which is also the clamped size when it refuses the asked one.
 *
 * This renders the real `CardBrowser` in happy-dom with the transport mocked.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en } from '@learning-hub/core/i18n/catalogs/en'

const calls: { path: string; params?: Record<string, unknown> }[] = []
/** What the server echoes as the page size; `null` echoes what was asked. */
const state = { clampedTo: null as number | null, total: 100 }

function card(id: number) {
  return {
    id,
    deckId: 1,
    tags: [],
    suspended: false,
    buryUntil: null,
    state: 2,
    due: '2026-01-01T00:00:00.000Z',
    reps: 1,
    lapses: 0,
    preview: `Card ${id}`,
  }
}

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...original,
    apiGet: vi.fn(async (path: string, params?: Record<string, unknown>) => {
      calls.push({ path, params })
      if (path === '/api/decks') return { decks: [{ id: 1, name: 'Deck A' }] }
      const asked = Number(params?.pageSize ?? 50)
      const pageSize = state.clampedTo ?? asked
      return {
        cards: Array.from({ length: Math.min(pageSize, 30) }, (_, i) => card(i + 1)),
        total: state.total,
        totalIsFloor: false,
        pageSize,
        offset: Number(params?.offset ?? 0),
        warnings: [],
        query: '',
        described: '',
      }
    }),
    apiSend: vi.fn(),
  }
})

import { CardBrowser } from '../../src/components/cards/CardBrowser'

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CardBrowser />
    </QueryClientProvider>,
  )
}

const browserCalls = () => calls.filter((c) => c.path === '/api/cards/browser')
const lastOffset = () => Number(browserCalls().at(-1)?.params?.offset)

afterEach(() => {
  cleanup()
  calls.length = 0
  state.clampedTo = null
  state.total = 100
})

describe('CardBrowser paging', () => {
  it('steps by the page size the reader chose, not a fixed fifty', async () => {
    show()
    const deck = await screen.findByRole('combobox', { name: en['cards.browser.deck'] })
    // The deck options land with the /api/decks read; a change before they exist selects nothing,
    // and a browser with no filter asks for no page at all.
    await screen.findByRole('option', { name: 'Deck A' })
    fireEvent.change(deck, { target: { value: '1' } })
    await waitFor(() => expect(browserCalls().length).toBeGreaterThan(0))

    fireEvent.change(screen.getByLabelText(en['cards.browser.pageSize']), {
      target: { value: '10' },
    })
    await waitFor(() => expect(lastOffset()).toBe(0))

    fireEvent.click(screen.getByRole('button', { name: en['cards.browser.page.next'] }))
    await waitFor(() => expect(lastOffset()).toBe(10))
  })

  it('steps by the size the server served when it clamped the asked one', async () => {
    state.clampedTo = 25
    show()
    const deck = await screen.findByRole('combobox', { name: en['cards.browser.deck'] })
    await screen.findByRole('option', { name: 'Deck A' })
    fireEvent.change(deck, { target: { value: '1' } })
    await waitFor(() => expect(browserCalls().length).toBeGreaterThan(0))

    fireEvent.change(screen.getByLabelText(en['cards.browser.pageSize']), {
      target: { value: '100' },
    })
    await waitFor(() => expect(lastOffset()).toBe(0))

    fireEvent.click(screen.getByRole('button', { name: en['cards.browser.page.next'] }))
    await waitFor(() => expect(lastOffset()).toBe(25))
  })
})
