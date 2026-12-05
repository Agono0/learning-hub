/**
 * Failure-state harness for the tag detail page: `?state=error` makes every fetch answer 500, so the
 * page runs its real query and its real error branch. Built to look at the difference between a tag
 * that is not there and a tag that could not be fetched, because a unit test proves the words and
 * only a shot proves the shape.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import TagDetailPage from '../app/tasks/tags/detail/page'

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
    <TagDetailPage />
  </QueryClientProvider>,
)
