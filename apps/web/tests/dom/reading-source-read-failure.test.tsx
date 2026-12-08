/**
 * The reading panel told a reader to pick a source while their picked source was open.
 *
 * The body is drawn from `source && fragment`, both read off `GET /api/reading/:id`. A failed
 * document read leaves both undefined, and the else branch below is the idle panel: "Pick a source
 * on the left, or click Add source to import a PDF". So a reader who had already picked a source
 * was told to pick one, and nothing on the page named the read that failed.
 *
 * The panel now says the source could not be read and offers a retry, and the idle prompt is drawn
 * only when no source is picked.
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

// The sweep's stub answers every route on the page; only the document read is made to fail.
vi.mock('@/lib/transport', async () => {
  const real = await import('../../render-preview/sweep/stub-transport-full')
  const get = real.apiGet as (path: string, ...rest: unknown[]) => unknown
  return {
    ...real,
    apiGet: (path: string, ...rest: unknown[]) => {
      if (path === '/api/reading/1') {
        return Promise.reject(new Error('Request failed (500)'))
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

describe('the open source', () => {
  it('says the source could not be read instead of asking for a source to be picked', async () => {
    mount()

    fireEvent.click(await screen.findByText('The River and Its Delta'))

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.readingSource'))
    // The idle prompt is the thing that was drawn from the failed read.
    expect(document.body.textContent).not.toContain(t.t('l6x.page.pickPrefix'))
  })
})
