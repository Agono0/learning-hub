/**
 * The teacher's exam board (spec 24.21 ARE-216, 24.26 ARE-248): tiles with their queue, the
 * refusal in words for a learner, and the per-question results of one exam.
 *
 * The slice's lane catalog is not registered until the section fold, so the translator here
 * merges it over the shared catalogs, the way the registered lane will read.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CATALOGS, createTranslator } from '@learning-hub/core/i18n'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/are-board'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/are-board.ar'

const apiGet = vi.fn(async (_path: string) => ({}) as Record<string, unknown>)

/**
 * The board isolates bidi-sensitive figures (`isolate`, U+2068 FSI / U+2069 PDI) so a percentage
 * does not reorder inside an Arabic sentence. That landed after this file was written and it is
 * deliberate, so these assertions read the words a person sees and drop the isolate marks instead
 * of pinning invisible code points.
 */
const shown = (text: string): string => text.replace(/[\u2068\u2069]/g, '')
const byText = (exact: string) => (_content: string, element: Element | null) =>
  shown(element?.textContent ?? '') === exact

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return { ...actual, apiGet: (...args: unknown[]) => apiGet(...(args as [string])) }
})
vi.mock('../../src/lib/use-app-translator', () => ({
  useAppTranslator: (locale?: string) =>
    createTranslator(locale ?? 'en', {
      ...CATALOGS,
      en: { ...CATALOGS.en, ...en },
      ar: { ...CATALOGS.ar, ...ar },
    }),
}))

import { HubApiError } from '../../src/lib/transport'
import { ExamBoardStudio } from '../../app/exam-sim/board/ExamBoardStudio'

const wrap = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ExamBoardStudio />
    </QueryClientProvider>,
  )

const board = {
  workspaceId: 'w',
  exams: [
    {
      profile: {
        id: 7,
        nameEn: 'Physics final',
        nameAr: 'فيزياء',
        language: 'en',
        archivedAt: null,
      },
      sittings: { total: 6, open: 1, closed: 5, ungraded: 2 },
      meanScore: 0.62,
      scoredSittings: 5,
      latestClosedAt: '2027-01-01T00:00:00.000Z',
    },
    {
      profile: { id: 8, nameEn: 'Chemistry', nameAr: 'كيمياء', language: 'en', archivedAt: null },
      sittings: { total: 0, open: 0, closed: 0, ungraded: 0 },
      meanScore: null,
      scoredSittings: 0,
      latestClosedAt: null,
    },
  ],
}

const items = {
  profile: { id: 7, nameEn: 'Physics final', nameAr: 'فيزياء', language: 'en' },
  analysis: {
    sittings: 5,
    drillsExcluded: 1,
    suppressed: false,
    questions: [
      {
        cardId: 1,
        sectionId: 'a',
        prompt: 'What is force?',
        asked: 5,
        answered: 4,
        skipped: 1,
        correct: 2,
        percentCorrect: 0.5,
        averageMs: 4000,
        options: [
          {
            optionIndex: 0,
            text: 'mass x acceleration',
            picks: 2,
            rate: 0.5,
            isKey: true,
            dead: false,
          },
          { optionIndex: 1, text: 'speed', picks: 2, rate: 0.5, isKey: false, dead: false },
          { optionIndex: 2, text: 'heat', picks: 0, rate: 0, isKey: false, dead: true },
        ],
        suppressed: false,
      },
    ],
  },
}

beforeEach(() => {
  cleanup()
  apiGet.mockReset()
})

describe('the exam board', () => {
  it('shows every exam with its sittings and says when the average is withheld', async () => {
    apiGet.mockResolvedValue(board)
    wrap()
    await waitFor(() => expect(screen.getByText('Physics final')).toBeTruthy())
    expect(screen.getByTestId('exam-board-open-7').textContent).toBe('1 sitting open')
    expect(screen.getByTestId('exam-board-ungraded-7').textContent).toBe('2 waiting for grading')
    expect(screen.getByText(byText('Class average 62%'))).toBeTruthy()
    expect(screen.getByText('No sittings yet')).toBeTruthy()
  })

  it('opens an exam to its per-question results, counts beside the percent', async () => {
    apiGet.mockImplementation(async (path: string) =>
      path.includes('profileId=7') ? items : board,
    )
    wrap()
    fireEvent.click(await screen.findByText('Physics final'))
    await waitFor(() => expect(screen.getByText('What is force?')).toBeTruthy())
    // The figure sits in a cell whose wrapper carries the same text, so presence is the claim:
    // the count and the percent are rendered together, in that order.
    expect(screen.getAllByText(byText('50% (2/4)')).length).toBeGreaterThan(0)
    expect(shown(screen.getByTestId('exam-items-options-1').textContent ?? '')).toContain(
      'heat: 0 (0%) · Nobody picked this',
    )
    expect(screen.getByTestId('exam-items-options-1').textContent).toContain('Key')
  })

  it('refuses a learner in words when the route answers capability_missing', async () => {
    apiGet.mockRejectedValue(new HubApiError(403, 'Not allowed', undefined, 'capability_missing'))
    wrap()
    await waitFor(() => expect(screen.getByText('Teachers only')).toBeTruthy())
    expect(screen.queryByTestId('exam-board')).toBeNull()
  })

  it('says a read failed rather than showing an empty board', async () => {
    apiGet.mockRejectedValue(new Error('offline'))
    wrap()
    await waitFor(() => expect(screen.getByText(en['exam.board.failed'])).toBeTruthy())
  })

  it('names the exam’s own read when only the per-question read fails', async () => {
    apiGet.mockImplementation(async (path: string) => {
      if (path.includes('profileId=7')) throw new Error('offline')
      return board
    })
    wrap()
    fireEvent.click(await screen.findByText('Physics final'))
    await waitFor(() => expect(screen.getByText(en['exam.items.failed'])).toBeTruthy())
    // The board read succeeded, so the board's own sentence is not the one on screen.
    expect(screen.queryByText(en['exam.board.failed'])).toBeNull()
  })

  it('marks the tile’s name as the control that opens the exam', async () => {
    apiGet.mockResolvedValue(board)
    wrap()
    const name = await screen.findByText('Physics final')
    const button = name.closest('button')
    expect(button).toBeTruthy()
    // A resting underline and an arrow, so the name reads as the action without a pointer over it.
    expect(button!.className).toContain('underline')
    expect(button!.className).not.toContain('hover:underline')
    expect(button!.querySelector('[data-testid="exam-board-open-arrow"]')).toBeTruthy()
  })

  it('names the exam’s own read when only the per-question read fails', async () => {
    apiGet.mockImplementation(async (path: string) => {
      if (path.includes('profileId=7')) throw new Error('offline')
      return board
    })
    wrap()
    fireEvent.click(await screen.findByText('Physics final'))
    await waitFor(() =>
      expect(screen.getByText("We couldn't read this exam's questions. Try again.")).toBeTruthy(),
    )
    // The board read succeeded, so the board's own sentence is not the one on screen.
    expect(screen.queryByText("We couldn't read the board. Try again.")).toBeNull()
  })

  it('marks the tile’s name as the control that opens the exam', async () => {
    apiGet.mockResolvedValue(board)
    wrap()
    const name = await screen.findByText('Physics final')
    const button = name.closest('button')
    expect(button).toBeTruthy()
    // A resting underline and an arrow, so the name reads as the action without a pointer over it.
    expect(button!.className).toContain('underline')
    expect(button!.className).not.toContain('hover:underline')
    expect(button!.querySelector('[data-testid="exam-board-open-arrow"]')).toBeTruthy()
  })
})
