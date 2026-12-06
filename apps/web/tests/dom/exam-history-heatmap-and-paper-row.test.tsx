/**
 * /exam-sim/history: the heatmap's relationship to the filter, the busy row, and the failed read.
 *
 * Three defects from the audit:
 *
 * 1. The read failure was a sentence with nothing to press.
 * 2. The kind filter reached the timeline and not the heatmap, so with a filter on, the map above
 *    and the list below disagreed and nothing said the map ignores the filter.
 * 3. One row's paper request disabled every row's button, and the pressed row kept its normal
 *    label, so the page showed a page-wide freeze with no sign which row was in flight.
 *
 * Mounted in Arabic, because a key shown raw and a wrong label both read as text in English.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/l8-platform-a11y'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/l8-platform-a11y.ar'

const apiGet = vi.fn(async (_path: string, _params?: unknown) => ({}) as Record<string, unknown>)

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
  apiSend: () => Promise.resolve({}),
}))
vi.mock('@/components/exam-profiles/ExamResumeBanner', () => ({ ExamResumeBanner: () => null }))

import { ExamHistoryStudio, ExamHistoryView } from '@/components/exam-profiles/ExamHistoryStudio'

const { t } = createTranslator('ar', { ar: laneAr, en: laneEn })

const heatmap = {
  cells: [{ day: '2026-12-04', count: 1, level: 2 }],
  table: [{ day: '2026-12-04', count: 1 }],
  levels: [1, 2, 3, 4],
  total: 1,
  examDays: [],
}

const data = {
  timeline: [
    {
      month: '2026-12',
      events: [
        { attemptId: 42, kind: 'submitted', day: '2026-12-04', fraction: 0.8 },
        { attemptId: 43, kind: 'submitted', day: '2026-12-05', fraction: 0.5 },
      ],
    },
  ],
  heatmap,
  count: 2,
}

function mountView(actions?: { onMakePaper: (id: number) => void; makingId: number | null }) {
  render(<ExamHistoryView data={data as never} t={t as never} locale="ar" actions={actions} />)
}

beforeEach(() => {
  apiGet.mockReset()
})

describe('the exam history', () => {
  it('says the map ignores the kind filter once a filter is on', () => {
    mountView()
    expect(screen.queryByTestId('exam-heatmap-kind-note')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: laneAr['exam.history.kind.started'] }))

    expect(screen.getByTestId('exam-heatmap-kind-note').textContent).toContain(
      laneAr['exam.history.heatmapAllKinds'].slice(0, 20),
    )
  })

  it('marks the row that is making a paper, and greys only the others', () => {
    mountView({ onMakePaper: () => undefined, makingId: 42 })

    const busy = screen.getByTestId('exam-history-paper-42')
    const idle = screen.getByTestId('exam-history-paper-43')
    expect(busy.textContent).toContain(laneAr['exam.profiles.fromAttempt.pending'].slice(0, 5))
    expect((busy as HTMLButtonElement).disabled).toBe(false)
    expect((idle as HTMLButtonElement).disabled).toBe(true)
  })

  it('offers a retry when the history did not load', async () => {
    let failHistory = true
    apiGet.mockImplementation(async (path: string) => {
      if (path.includes('profiles')) return { profiles: [] }
      if (failHistory) {
        failHistory = false
        throw new Error('offline')
      }
      return { timeline: [], heatmap, count: 0 }
    })
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <ExamHistoryStudio />
      </QueryClientProvider>,
    )

    fireEvent.click(await screen.findByTestId('exam-history-retry'))

    await waitFor(() => expect(screen.queryByTestId('exam-history-retry')).toBeNull())
  })
})
