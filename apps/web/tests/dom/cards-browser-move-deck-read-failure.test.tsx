// @vitest-environment happy-dom
/**
 * A deck read that failed is not an empty deck list in the Move picker.
 *
 * The Move picker and the deck filter are both drawn from GET /api/decks, so a failed read left a
 * picker with nothing to move to, a filter with nothing to filter by, and nothing on screen saying
 * why. The screen says the read failed once and offers it again, and both controls wait for an
 * answer instead of drawing an empty list as the list. An answered read is untouched.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'

const fx = vi.hoisted(() => {
  const card = (id: number) => ({
    id,
    deckId: 1,
    tags: [] as string[],
    suspended: false,
    buryUntil: null,
    state: 2,
    due: null,
    reps: 3,
    lapses: 0,
    preview: `card ${id}`,
  })
  return {
    page: {
      ok: true,
      cards: [card(1), card(2), card(3)],
      total: 3,
      totalIsFloor: false,
      pageSize: 50,
      offset: 0,
      warnings: [],
      query: 'q=protein',
      described: 'search "protein"',
    },
  }
})

/** The deck read is the one thing that varies: it fails, or it answers with one deck. */
const decks = vi.hoisted(() => ({ mode: 'fail' as 'fail' | 'answered' }))

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) => {
    if (path !== '/api/decks') return fx.page
    if (decks.mode === 'fail') throw new Error('Request failed (500)')
    return { decks: [{ id: 7, name: 'Biology' }] }
  },
  apiSend: async () => ({}),
}))

const { CardBrowser } = await import('../../src/components/cards/CardBrowser')
const t = createTranslator('en').t

afterEach(() => {
  cleanup()
  decks.mode = 'fail'
})

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    React.createElement(QueryClientProvider, { client }, React.createElement(CardBrowser)),
  )
}

/** The browser reads nothing until it is searched. */
async function search() {
  const box = await screen.findByPlaceholderText(t('cards.browser.searchPlaceholder'))
  fireEvent.change(box, { target: { value: 'protein' } })
  await screen.findByText(t('cards.browser.total', { n: 3 }))
}

describe('the Move picker when the deck read did not answer', () => {
  it('says the deck read failed and waits instead of offering an empty list', async () => {
    mount()
    await search()

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t('failure.what.decks'))
    expect(screen.getByRole('button', { name: t('cards.browser.retry') })).toBeTruthy()

    const move = screen.getByTestId('cards-move-deck-select') as HTMLSelectElement
    const filter = screen.getByTestId('cards-deck-filter') as HTMLSelectElement
    expect(move.disabled).toBe(true)
    expect(filter.disabled).toBe(true)
  })

  it('leaves both controls usable when the read answers', async () => {
    decks.mode = 'answered'
    mount()
    await search()

    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    const move = screen.getByTestId('cards-move-deck-select') as HTMLSelectElement
    const filter = screen.getByTestId('cards-deck-filter') as HTMLSelectElement
    expect(move.disabled).toBe(false)
    expect(filter.disabled).toBe(false)
    expect(move.textContent).toContain('Biology')
  })
})
