/**
 * A failed decks read is not "no decks" (#2575, #3055).
 *
 * The start sheet of the exam profiles page lists the decks to sit from, and Start and Download
 * stay disabled until one is picked. On main the decks read was never checked for failure, so a
 * failed read left an empty sheet with both buttons dead and no message or retry. A failed read now
 * renders the localized load failure with a retry; an account with no decks still gets its own
 * warning. This is a render test against a stubbed transport; no browser and no Arabic render run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

import { ExamProfilesStudio } from '../../src/components/exam-profiles/ExamProfilesStudio'

const profile = {
  id: 7,
  version: 1,
  origin: 'user',
  presetId: null,
  archivedAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  nameEn: 'Midterm paper',
  nameAr: 'ورقة منتصف الفصل',
  regionTag: 'any',
  language: 'en',
  sourceNote: '',
  config: {
    timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
    scoring: {
      pointsPerQuestion: 1,
      negativeFraction: 0,
      partialCredit: 'none',
      sectionWeights: null,
      passFraction: null,
      bands: [],
    },
    sections: [
      {
        id: 'section-1',
        nameEn: 'Section 1',
        nameAr: 'القسم 1',
        count: 10,
        minutes: null,
        mix: [{ type: 'mcq', weight: 1 }],
        lockOnLeave: false,
      },
    ],
  },
  references: { sittings: 0, packs: 0 },
  deletable: true,
}

const decks = { current: 'fail' as 'fail' | 'none' | 'one' }

beforeEach(() => {
  window.localStorage.clear()
  stub.get.mockReset()
  stub.get.mockImplementation((url: string) => {
    if (url.startsWith('/api/exam-profiles')) {
      return Promise.resolve({ profiles: [profile], presets: [], disclaimerKey: 'x' })
    }
    if (url === '/api/decks') {
      if (decks.current === 'fail') return Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
      return Promise.resolve({ decks: decks.current === 'none' ? [] : [{ id: 1, name: 'Anatomy' }] })
    }
    return Promise.resolve({})
  })
})
afterEach(cleanup)

async function openStartSheet() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ExamProfilesStudio />
    </QueryClientProvider>,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'exam.profiles.start' }))
}

describe('ExamProfilesStudio start sheet: the decks read failed versus no decks', () => {
  it('says the decks did not load, never "no decks", and never shows the server text', async () => {
    decks.current = 'fail'
    await openStartSheet()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText('exam.sitting.noDecks')).toBeNull()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })

  it('still warns "no decks" for an account that really has none', async () => {
    decks.current = 'none'
    await openStartSheet()

    expect(await screen.findByText('exam.sitting.noDecks')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('retries the read and then offers the decks', async () => {
    decks.current = 'fail'
    await openStartSheet()
    await screen.findByTestId('localized-load-failure')

    decks.current = 'one'
    fireEvent.click(screen.getByRole('button', { name: 's4.failure.retry' }))

    expect(await screen.findByLabelText('Anatomy')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
