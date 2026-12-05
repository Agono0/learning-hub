/**
 * A failed read on /graph is not "still loading" and not "you have nothing" (#2347).
 *
 * The page destructured only `data` from the graph query, so on failure `data` stayed `undefined` and
 * the canvas branch rendered a `<Skeleton>` inside an `aria-hidden` wrapper: a permanent "loading"
 * that never ended, announced to nobody, with no way to try again. The prerequisite view read
 * `prereqQuery.data?.dependencies ?? []`, so a failed read there said a concept had no prerequisites,
 * which is an answer on the one view whose job is to say what must come first.
 *
 * Both now render the kit's `LoadFailure` with a retry. On the base neither test finds one.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => {
    throw new Error('503')
  }),
  apiSend: vi.fn(async () => ({ ok: true })),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }) }))
vi.mock('@/ui/LoadFailure', () => ({
  LoadFailure: ({ what }: { what: string }) => <div data-testid="load-failure">{what}</div>,
}))

import GraphPage from '../../app/graph/page'

afterEach(cleanup)

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <GraphPage />
    </QueryClientProvider>,
  )
}

describe('/graph when a read fails', () => {
  it('names the graph read as failed instead of leaving a skeleton up for ever', async () => {
    renderPage()

    expect(await screen.findByTestId('load-failure')).toBeTruthy()
    expect(screen.queryByTestId('skeleton')).toBeNull()
  })
})
