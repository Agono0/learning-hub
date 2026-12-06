/**
 * A failed oral read is not a typed question (#2565, #3055).
 *
 * Which sections of a sitting are oral comes only from `/api/exam-attempts/{id}/oral`. On main a
 * failure of that read was swallowed, `oral` stayed null, and an oral question drew the ordinary
 * typed box with no word that anything was missing. The sitting now says the oral answers did not
 * load and offers a retry; when the retry succeeds the oral answer box appears. Render test against
 * a stubbed transport; no browser, no recording and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/',
}))

const oralRead = { mode: 'fail' as 'fail' | 'ok' | 'malformed' }
const SITTING = {
  attempt: {
    id: 7,
    profileId: 1,
    profileVersion: 1,
    status: 'running',
    startedAt: new Date(Date.now() - 60_000).toISOString(),
    endsAt: new Date(Date.now() + 3_600_000).toISOString(),
    submittedAt: null,
    score: null,
    passed: null,
    bandNameEn: null,
    bandNameAr: null,
    answers: [],
  },
  profile: { nameEn: 'Speaking paper', nameAr: 'ورقة المحادثة', language: 'en' },
  sections: [{ id: 'speaking', nameEn: 'Speaking', nameAr: 'المحادثة', lockOnLeave: false }],
  paper: {
    seed: 1,
    order: ['speaking'],
    sections: [
      {
        id: 'speaking',
        questions: [{ cardId: 11, sectionId: 'speaking', type: 'short_answer', prompt: 'Describe your day' }],
      },
    ],
    report: null,
  },
}

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url?: string) => {
    const u = url ?? ''
    if (u.includes('/oral')) {
      if (oralRead.mode === 'fail') return Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
      if (oralRead.mode === 'malformed') return Promise.resolve({ summary: {} })
      return Promise.resolve({ oralSectionIds: ['speaking'], answers: [], summary: {} })
    }
    if (u.includes('/integrity')) return Promise.reject(new Error('HTTP 404'))
    return Promise.resolve(SITTING)
  }),
  apiSend: vi.fn(() => Promise.resolve({})),
}))

import { ExamSittingStudio } from '@/components/exam-profiles/ExamSittingStudio'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ExamSittingStudio attemptId={7} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
})
afterEach(cleanup)

describe('the sitting when its oral read fails', () => {
  it('says the oral answers did not load, and never the server text', async () => {
    oralRead.mode = 'fail'
    mount()
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByTestId('exam-oral-answer')).toBeNull()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })

  it('treats a 200 reply that is not an oral reply the same way', async () => {
    oralRead.mode = 'malformed'
    mount()
    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
  })

  it('shows no failure and draws the oral box when the read succeeds', async () => {
    oralRead.mode = 'ok'
    mount()
    expect(await screen.findByTestId('exam-oral-answer')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('retries, then draws the oral box and drops the failure', async () => {
    oralRead.mode = 'fail'
    mount()
    await screen.findByTestId('localized-load-failure')
    oralRead.mode = 'ok'
    fireEvent.click(screen.getByRole('button', { name: /try again|retry/i }))
    expect(await screen.findByTestId('exam-oral-answer')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
