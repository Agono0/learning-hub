/**
 * The streak card must not vanish when its own query fails.
 *
 * FocusMetricsSection runs two queries against the metrics API. The LoadFailure guard
 * covered only the focus query (`focus.isError`), and the streak card rendered only under
 * `streak.data`, so a refused /api/metrics/streak removed the card with no notice and no
 * retry: a reader with a broken streak query and a working focus query saw totals and a
 * chart, and simply no streak, which reads as "you have no streak" rather than "we could
 * not reach the server". This renders the section with that one endpoint refusing and
 * checks that the reader is told and offered the retry.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async (path: string) => {
      if (path.startsWith('/api/metrics/streak')) throw new Error('the streak route is unreachable')
      if (path.startsWith('/api/metrics/focus'))
        return {
          range: 7,
          totals: { todayMinutes: 0, weekMinutes: 0, monthMinutes: 0 },
          series: [],
          comparison: null,
          bestHours: [],
        }
      return {}
    }),
  }
})

import { FocusMetricsSection } from '@/components/metrics/FocusMetricsSection'

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <FocusMetricsSection />
    </QueryClientProvider>,
  )
}

describe('focus metrics streak load failure', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('tells the reader the streak failed instead of dropping the card', async () => {
    show()

    await waitFor(() => screen.getByRole('button', { name: 'Try again' }))
    expect(screen.queryByText(/day streak/i)).toBeNull()
  })
})
