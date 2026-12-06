/**
 * Failure-state harness: photographs a route whose load failed.
 *
 * `?state=error` makes every fetch answer 500, so the page runs its real query path and its real
 * error branch. Built to look at the LoadFailure surface the load-failure branch installs, because a
 * unit test proves the words and only a shot proves the shape.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ConsistencyPage from '../app/consistency/page'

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
    <ConsistencyPage />
  </QueryClientProvider>,
)
