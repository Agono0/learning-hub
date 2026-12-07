/**
 * Harness for the /backup header's deck count.
 *
 * The export panel's SectionHeader draws the deck count twice: once as the animated number and once
 * inside the plural message, so the header reads "3 3 decks". A diff of either line looks right, and
 * the doubling is only visible in the frame, so this mounts the real page with three decks and
 * photographs it.
 *
 *   ?lang=en|ar   the reader's language, seeded the way the app stores it
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import BackupPage from '../app/backup/page'

const params = new URLSearchParams(window.location.search)
const ar = params.get('lang') === 'ar'
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'
window.localStorage.setItem('language.locale', JSON.stringify(ar ? 'ar' : 'en'))

const deck = (id: number, name: string) => ({
  id,
  name,
  description: null,
  emoji: '📚',
  desiredRetention: null,
  delayedFeedback: false,
  fsrsWeights: null,
  hasCustomWeights: false,
  due: 0,
  total: 10,
})

/** Every API path the page asks for. Unknown paths answer an empty object, never a 500. */
window.fetch = async (input: RequestInfo | URL) => {
  const url = typeof input === 'string' ? input : input.toString()
  const json = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  if (url.includes('/api/decks'))
    return json({ decks: [deck(1, 'Biology'), deck(2, 'Chemistry'), deck(3, 'History')] })
  if (url.includes('/api/sync'))
    return json({
      ok: true,
      sync: {
        enabled: false,
        lastSyncedAt: null,
        endpoint: null,
        mode: 'off',
        deviceName: 'harness',
        conflicts: 0,
      },
      devices: [],
    })
  console.log('fixture-miss', url)
  return json({})
}

void (ar ? ensureCatalog('ar') : Promise.resolve(true)).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <BackupPage />
    </QueryClientProvider>,
  )
})
