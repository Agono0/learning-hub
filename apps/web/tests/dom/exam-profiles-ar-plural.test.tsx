/**
 * The question-count line in Arabic, where `exam.profiles.questions` is an ICU plural.
 *
 * Not a crash today: the studio hands the selector `range.max`. The guard is for the day the call
 * site starts passing a pre-formatted string, or the message grows a block an English render never
 * enters.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n/index'

const ar = createTranslator('ar')

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/exam-profiles',
}))

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'ar', dir: 'rtl', t: ar.t }),
}))

const profile = {
  id: 'p1',
  nameEn: 'Mock paper',
  nameAr: 'نموذج تجريبي',
  regionTag: 'any',
  deletable: true,
  archived: false,
  config: {
    timing: { totalMinutes: 60 },
    scoring: {},
    sections: [{ id: 's1', kind: 'mcq', count: 5 }],
  },
}

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async (path: string) =>
    path.startsWith('/api/exam-profiles') ? { profiles: [profile] } : { decks: [] },
  ),
  apiSend: vi.fn(async () => ({})),
}))

import { ExamProfilesStudio } from '../../src/components/exam-profiles/ExamProfilesStudio'

const strip = (text: string) => text.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

afterEach(() => cleanup())

describe('the exam profile question count in Arabic', () => {
  it('writes the question count through the plural block', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <ExamProfilesStudio />
      </QueryClientProvider>,
    )
    const nodes = await screen.findAllByText(/Mock paper|نموذج تجريبي/)
    const line = strip(nodes[0]!.parentElement?.textContent ?? '')
    expect(line).toContain(strip(ar.t('exam.profiles.questions', { count: 5, min: '' })))
  })
})
