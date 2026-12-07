// @vitest-environment happy-dom
/**
 * A failed read on /graph is not "still loading" and not "you have nothing" (#2347).
 *
 * The page destructured only `data` from the graph query, so on failure `data` stayed `undefined` -
 * the same value the first paint has - and the canvas branch drew a `<Skeleton>` inside an
 * `aria-hidden` wrapper: a loading state that never ended, announced to nobody, with no way to try
 * again. The prerequisite view read `prereqQuery.data?.dependencies ?? []`, so a failed read there
 * said a concept had no prerequisites, which is an answer on the one view whose job is to say what
 * must come first.
 *
 * Both now render `LoadFailure` with a retry: `graphFailed` at `app/graph/page.tsx:361-366` and
 * `prereqQuery.isError` at `:465-466`. This file mounts the page against a rejecting transport and
 * asserts the failure component is what renders. It came from `9c59f7258`, whose branch was deleted
 * once its fix was proven on main; the fix it protects is the landing, not the branch.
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
// The canvas is the branch that must not run while the read is failed; stubbing it keeps the test
// on the failure path instead of on react-force-graph's own setup.
vi.mock('@/components/graph/KnowledgeGraphEdges', () => ({
  KnowledgeGraphEdges: () => <div data-testid="graph-edges" />,
}))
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
