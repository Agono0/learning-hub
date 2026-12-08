/**
 * /search draws each hit once (#2892).
 *
 * The page has two lists: a grouped overview for the default `All` scope, and a flat list under it.
 * The flat list rendered unconditionally, so in `All` every hit was drawn twice - once inside its
 * group and once again below - and the two copies behaved differently (the grouped row opens the
 * hit, the flat row is its own hand-rolled link). The flat list belongs to the single-scope views,
 * which have no overview.
 *
 * The first test fails when the guard is reverted: the title then appears twice. The second keeps
 * the other half honest - a single scope must still list its hits - so deleting the flat list
 * instead of guarding it fails too.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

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
    if (url.startsWith('/api/search/saved')) return Promise.resolve({ searches: [] })
    if (url.startsWith('/api/search')) {
      return Promise.resolve({
        hits: [
          {
            kind: 'note',
            id: 1,
            title: 'Renewal notes',
            snippet: 'the renewal lands in March',
            href: '/notes/1',
            snippetRanges: [],
            matchCount: 1,
          },
        ],
        nextOffset: null,
        total: 1,
        counts: { notes: '1' },
      })
    }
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

const copies = () => screen.getAllByText('Renewal notes').length

describe('/search result lists', () => {
  it('draws a hit once in the All scope, not once per grouping and once again below', async () => {
    render(<Page />)
    await waitFor(() => expect(copies()).toBeGreaterThan(0))
    expect(copies()).toBe(1)
  })

  it('still lists the hits once a single scope is chosen', async () => {
    render(<Page />)
    await waitFor(() => expect(copies()).toBe(1))
    fireEvent.click(screen.getByRole('radio', { name: 'Cards' }))
    // The grouped overview belongs to All; with a scope chosen only the flat list is left.
    await waitFor(() => expect(screen.queryByText(/Capped overview/)).toBeNull())
    expect(copies()).toBe(1)
  })
})
