/**
 * /search renders the engine's own match ranges (QRY-005).
 *
 * The page used to render `<Highlight text terms />`, and neither name was bound in the file: no
 * import, no local declaration. The page therefore did not compile, and the snippet marking the
 * engine reports through `snippetRanges` was never drawn. This test renders the page with a hit
 * that carries one range and asserts the matched word is inside a <mark>, which is the thing a
 * person sees and the thing a missing binding takes away.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('q=renewal'),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/search',
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: undefined, isLoading: false, error: null }),
  useQueryClient: () => ({ invalidateQueries: () => {}, setQueryData: () => {} }),
  useMutation: () => ({ mutate: () => {}, mutateAsync: async () => ({}), isPending: false }),
  QueryClientProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url === '/api/search') {
      return Promise.resolve({
        hits: [
          {
            kind: 'note',
            id: 1,
            title: 'Renewal notes',
            snippet: 'the renewal lands in March',
            href: '/p/page-1',
            snippetRanges: [{ start: 4, end: 11 }],
            matchCount: 1,
          },
        ],
        ok: true,
        mode: 'fts5',
        nextOffset: null,
        total: 1,
        counts: {},
      })
    }
    // The page renders its saved-searches panel beside the results; an empty list is the honest
    // answer for a fresh install and keeps the mock from standing in for every other endpoint.
    if (url.startsWith('/api/search/saved')) return Promise.resolve({ searches: [] })
    return Promise.resolve({ searches: [] })
  },
  apiSend: () => Promise.resolve({}),
  HubApiError: class extends Error {},
}))

let Page: typeof import('../../app/search/page').default

beforeEach(async () => {
  Page = (await import('../../app/search/page')).default
})

afterEach(cleanup)

describe('/search', () => {
  it('marks the matched word in a result snippet', async () => {
    render(<Page />)
    const mark = await waitFor(() => {
      const found = document.querySelector('mark.search-mark')
      if (!found) throw new Error('no mark yet')
      return found as HTMLElement
    })
    expect(mark.textContent).toBe('renewal')
    expect(screen.getByText(/lands in March/)).toBeTruthy()
  })
})
