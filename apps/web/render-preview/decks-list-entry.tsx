/**
 * Browser harness for the decks list's names (#2245 / #5770).
 *
 * The list draws a deck through `systemDeckNameKey` and the catalog, so the same row reads "Self
 * Explanation" in English and "الشرح الذاتي" in Arabic, and a deck the learner named himself reads
 * exactly as he typed it in both. A diff of that lookup looks correct either way; this harness
 * mounts the real page with fixtures so the frames can be looked at.
 *
 *   ?lang=en|ar   the reader's language; the page reads `language.locale` from storage
 *   ?state=nocounts   the deck stats have not arrived: the row must say nothing, not "/ due" 
 *
 * The fixture holds one deck the app created (`self-explanation`, stored as an id) and one the
 * learner named (`Biology notes`), which is the pair the shot is about.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import DecksPage from '../app/decks/page'

const params = new URLSearchParams(window.location.search)
const ar = params.get('lang') === 'ar'
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
// The page reads the stored locale the way the app does, so the harness seeds the same key.
window.localStorage.setItem('language.locale', JSON.stringify(ar ? 'ar' : 'en'))

const deck = (id: number, name: string, emoji: string) => ({
  id,
  name,
  description: null,
  emoji,
  desiredRetention: null,
  delayedFeedback: false,
  fsrsWeights: null,
  hasCustomWeights: false,
  due: 3,
  total: 12,
})

const state = params.get('state') ?? 'ready'

const decks = [
  // Written by POST /api/self-explanation/cards: a stored id, drawn through the catalog.
  deck(1, 'self-explanation', '🧠'),
  // A deck the learner named himself: no catalog key, shown as typed.
  deck(2, 'Biology notes', '📚'),
].map((d) => (state === 'nocounts' ? { ...d, due: undefined, total: undefined } : d))

/** Every API path the page asks for. Unknown paths answer an empty object, never a 500. */
window.fetch = async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input.toString()
  const json = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  if (url.includes('/api/decks')) return json({ decks })
  if (url.includes('/api/vacation'))
    return json({ ok: true, vacation: null, size: { decks: 2, cards: 0 } })
  if (url.includes('/api/cards')) return json({ cards: [], total: 0 })
  console.log('fixture-miss', url)
  return json({})
}

void (ar ? ensureCatalog('ar') : Promise.resolve(true)).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DecksPage />
    </QueryClientProvider>,
  )
})
