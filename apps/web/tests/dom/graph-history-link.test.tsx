/**
 * The graph history is reachable by clicking, not only by its address.
 *
 * The page rendered, had a title entry and passed its own render test, and nothing in the app linked to it: a test
 * that types /notes/graph/history proves the page renders and proves nothing about whether a person can get there.
 * This renders the graph page itself and clicks the link, so the test fails if the link is removed, if it points
 * somewhere else, or if the graph stops offering it.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const push = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/notes/graph',
}))

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string
    children: React.ReactNode
    className?: string
  }) => (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault()
        push(href)
      }}
      {...rest}
    >
      {children}
    </a>
  ),
}))

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import NoteGraphPage from '../../app/notes/graph/page'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  push.mockClear()
})

describe('reaching the graph history', () => {
  it('offers a link from the graph and takes the click to /notes/graph/history', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ workspaces: [{ id: 'w1' }], nodes: [], edges: [] }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    )

    // The page renders a panel that reads its rows through react-query; the app mounts the provider
    // around every page, so the test mounts one too.
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <NoteGraphPage />
      </QueryClientProvider>,
    )
    const link = await screen.findByRole('link', { name: 'History' })
    expect(link).toHaveProperty('href', 'http://localhost:3000/notes/graph/history')
    link.click()
    expect(push).toHaveBeenCalledWith('/notes/graph/history')
  })
})
