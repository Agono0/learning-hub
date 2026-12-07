/**
 * "Check again" on the data-integrity screen reads the scan again (#2949).
 *
 * The sweep in `apps/web/render-preview/sweep/live.cjs` listed this screen as one of sixty pages
 * where pressing a control changed nothing. A refetch is exactly the kind of control a sweep cannot
 * see: the response may be identical, so the pixels do not move even though the button works. This
 * test settles the question at the level the person cares about - does pressing it issue a second
 * read, and does the screen then show what the second read said.
 *
 * The stub answers the first read with seven problems and the second with two, so a screen that
 * never re-reads, or that re-reads and keeps the old numbers, fails here.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as diagnosticsEn } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

// The screen's own translator, answering from the lane catalog so the rendered words are the real
// sentences rather than keys.
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, vars?: Record<string, unknown>) => {
      const template = diagnosticsEn[key] ?? key
      if (!vars) return template
      return Object.entries(vars).reduce(
        (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
        template,
      )
    },
  }),
}))

import DataIntegrityPage from '../../app/diagnostics/data-integrity/page'

function report(problems: number, checkedAt: string) {
  return {
    checkedAt,
    limit: 500,
    summary: {
      problems,
      repairable: 0,
      reported: 0,
      bytes: 0,
      failing: 0,
      scanIncomplete: false,
    },
    report: { scanIncomplete: false, checks: [] },
  }
}

beforeEach(() => {
  window.localStorage.clear()
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get
    .mockResolvedValueOnce(report(7, '2026-12-07T09:00:00.000Z'))
    .mockResolvedValueOnce(report(2, '2026-12-07T09:05:00.000Z'))
})
afterEach(cleanup)

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <DataIntegrityPage />
    </QueryClientProvider>,
  )
}

describe('the data-integrity screen reads the scan again on request', () => {
  it('a second press reads again and shows the second count', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByText('7')).toBeTruthy())
    expect(stub.get).toHaveBeenCalledTimes(1)
    expect(stub.get).toHaveBeenCalledWith('/api/diagnostics/data-integrity')

    fireEvent.click(screen.getByTestId('data-integrity-recheck'))

    await waitFor(() => expect(stub.get).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getByText('2')).toBeTruthy())
    expect(screen.queryByText('7')).toBeNull()
  })
})
