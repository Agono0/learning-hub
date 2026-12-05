// @vitest-environment happy-dom
/**
 * The three things issue #2231 says /cards cannot do, asserted through the screen (spec 10.17).
 *
 * The sweep drove /cards against an empty database and recorded a page that renders and cannot do
 * the thing it is for: no selection, no bulk bar, no way to add a card, and an empty state that
 * covered the list. These cases hold the fix to the same standard it was measured by:
 *   1. the list keeps its toolbar and its table in every state, so the page still shows what it does;
 *   2. selecting a row puts a bar on screen that acts on that selection, and the request says so;
 *   3. a card can be added from the page, with the deck and the two sides the create route needs.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import { en as en_l34_card_browser_bulk } from '@learning-hub/core/i18n/catalogs/lanes/l34-card-browser-bulk'

const fx = vi.hoisted(() => {
  const card = (id: number) => ({
    id,
    deckId: 1,
    tags: [] as string[],
    suspended: false,
    buryUntil: null,
    state: 2,
    due: null,
    reps: 1,
    lapses: 0,
    preview: `card ${id}`,
  })
  const emptyPage = {
    ok: true,
    cards: [] as ReturnType<typeof card>[],
    total: 0,
    totalIsFloor: false,
    pageSize: 50,
    offset: 0,
    warnings: [] as string[],
    query: 'q=protein',
    described: 'search "protein"',
  }
  const page = {
    ...emptyPage,
    cards: [card(1), card(2)],
    total: 2,
  }
  return {
    emptyPage,
    page,
    /** The fixture the read answers with; a test flips it to photograph the empty state. */
    current: { page } as { page: typeof emptyPage },
    sent: [] as { path: string; method: string; body: unknown }[],
  }
})

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) =>
    path === '/api/decks' ? { decks: [{ id: 1, name: 'Biology' }] } : fx.current.page,
  apiSend: async (path: string, method: string, body: unknown) => {
    fx.sent.push({ path, method, body })
    if (path === '/api/cards' && method === 'POST')
      return { ok: true, card: { id: 9, deckId: 1 }, lint: [] }
    return {
      fingerprint: 'fp',
      preview: {
        action: 'suspend',
        total: 2,
        willChange: 2,
        unchanged: 0,
        skipped: 0,
        missing: 0,
        effect: 'cards.browser.effect.suspend',
        undoable: true,
        needsTypedConfirm: false,
        totalIsFloor: false,
      },
      samples: [],
    }
  },
}))

const { CardBrowser } = await import('../src/components/cards/CardBrowser')
const t = createTranslator('en').t

afterEach(() => {
  cleanup()
  fx.sent.length = 0
  fx.current.page = fx.page
})

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    React.createElement(QueryClientProvider, { client }, React.createElement(CardBrowser)),
  )
}

async function search() {
  const box = await screen.findByPlaceholderText(
    t(en_l34_card_browser_bulk['cards.browser.searchPlaceholder']),
  )
  fireEvent.change(box, { target: { value: 'protein' } })
  await screen.findByText(
    t(en_l34_card_browser_bulk['cards.browser.total'], { n: fx.current.page.total }),
  )
}

describe('card browser shell', () => {
  it('keeps the table and the toolbar on the page before a filter is chosen', async () => {
    mount()
    // No filter: the page says so instead of claiming nothing matched, and the list it is for is
    // still on screen. One message, not two: the filter-scope block exists only when the filter
    // matched something, so "pick a filter" never sits beside "nothing matches".
    expect(
      await screen.findByText(t(en_l34_card_browser_bulk['cards.browser.awaitFilter'])),
    ).toBeTruthy()
    expect(screen.getByText(t(en_l34_card_browser_bulk['cards.browser.column.card']))).toBeTruthy()
    expect(screen.getByText(t(en_l34_card_browser_bulk['cards.browser.column.due']))).toBeTruthy()
    expect(
      screen.queryByText(t(en_l34_card_browser_bulk['cards.browser.bulkScopeNone'])),
    ).toBeNull()
    expect(
      screen.queryByRole('button', {
        name: t(en_l34_card_browser_bulk['cards.browser.action.suspend']),
      }),
    ).toBeNull()
  })

  it('keeps the list in place when the filter matches nothing', async () => {
    fx.current.page = fx.emptyPage
    mount()
    await search()
    // The message sits in the table, and the page still offers the one action that gets a card in.
    expect(await screen.findByText(t(en_l34_card_browser_bulk['cards.browser.empty']))).toBeTruthy()
    expect(screen.getByText(t(en_l34_card_browser_bulk['cards.browser.column.card']))).toBeTruthy()
    // The contradictory second message is gone here too.
    expect(
      screen.queryByText(t(en_l34_card_browser_bulk['cards.browser.bulkScopeNone'])),
    ).toBeNull()
    expect(
      screen.getAllByRole('button', { name: t(en_l34_card_browser_bulk['cards.browser.addCard']) })
        .length,
    ).toBeGreaterThan(0)
  })

  it('puts a bulk bar on screen for the selection, and the action runs on the selected ids', async () => {
    mount()
    await search()
    fireEvent.click(
      screen.getAllByRole('checkbox', {
        name: t(en_l34_card_browser_bulk['cards.browser.selectRow']),
      })[0]!,
    )
    const bar = await screen.findByRole('toolbar', {
      name: t(en_l34_card_browser_bulk['cards.browser.bulkBar']),
    })
    expect(bar.textContent).toContain(
      t(en_l34_card_browser_bulk['cards.browser.bulkScopeSelection'], { n: 1 }),
    )
    fireEvent.click(
      screen.getByRole('button', {
        name: t(en_l34_card_browser_bulk['cards.browser.action.suspend']),
      }),
    )
    await waitFor(() => expect(fx.sent.length).toBe(1))
    expect(fx.sent[0]!.path).toBe('/api/cards/bulk')
    expect((fx.sent[0]!.body as { ids: number[]; mode: string }).ids).toEqual([1])
    expect((fx.sent[0]!.body as { mode: string }).mode).toBe('preview')
  })

  it('adds a card from the page, with the deck and both sides', async () => {
    mount()
    await search()
    fireEvent.click(
      screen.getByRole('button', { name: t(en_l34_card_browser_bulk['cards.browser.addCard']) }),
    )
    const sheet = await screen.findByRole('dialog')
    fireEvent.change(
      within(sheet).getByLabelText(t(en_l34_card_browser_bulk['cards.browser.addCard.front'])),
      {
        target: { value: 'What does the mitochondrion make?' },
      },
    )
    fireEvent.change(
      within(sheet).getByLabelText(t(en_l34_card_browser_bulk['cards.browser.addCard.back'])),
      {
        target: { value: 'ATP' },
      },
    )
    fireEvent.click(
      within(sheet).getByRole('button', {
        name: t(en_l34_card_browser_bulk['cards.browser.addCard.save']),
      }),
    )
    await waitFor(() => expect(fx.sent.length).toBe(1))
    expect(fx.sent[0]!.path).toBe('/api/cards')
    expect(fx.sent[0]!.method).toBe('POST')
    expect(fx.sent[0]!.body).toMatchObject({
      deckId: 1,
      type: 'basic',
      content: { basic: { front: 'What does the mitochondrion make?', back: 'ATP' } },
    })
  })
})
