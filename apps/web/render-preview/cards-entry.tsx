/**
 * Browser harness for /cards (spec 10.17 CBR-002, CBR-003; issue #2231).
 *
 * The page is mounted as the route mounts it: the real default export, inside a
 * QueryClientProvider, with the app's own API paths answered from fixtures so the list, the selection
 * and the add-a-card sheet can be photographed at a phone width in both themes.
 *
 *   ?state=empty   no filter chosen: the structure and the message in the row, not a card over the page
 *   ?state=list    a deck filter, one card selected, the bulk bar above the list
 *   ?state=add     the add-a-card sheet with its fields filled
 *
 * The filter is not in the URL (CBR-001 rule 8 is unimplemented), so the list states are reached the
 * way a person reaches them: the shoot's `interact` picks the deck filter in the real control.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CardsPage from '../app/cards/page'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'empty'

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'

const decks = [
  { id: 1, name: 'Biology' },
  { id: 2, name: 'Spanish' },
]

/** Twelve cards in deck 1: enough to be a list, not enough to page. */
const previews = [
  'What does the mitochondrion make?',
  'Which organelle folds proteins?',
  'What is the SI unit of force?',
  'What does a ribosome read?',
  'Which base pairs with adenine?',
  'What is osmosis?',
  'What does the Golgi apparatus do?',
  'Which phase of mitosis separates chromatids?',
  'What is an enzyme?',
  'Which molecule carries oxygen in blood?',
  'What is a phospholipid bilayer?',
  'What does the nucleus contain?',
]

const cards = previews.map((preview, index) => ({
  id: index + 1,
  deckId: 1,
  tags: index % 3 === 0 ? ['cells'] : [],
  suspended: false,
  buryUntil: null,
  state: index % 4,
  due: index % 5 === 0 ? null : `2026-12-0${(index % 6) + 1}T09:00:00.000Z`,
  reps: index,
  lapses: index % 2,
  preview,
}))

const browserPage = {
  ok: true,
  cards,
  total: cards.length,
  totalIsFloor: false,
  pageSize: 50,
  offset: 0,
  warnings: [] as string[],
  query: 'deck=1',
  described: 'deck 1',
}

const bulkPreview = {
  fingerprint: 'fixture-fingerprint',
  preview: {
    action: 'suspend',
    total: 1,
    willChange: 1,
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

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const method = (init?.method ?? 'GET').toUpperCase()
  if (url.startsWith('/api/decks')) return json({ decks })
  // The total is read off the list on every request, so an apply that removes cards moves the count
  // instead of leaving the first snapshot on screen.
  if (url.startsWith('/api/cards/browser'))
    return json({ ...browserPage, cards, total: cards.length })
  if (url.startsWith('/api/cards/bulk')) {
    // The fixture stands in for the server, so it answers the apply as well as the preview: a confirm
    // that is never applied proves only that a promise was rendered, and the cards have to leave.
    const asked = init?.body ? String(init.body) : ''
    const body = (asked ? JSON.parse(asked) : {}) as {
      mode?: string
      ids?: number[]
      action?: { action?: string }
    }
    if (body.mode === 'apply') {
      const ids = new Set((body.ids ?? []).map(Number))
      for (const id of ids) {
        const at = cards.findIndex((card) => card.id === id)
        if (at >= 0) cards.splice(at, 1)
      }
      // Delete is the one action with no undo (rule 7), so its answer carries none.
      return json({ applied: ids.size, undo: null })
    }
    if (body.action?.action === 'delete')
      return json({
        ...bulkPreview,
        preview: {
          ...bulkPreview.preview,
          action: 'delete',
          total: 2,
          willChange: 2,
          needsTypedConfirm: true,
          undoable: false,
        },
      })
    return json(bulkPreview)
  }
  if (url === '/api/cards' && method === 'POST')
    return json({ ok: true, card: { id: 901, deckId: 1 }, lint: [] })
  return realFetch(input as RequestInfo, init)
}

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <main className="mx-auto w-full max-w-3xl px-4 py-6" data-state={state}>
      <CardsPage />
    </main>
  </QueryClientProvider>,
)
