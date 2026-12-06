/**
 * /search stops claiming a cap once the reader has loaded past it (QRY-006 rule 7).
 *
 * The `All` scope sends `limit: 24` for knowledge and the server slices tasks to 8, so the first
 * page holds at most 32 hits and the callout says so: "Capped overview: up to 24 knowledge hits plus
 * 8 tasks". `Load more in All` appends the next page to the same list, and the callout stayed on
 * screen over a list that was no longer capped at 24 plus 8. The sentence described the request, not
 * the list, so it now renders only while the list is the first page.
 *
 * Before the fix the second assertion fails: the callout is still there after the second page.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('q=renewal'),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/search',
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: undefined, isLoading: false, error: null }),
  useQueryClient: () => ({ invalidateQueries: () => {}, setQueryData: () => {} }),
  useMutation: () => ({ mutate: () => {}, mutateAsync: async () => ({}), isPending: false }),
  QueryClientProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

const knowledge = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({
    kind: 'note',
    id: from + i,
    title: `Renewal note ${from + i}`,
    snippet: 'the renewal lands in March',
    href: `/p/page-${from + i}`,
    snippetRanges: [],
    matchCount: 0,
  }))

const tasks = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    kind: 'task',
    id: `task-${i}`,
    title: `Renewal task ${i}`,
    snippet: '',
    href: '/tasks',
    done: false,
  }))

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string, options?: { offset?: number }) => {
    if (url === '/api/search') {
      // The first page is the capped one; the second page is what Load more asks for.
      if ((options?.offset ?? 0) > 0)
        return Promise.resolve({
          hits: knowledge(100, 2),
          nextOffset: null,
          hasMore: false,
          total: 34,
          counts: { notes: '26' },
          taskCap: 8,
        })
      return Promise.resolve({
        hits: [...tasks(8), ...knowledge(0, 24)],
        nextOffset: 32,
        hasMore: true,
        total: 34,
        counts: { notes: '26' },
        taskCap: 8,
      })
    }
    // The page renders its saved-searches panel beside the results.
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

describe('/search capped overview', () => {
  it('says the overview is capped on the first page and stops saying it after Load more', async () => {
    render(<Page />)

    await waitFor(() => {
      expect(document.body.textContent ?? '').toContain('Capped overview: up to 24 knowledge hits')
    })

    fireEvent.click(await screen.findByRole('button', { name: /Load more in/i }))

    await waitFor(() => {
      expect(document.body.textContent ?? '').toContain('Renewal note 100')
    })
    expect(document.body.textContent ?? '').not.toContain(
      'Capped overview: up to 24 knowledge hits',
    )
  })

  it('draws each hit once in the All scope, not once in the overview and again in the list', async () => {
    render(<Page />)

    await waitFor(() => {
      expect(document.querySelectorAll('a[href^="/p/page-0"]').length).toBeGreaterThan(0)
    })
    expect(
      [...document.querySelectorAll('a[href^="/p/page-0"]')].map((a) => a.getAttribute('href')),
    ).toEqual(['/p/page-0?q=renewal'])
  })
})
