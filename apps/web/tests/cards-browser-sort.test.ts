// @vitest-environment happy-dom
/**
 * The card browser's order control (spec 10.17 CBR-002, page audit #2796).
 *
 * The server has parsed `sort` and `dir` against a fixed allowlist and ordered the candidates for a
 * long time (packages/core/src/browser/filters.ts, covered by packages/core/tests/browser-filters.ts).
 * The page never asked for either, so the ordering existed and no reader could reach it. These cases
 * hold the control to that: the order a person picks is the order the read asks for, and a sorted
 * view survives a reload because the address carries it.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'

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
      total: 40,
      totalIsFloor: false,
      pageSize: 50,
      offset: 0,
      warnings: [] as string[],
      query: 'q=protein',
      described: 'search "protein"',
    },
    /** Every read the screen made, with the parameters it sent. */
    reads: [] as { path: string; params: Record<string, unknown> | undefined }[],
  }
})

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string, params?: Record<string, unknown>) => {
    fx.reads.push({ path, params })
    return path === '/api/decks' ? { decks: [] } : fx.page
  },
  apiSend: async () => ({}),
}))

const { CardBrowser } = await import('../src/components/cards/CardBrowser')
const t = createTranslator('en').t

afterEach(() => {
  cleanup()
  fx.reads.length = 0
  window.history.replaceState(null, '', '/cards')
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
  await screen.findByText(t('cards.browser.total', { n: 40 }))
}

const lastRead = () => fx.reads.filter((read) => read.path === '/api/cards/browser').at(-1)

describe('card browser order', () => {
  it('asks for the order the person picked and puts it in the address', async () => {
    mount()
    await search()
    expect(lastRead()?.params?.sort).toBe('created')

    fireEvent.change(screen.getByLabelText(t('cards.browser.sort')), { target: { value: 'due' } })

    await waitFor(() => expect(lastRead()?.params?.sort).toBe('due'))
    expect(window.location.search).toContain('sort=due')
  })

  it('flips the direction from the control and sends it', async () => {
    mount()
    await search()

    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.sort.dir') }))

    await waitFor(() => expect(lastRead()?.params?.dir).toBe('asc'))
    expect(window.location.search).toContain('dir=asc')
  })

  it('opens in the order the address names', async () => {
    window.history.replaceState(null, '', '/cards?sort=due&dir=asc')
    mount()
    await search()

    expect(lastRead()?.params?.sort).toBe('due')
    expect(lastRead()?.params?.dir).toBe('asc')
    expect((screen.getByLabelText(t('cards.browser.sort')) as HTMLSelectElement).value).toBe('due')
  })
})
