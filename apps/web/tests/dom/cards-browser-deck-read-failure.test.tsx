// @vitest-environment happy-dom
/**
 * A deck list that did not load is not "no decks".
 *
 * The add-card sheet drew `cards.browser.addCard.noDeck` from `decks.data?.decks ?? []`, which is
 * empty for a failed read and for a read that has not answered yet, so the sheet told a person who
 * has decks to go and create one and handed them the link to do it. Only an answer may make that
 * claim. These drive the sheet through the screen: a failed read names what did not load and offers
 * the read again, an answered read with no decks keeps the words it always had, and a read still in
 * flight draws neither the claim nor the form.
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

/** The deck read is the one thing that varies: it fails, it answers with none, or it never answers. */
const decks = vi.hoisted(() => ({ mode: 'fail' as 'fail' | 'empty' | 'pending' }))

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) => {
    if (path !== '/api/decks') return fx.page
    if (decks.mode === 'fail') throw new Error('Request failed (500)')
    if (decks.mode === 'pending') return new Promise(() => {})
    return { decks: [] }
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

/** The browser reads nothing until it is searched, and the add-card button needs rows on screen. */
async function search() {
  const box = await screen.findByPlaceholderText(t('cards.browser.searchPlaceholder'))
  fireEvent.change(box, { target: { value: 'protein' } })
  await screen.findByText(t('cards.browser.total', { n: 3 }))
}

async function openSheet() {
  fireEvent.click(await screen.findByRole('button', { name: t('cards.browser.addCard') }))
}

describe('the add-card sheet when the deck read did not answer', () => {
  it('says the deck read failed instead of saying there are no decks', async () => {
    mount()
    await search()
    await openSheet()

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t('failure.what.decks'))
    expect(screen.queryByText(t('cards.browser.addCard.noDeck'))).toBeNull()
    expect(screen.getByRole('button', { name: t('cards.browser.retry') })).toBeTruthy()
    expect(screen.queryByText(t('cards.browser.addCard.front'))).toBeNull()
  })

  it('keeps the no-decks words when the read answers with none', async () => {
    decks.mode = 'empty'
    mount()
    await search()
    await openSheet()

    expect(await screen.findByText(t('cards.browser.addCard.noDeck'))).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('draws neither the claim nor the form while the read is still in flight', async () => {
    decks.mode = 'pending'
    mount()
    await search()
    await openSheet()

    expect(screen.queryByText(t('cards.browser.addCard.noDeck'))).toBeNull()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(screen.queryByText(t('cards.browser.addCard.front'))).toBeNull()
  })
})
