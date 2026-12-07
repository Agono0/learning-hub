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
    current: { page, clamp: null, failApply: false } as {
      page: typeof emptyPage
      clamp: number | null
      failApply: boolean
    },
    sent: [] as { path: string; method: string; body: unknown }[],
    /** Every browser read, with the params it asked for: the pager's step is only visible there. */
    gets: [] as { path: string; params?: Record<string, unknown> }[],
  }
})

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string, params?: Record<string, unknown>) => {
    fx.gets.push({ path, params })
    if (path === '/api/decks') return { decks: [{ id: 1, name: 'Biology' }] }
    // A server that honours an unclamped ask echoes the size and offset it served; the pager
    // steps by that echo, so the fixture has to answer the same way.
    return {
      ...fx.current.page,
      // A read that refuses the asked size answers with the size it served instead.
      pageSize:
        fx.current.clamp ??
        (typeof params?.pageSize === 'number' ? params.pageSize : fx.current.page.pageSize),
      offset: typeof params?.offset === 'number' ? params.offset : fx.current.page.offset,
    }
  },
  apiSend: async (path: string, method: string, body: unknown) => {
    fx.sent.push({ path, method, body })
    if (path === '/api/cards' && method === 'POST')
      return { ok: true, card: { id: 9, deckId: 1 }, lint: [] }
    // An apply answers with the undo record the page holds on to, or refuses when the test asks.
    if ((body as { mode?: string } | null)?.mode === 'apply') {
      if (fx.current.failApply) throw new Error('500')
      return {
        applied: 2,
        unchanged: 0,
        skipped: [],
        missing: [],
        undo: { action: 'suspend', at: '2026-12-07T00:00:00.000Z', cards: [] },
        audited: true,
      }
    }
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
  fx.current.clamp = null
  fx.current.failApply = false
})

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    React.createElement(QueryClientProvider, { client }, React.createElement(CardBrowser)),
  )
}

async function search() {
  const box = await screen.findByPlaceholderText(t('cards.browser.searchPlaceholder'))
  fireEvent.change(box, { target: { value: 'protein' } })
  await screen.findByText(t('cards.browser.total', { n: fx.current.page.total }))
}

describe('card browser shell', () => {
  it('keeps the table and the toolbar on the page before a filter is chosen', async () => {
    mount()
    // No filter: the page says so instead of claiming nothing matched, and the list it is for is
    // still on screen. One message, not two: the filter-scope block exists only when the filter
    // matched something, so "pick a filter" never sits beside "nothing matches".
    expect(await screen.findByText(t('cards.browser.awaitFilter'))).toBeTruthy()
    expect(screen.getByText(t('cards.browser.column.card'))).toBeTruthy()
    expect(screen.getByText(t('cards.browser.column.due'))).toBeTruthy()
    expect(screen.queryByText(t('cards.browser.bulkScopeNone'))).toBeNull()
    expect(screen.queryByRole('button', { name: t('cards.browser.action.suspend') })).toBeNull()
  })

  it('keeps the list in place when the filter matches nothing', async () => {
    fx.current.page = fx.emptyPage
    mount()
    await search()
    // The message sits in the table, and the page still offers the one action that gets a card in.
    expect(await screen.findByText(t('cards.browser.empty'))).toBeTruthy()
    expect(screen.getByText(t('cards.browser.column.card'))).toBeTruthy()
    // The contradictory second message is gone here too.
    expect(screen.queryByText(t('cards.browser.bulkScopeNone'))).toBeNull()
    expect(
      screen.getAllByRole('button', { name: t('cards.browser.addCard') }).length,
    ).toBeGreaterThan(0)
  })

  it('pages by the page size that was chosen, not by the default (#2341)', async () => {
    // A total larger than one page of 10, or the next button is correctly disabled and the step is
    // never observable.
    fx.current.page = { ...fx.page, total: 40 }
    mount()
    await search()
    fireEvent.change(screen.getByLabelText(t('cards.browser.pageSize')), {
      target: { value: '10' },
    })
    // Let the chosen size reach the read before stepping: the next button's disabled state is computed
    // from the size in force, and a click before that lands on a button that is still disabled.
    await new Promise((resolve) => setTimeout(resolve, 100))
    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.pageNext') }))
    await waitFor(
      () =>
        expect(
          fx.gets.some((call) => call.params?.pageSize === 10 && call.params?.offset === 10),
        ).toBe(true),
      { timeout: 3000 },
    )
    // And back: a page of 10 steps back by 10, not by the 50 the constant held.
    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.pagePrev') }))
    await waitFor(
      () =>
        expect(
          fx.gets.some((call) => call.params?.pageSize === 10 && call.params?.offset === 0),
        ).toBe(true),
      { timeout: 3000 },
    )
  })

  it('steps by the size the server served when it refused the one asked (#2796)', async () => {
    // The read caps what it will serve and echoes the size it used, so a step by the number in the
    // field would skip the rows between the two.
    fx.current.clamp = 25
    fx.current.page = { ...fx.page, total: 100 }
    mount()
    await search()
    fireEvent.change(screen.getByLabelText(t('cards.browser.pageSize')), {
      target: { value: '100' },
    })
    await new Promise((resolve) => setTimeout(resolve, 100))
    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.pageNext') }))
    await waitFor(
      () =>
        expect(
          fx.gets.some((call) => call.params?.pageSize === 100 && call.params?.offset === 25),
        ).toBe(true),
      { timeout: 3000 },
    )
  })

  it('keeps Next usable while the total is only a floor (#2796)', async () => {
    // `totalIsFloor` says the read hit its cap, so the number is a lower bound and the end is not
    // known. Comparing that bound against the next offset disabled Next on a full page and stranded
    // every row past it.
    fx.current.page = { ...fx.page, total: 2, totalIsFloor: true }
    mount()
    fireEvent.change(await screen.findByPlaceholderText(t('cards.browser.searchPlaceholder')), {
      target: { value: 'protein' },
    })
    await screen.findByText(t('cards.browser.totalFloor', { n: 2 }))
    fireEvent.change(screen.getByLabelText(t('cards.browser.pageSize')), {
      target: { value: '2' },
    })
    await new Promise((resolve) => setTimeout(resolve, 100))
    const next = screen.getByRole('button', { name: t('cards.browser.pageNext') })
    expect((next as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(next)
    await waitFor(
      () =>
        expect(
          fx.gets.some((call) => call.params?.pageSize === 2 && call.params?.offset === 2),
        ).toBe(true),
      { timeout: 3000 },
    )
  })

  it('keeps the undo on its own line when a later report replaces the notice (#2796)', async () => {
    // The undo record outlives the sentence it arrived with: the file's docblock says the undo stays
    // on screen until it is used or the server refuses it. Rendering the button inside the notice
    // callout broke both halves - a failure that changed nothing wore an Undo button, and the next
    // report took the affordance away while the record was still there.
    mount()
    await search()
    fireEvent.click(screen.getAllByRole('checkbox', { name: t('cards.browser.selectRow') })[0]!)
    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.action.suspend') }))
    fireEvent.click(await screen.findByRole('button', { name: t('cards.browser.preview.confirm') }))
    await screen.findByRole('button', { name: t('cards.browser.undo') })

    // A second action that reports and changes nothing: the undo record is still the first one's.
    fx.current.failApply = true
    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.action.delete') }))
    fireEvent.click(await screen.findByRole('button', { name: t('cards.browser.preview.confirm') }))

    const failure = await screen.findByRole('alert')
    expect(failure.textContent).toContain(t('cards.browser.actionFailed'))
    // The failure says nothing was changed, so it must not carry an undo for an earlier change.
    expect(within(failure).queryByRole('button', { name: t('cards.browser.undo') })).toBeNull()
    // And the record is still reachable, on its own line.
    expect(screen.getByRole('button', { name: t('cards.browser.undo') })).toBeTruthy()
  })

  it('puts a bulk bar on screen for the selection, and the action runs on the selected ids', async () => {
    mount()
    await search()
    fireEvent.click(screen.getAllByRole('checkbox', { name: t('cards.browser.selectRow') })[0]!)
    const bar = await screen.findByRole('toolbar', { name: t('cards.browser.bulkBar') })
    expect(bar.textContent).toContain(t('cards.browser.bulkScopeSelection', { n: 1 }))
    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.action.suspend') }))
    await waitFor(() => expect(fx.sent.length).toBe(1))
    expect(fx.sent[0]!.path).toBe('/api/cards/bulk')
    expect((fx.sent[0]!.body as { ids: number[]; mode: string }).ids).toEqual([1])
    expect((fx.sent[0]!.body as { mode: string }).mode).toBe('preview')
  })

  it('adds a card from the page, with the deck and both sides', async () => {
    mount()
    await search()
    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.addCard') }))
    const sheet = await screen.findByRole('dialog')
    fireEvent.change(within(sheet).getByLabelText(t('cards.browser.addCard.front')), {
      target: { value: 'What does the mitochondrion make?' },
    })
    fireEvent.change(within(sheet).getByLabelText(t('cards.browser.addCard.back')), {
      target: { value: 'ATP' },
    })
    fireEvent.click(within(sheet).getByRole('button', { name: t('cards.browser.addCard.save') }))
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
