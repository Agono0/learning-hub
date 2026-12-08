/**
 * /curriculum: a failed skills read must say so, not claim the person has no skills yet.
 *
 * The skill tree comes from GET /api/curriculum/skills. A failed read left `skills` empty, and the
 * panel's empty state then printed "Skills appear when courses generate them." - a statement about
 * the person's own progress drawn from a read that never answered. A failed read now says it failed
 * and offers the read again; the empty state stays for the case where the read actually answered
 * with no skills.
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

const mode = { skills: 'fail' as 'fail' | 'empty' }
const apiSend = vi.fn(() => Promise.resolve({ ok: true }))
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url: string) => {
    if (url === '/api/curriculum/skills') {
      return mode.skills === 'fail'
        ? Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
        : Promise.resolve({ skills: [], radar: { skills: [], leeches: [] }, recommendations: [] })
    }
    return Promise.resolve({
      tracks: [],
      exam: null,
      plan: null,
      courses: [],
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

describe('/curriculum skill tree', () => {
  it('says the read failed instead of claiming there are no skills yet', async () => {
    mode.skills = 'fail'
    mount()
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(document.body.textContent ?? '').not.toContain(curriculumMockLane['cls.mock.skillsAppear']!)
    expect(document.body.textContent ?? '').not.toContain('boom')
  })

  it('keeps the empty state when the read answered with no skills', async () => {
    mode.skills = 'empty'
    mount()
    expect(await screen.findByText(curriculumMockLane['cls.mock.skillsAppear']!)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
