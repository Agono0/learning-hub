/**
 * /curriculum: the generator's source select must not read a failed source read as "no sources".
 *
 * The select's options come from GET /api/reading. A read that failed left it holding only
 * "from source", which reads as a person with no PDFs to build a track from rather than a read that
 * never answered. The generator says what failed and offers the retry, and the topic field still
 * works without a source.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/curriculum',
}))

const apiSend = vi.fn(() => Promise.resolve({ ok: true }))
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url: string) => {
    if (url === '/api/reading') return Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
    if (url === '/api/curriculum') return Promise.resolve({ tracks: [] })
    return Promise.resolve({
      exam: null,
      plan: null,
      courses: [],
      skills: [],
      radar: null,
      recommendations: [],
    })
  }),
  apiSend: (...a: unknown[]) => (apiSend as (...x: unknown[]) => unknown)(...a),
}))

import CurriculumPage from '../../app/curriculum/page'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <CurriculumPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})
afterEach(() => cleanup())

describe('the curriculum generator when the source list did not load', () => {
  it('names the source read it could not do and does not claim there are no sources', async () => {
    mount()

    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.readingSource']!)
    expect(notice.textContent).not.toContain('Request failed')
  })
})
