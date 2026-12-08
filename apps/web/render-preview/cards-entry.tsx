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
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CardsPage from '../app/cards/page'
import { applyHarnessLocale } from './harness-locale'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'empty'

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
applyHarnessLocale()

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
  described: 'deck Biology',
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

/**
 * Every request the page makes, in order, with the method, path and parsed body. A step reads this
 * through `window.cardsHarness.calls()` to say what was SENT ("POST /api/cards/bulk, mode apply, ids
 * 1 and 2"), instead of inferring it from what the page then drew.
 */
interface HarnessCall {
  method: string
  path: string
  body: unknown
  status: number
}
const calls: HarnessCall[] = []
;(window as unknown as { cardsHarness: unknown }).cardsHarness = {
  calls: () => calls,
  cards: () => cards,
}

function answer(method: string, path: string, body: unknown, status: number, out: unknown) {
  calls.push({ method, path, body, status })
  return new Response(JSON.stringify(out), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const method = (init?.method ?? 'GET').toUpperCase()
  const path = url.split('?')[0]!
  if (!path.startsWith('/api/')) return realFetch(input as RequestInfo, init)
  const raw = init?.body ? String(init.body) : ''
  const sent = raw ? JSON.parse(raw) : undefined
  if (path.startsWith('/api/decks')) return answer(method, path, sent, 200, { decks })
  // The total is read off the list on every request, so a write that changes the cards moves the
  // count instead of leaving the first snapshot on screen.
  if (path.startsWith('/api/cards/browser'))
    return answer(method, path, sent, 200, { ...browserPage, cards, total: cards.length })
  if (path === '/api/cards/bulk' && method === 'POST') {
    const body = (sent ?? {}) as {
      mode?: string
      ids?: number[]
      action?: { action?: string }
      confirm?: string
      expect?: string
    }
    const ids = (body.ids ?? []).map(Number)
    const kind = body.action?.action ?? ''
    // The count in a preview is the count of what was sent, not a number the fixture picked: a page
    // that sent no ids, or the wrong ones, shows a different count.
    if (body.mode === 'preview')
      return answer(method, path, sent, 200, {
        ...bulkPreview,
        preview: {
          ...bulkPreview.preview,
          action: kind,
          total: ids.length,
          willChange: ids.length,
          needsTypedConfirm: kind === 'delete',
          undoable: kind !== 'delete',
        },
      })
    if (body.mode === 'apply') {
      // The server refuses an apply that does not carry the preview's fingerprint, and a delete that
      // does not carry the typed word. A page that skips either gets the refusal it would get.
      if (body.expect !== bulkPreview.fingerprint)
        return answer(method, path, sent, 409, { error: 'stale preview' })
      if (kind === 'delete' && body.confirm !== 'delete')
        return answer(method, path, sent, 400, { error: 'confirmation required' })
      const hit = cards.filter((card) => ids.includes(card.id))
      if (kind === 'delete') {
        for (const card of hit) cards.splice(cards.indexOf(card), 1)
      } else if (kind === 'suspend') {
        for (const card of hit) card.suspended = true
      }
      // Delete is the one action with no undo (rule 7), so its answer carries none.
      return answer(method, path, sent, 200, { applied: hit.length, undo: null })
    }
  }
  if (path === '/api/cards' && method === 'POST') {
    const body = sent as {
      deckId: number
      content: { basic: { front: string; back: string } }
    }
    const id = Math.max(0, ...cards.map((card) => card.id)) + 1
    // The new card joins the list the next read returns, under the text that was typed.
    cards.unshift({
      id,
      deckId: body.deckId,
      tags: [],
      suspended: false,
      buryUntil: null,
      state: 0,
      due: null,
      reps: 0,
      lapses: 0,
      preview: body.content.basic.front,
    })
    return answer(method, path, sent, 200, {
      ok: true,
      card: { id, deckId: body.deckId },
      lint: [],
    })
  }
  // Anything else is a call the fixture does not stand in for: say so, loudly, and record it.
  console.error(`[cards-harness] unhandled ${method} ${path}`)
  return answer(method, path, sent, 404, { error: 'harness: no fixture' })
}

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/cards')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <main className="mx-auto w-full max-w-3xl px-4 py-6" data-state={state}>
      <CardsPage />
    </main>
  </LayoutTree>,
)
