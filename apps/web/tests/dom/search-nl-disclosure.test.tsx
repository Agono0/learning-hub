/**
 * /search says where the question goes, before it is typed (audit #2573, item 1).
 *
 * The ask field sends the reader's question to `POST /api/search/nl`, where the AI provider
 * configured in Settings turns it into search terms. The page used to say nothing about that until
 * a result arrived, and then only about the plan. A reader typing about their own notes could not
 * know the question left the device. This test renders the page and asserts the disclosure is on
 * screen with nothing typed, and that it carries the two facts the handler supports: the question
 * reaches the configured provider, and the results come from the reader's own library.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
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
  apiGet: (url: string) =>
    url.startsWith('/api/search/saved')
      ? Promise.resolve({ searches: [] })
      : Promise.resolve({ hits: [], nextOffset: null, total: 0, counts: {} }),
  apiSend: () => Promise.resolve({}),
  HubApiError: class extends Error {},
}))

let Page: typeof import('../../app/search/page').default

beforeEach(async () => {
  Page = (await import('../../app/search/page')).default
})

afterEach(cleanup)

describe('/search ask field', () => {
  it('says the question goes to the configured provider, before anything is typed', async () => {
    render(<Page />)
    const disclosure = await screen.findByTestId('nl-disclosure')
    expect(disclosure.textContent).toMatch(/AI provider configured in Settings/)
    expect(disclosure.textContent).toMatch(/does not answer and does not see them/)
    // Nothing was typed: the sentence is there before the reader commits a question.
    expect((screen.getByLabelText(/question/i) as HTMLInputElement).value).toBe('')
  })
})
