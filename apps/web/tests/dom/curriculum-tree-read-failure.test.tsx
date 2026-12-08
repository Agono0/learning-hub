/**
 * /curriculum: a failed track read must say so, not leave the page looking like it is still loading.
 *
 * The track list comes from GET /api/curriculum. While the read had not answered the page drew two
 * skeletons, and a read that failed never answers - so the page sat behind those skeletons for good,
 * which reads as "still loading" rather than "this did not load". A failed read now says it failed and
 * offers the read again.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as curriculumMockLane } from '@learning-hub/core/i18n/catalogs/lanes/curriculum-mock'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/curriculum',
}))

const mode = { tree: 'fail' as 'fail' | 'ok' }
const apiSend = vi.fn(() => Promise.resolve({ ok: true }))
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url: string) => {
    if (url === '/api/curriculum') {
      return mode.tree === 'fail'
        ? Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
        : Promise.resolve({ tracks: [] })
    }
    return Promise.resolve({
      exam: null,
      plan: null,
      courses: [],
      skills: [],
      radar: null,
      recommendations: [],
      sources: [],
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

beforeEach(() => apiSend.mockClear())
afterEach(cleanup)

describe('/curriculum track list', () => {
  it('says the read failed instead of loading forever', async () => {
    mode.tree = 'fail'
    mount()
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })

  it('draws no failure when the read answered', async () => {
    mode.tree = 'ok'
    mount()
    await screen.findByText(curriculumMockLane['cls.mock.setDate']!)
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
