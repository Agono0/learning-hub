/**
 * The ambient exposure ledger drew a zero and "no encounters yet" when its read failed.
 *
 * `GET /api/reading/exposure` feeds the ledger's word count, its list, and the coverage bar. A
 * failed read left `exposureQuery.data` undefined, so the panel counted "Words You Keep Meeting
 * (0)" and its body said "No vocabulary encounters recorded yet. Start reading to build your
 * ambient exposure ledger!" - a zero and a claim about a person's reading history, drawn from a read
 * that never answered.
 *
 * The panel now withholds both the count and the list until the read answers, and says the ledger
 * failed with a retry instead. The coverage bar was already gated on the answer and is unchanged.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAppTranslator } from '@/lib/app-translator'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/reading',
  useSearchParams: () => new URLSearchParams(''),
}))
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

// The sweep's stub answers every route on the page; only the exposure ledger read is made to fail.
vi.mock('@/lib/transport', async () => {
  const real = await import('../../render-preview/sweep/stub-transport-full')
  const get = real.apiGet as (path: string, ...rest: unknown[]) => unknown
  return {
    ...real,
    apiGet: (path: string, ...rest: unknown[]) => {
      if (path.startsWith('/api/reading/exposure')) {
        return Promise.reject(new Error('Request failed (500)'))
      }
      // The sweep's stub answers the document without a fragment, and the study modes only render
      // when the document read returns one.
      if (path === '/api/reading/1') {
        return Promise.resolve({
          source: { id: 1, title: 'The River and Its Delta', content: 'Rivers carry sediment.' },
          highlights: [],
          fragment: {
            text: 'Rivers carry sediment downstream.',
            nextPosition: 1,
            done: false,
            words: 4,
          },
        })
      }
      return get(path, ...rest)
    },
  }
})

import ReadingPage from '../../app/reading/page'

const t = createAppTranslator('en', 'latn')

function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ReadingPage />
    </QueryClientProvider>,
  )
}

afterEach(cleanup)

describe('the ambient exposure ledger', () => {
  it('says the ledger could not be read instead of drawing an empty one', async () => {
    mount()

    fireEvent.click(await screen.findByText('The River and Its Delta'))
    fireEvent.click(
      await screen.findByRole('tab', { name: new RegExp(t.t('l6rs.studyTab.ledger')) }),
    )

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.exposure'))
    expect(screen.getByRole('button', { name: t.t('s4.failure.retry') })).toBeTruthy()
    // The two things the panel drew from a missing answer: the zero count and the empty claim.
    expect(screen.queryByText(t.t('l6.rpage.wordsYouKeepMeeting', { count: 0 }))).toBeNull()
    expect(screen.queryByText(t.t('l6.rpage.noEncounters'))).toBeNull()
  })
})
