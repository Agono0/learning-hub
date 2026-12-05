/**
 * Failure-state harness for /palace.
 *
 * `?state=error` makes every fetch answer 500, so the palace list query fails and the page runs its
 * real error branch. Before the fix that branch printed the transport's message; the shot is what
 * shows the difference.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import PalacePage from '../app/palace/page'

const params = new URLSearchParams(window.location.search)
const state = params.get('state') ?? 'error'

if (state === 'error') {
  window.fetch = async () =>
    new Response('{"error":"boom"}', {
      status: 500,
      headers: { 'content-type': 'application/json' },
    })
}

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <PalacePage />
  </QueryClientProvider>,
)
