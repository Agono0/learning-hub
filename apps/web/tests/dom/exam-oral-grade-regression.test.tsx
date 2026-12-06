import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/are-sitting'
import { ExamSittingStudio } from '@/components/exam-profiles/ExamSittingStudio'
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {} }),
  usePathname: () => '/',
}))
vi.mock('@/components/exam-profiles/ExamReviewPanel', () => ({ ExamReviewPanel: () => null }))
const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))
vi.mock('@/lib/transport', () => transport)
const SITTING = {
  attempt: {
    id: 7,
    profileId: 1,
    profileVersion: 1,
    status: 'submitted',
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
        questions: [
          { cardId: 11, sectionId: 'speaking', type: 'short_answer', prompt: 'Describe your day' },
        ],
      },
    ],
    report: null,
  },
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})
describe('oral grade failure (#3196 lead 5)', () => {
  it('announces a rejected grade and retains the previous stored mark', async () => {
    const answer = {
      cardId: 11,
      sectionId: 'speaking',
      transcript: 'Stored oral answer',
      kind: 'typed',
      mediaRef: null,
      mediaDeletedAt: null,
      comment: '',
      retention: { kind: 'keep' },
      mark: { total: 1, maximum: 2, missing: [] },
    }
    transport.apiGet.mockImplementation((url: string) => {
      if (url.includes('/oral'))
        return Promise.resolve({
          oralSectionIds: ['speaking'],
          answers: [answer],
          defaultRubric: { criteria: [] },
          summary: {},
        })
      if (url.includes('/integrity')) return Promise.reject(new Error('not configured'))
      return Promise.resolve(SITTING)
    })
    transport.apiSend.mockRejectedValue(new Error('grade offline'))
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ExamSittingStudio attemptId={7} />
      </QueryClientProvider>,
    )
    await screen.findByTestId('exam-oral-grading')
    fireEvent.click(screen.getByRole('button', { name: en['exam.oral.grading.save'] }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('That mark was not saved')
    expect(screen.getByTestId('exam-oral-mark').textContent).toContain('1 of 2')
    expect(transport.apiSend).toHaveBeenCalledWith(
      '/api/exam-attempts/7/oral',
      'POST',
      expect.objectContaining({ action: 'grade', cardId: 11 }),
    )
  })
})
