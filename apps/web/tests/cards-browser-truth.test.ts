// @vitest-environment happy-dom
/**
 * The card browser's three claims, driven through the screen rather than the planner (spec 10.17).
 *
 * The bulk planner already counts from the rows, and its own test proves that. What a person sees is
 * this component, so what is asserted here is what the screen puts in front of them:
 *   1. the count that will change is shown next to the number the action covers, and the two are
 *      allowed to differ - a selection of forty where twelve are already suspended says both;
 *   2. a delete says there is no undo before the confirm button, not in a toast afterwards;
 *   3. a page size above the read's limit comes back clamped, and the screen says what it asked for
 *      and what it got instead of quietly showing fewer rows.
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
      total: 40,
      totalIsFloor: false,
      // The server clamps to its own maximum and reports the clamped size, not the asked-for one.
      pageSize: 200,
      offset: 0,
      warnings: ['pageSize'],
      query: 'q=protein',
      described: 'search "protein"',
    },
    preview: {
      fingerprint: 'fp',
      preview: {
        action: 'delete',
        total: 40,
        willChange: 12,
        unchanged: 28,
        skipped: 0,
        missing: 0,
        effect: 'cards.browser.effect.delete',
        undoable: false,
        needsTypedConfirm: true,
        totalIsFloor: false,
      },
      samples: [],
    },
  }
})

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) => (path === '/api/decks' ? { decks: [] } : fx.page),
  apiSend: async () => fx.preview,
}))

const { CardBrowser } = await import('../src/components/cards/CardBrowser')
const t = createTranslator('en').t

afterEach(cleanup)

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    React.createElement(QueryClientProvider, { client }, React.createElement(CardBrowser)),
  )
}

/** A filter has to exist before the browser reads anything, so every case starts by searching. */
async function search() {
  const box = await screen.findByPlaceholderText(t('cards.browser.searchPlaceholder'))
  fireEvent.change(box, { target: { value: 'protein' } })
  await screen.findByText(t('cards.browser.total', { n: 40 }))
}

describe('card browser screen', () => {
  it('says what it asked for and what the read returned instead', async () => {
    mount()
    await search()
    const size = screen.getByLabelText(t('cards.browser.pageSize'))
    fireEvent.change(size, { target: { value: '500' } })
    expect(
      await screen.findByText(t('cards.browser.pageSizeClamped', { asked: 500, showing: 200 })),
    ).toBeTruthy()
  })

  it('shows the count that will change next to the count the action covers', async () => {
    mount()
    await search()
    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.action.delete') }))
    expect(
      await screen.findByText(t('cards.browser.preview.coverage', { changed: 12, total: 40 })),
    ).toBeTruthy()
    // Both numbers are on screen and they differ, which is the point.
    expect(screen.getByText(t('cards.browser.preview.title', { n: 12 }))).toBeTruthy()
  })

  it('shows the query the server says it ran, instead of leaving it to be reconstructed', async () => {
    mount()
    await search()
    // The read answers with `described`; it used to be received and thrown away.
    expect(await screen.findByText(fx.page.described)).toBeTruthy()
  })

  it('names the two paging buttons, whose visible label is only a glyph', async () => {
    mount()
    await search()
    const prev = screen.getByRole('button', { name: t('cards.browser.pagePrev') })
    const next = screen.getByRole('button', { name: t('cards.browser.pageNext') })
    // The glyph stays the visible label; the name is what a screen reader has to go on.
    expect(prev.textContent?.trim()).toBe('‹')
    expect(next.textContent?.trim()).toBe('›')
  })

  it('lists a card that has never been scheduled instead of dying on it', async () => {
    // The route hands `due` over exactly as the row has it, and a card nobody has reviewed yet has
    // none. The table used to call .slice on that null, which took the whole screen down.
    mount()
    await search()
    // Every row in the fixture is unscheduled, so every row says so rather than crashing.
    expect((await screen.findAllByText(t('cards.browser.noDue'))).length).toBe(3)
    expect(screen.getByText('card 1')).toBeTruthy()
  })

  it('states that a delete cannot be undone before the confirm button is usable', async () => {
    mount()
    await search()
    fireEvent.click(screen.getByRole('button', { name: t('cards.browser.action.delete') }))
    const warning = await screen.findByText(t('cards.browser.preview.notUndoable'))
    const apply = screen.getByRole('button', { name: t('cards.browser.preview.confirm') })
    expect(warning).toBeTruthy()
    // The warning is already there while the action is still blocked behind the typed word.
    expect((apply as HTMLButtonElement).disabled).toBe(true)
  })
})
