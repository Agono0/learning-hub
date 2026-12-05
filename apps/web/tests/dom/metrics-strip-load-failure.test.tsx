/**
 * The impact-star strip must not answer a failed request with its empty invitation.
 *
 * The page's own comment says a failed load is not a quiet week, and the guard it wrote
 * covered only two of the three queries. When /api/tasks-metrics failed, the strip fell
 * through to "Rate a day below and the stars land here." - the same false empty state, one
 * section lower. This renders the page with that one endpoint refusing and checks that the
 * reader is told, and that the invitation is gone.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children?: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

// Keep the real module: pages reach it transitively for `ease` and friends, and a mock that
// replaces it whole leaves those imports undefined. Only the wrapper is flattened.
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})

vi.mock('@/components/metrics/FocusMetricsSection', () => ({
  FocusMetricsSection: () => null,
}))

vi.mock('@/components/tasks/EvaluationSheet', () => ({
  EvaluationSheet: () => null,
}))

vi.mock('@/components/tasks/ImpactStars', () => ({
  ImpactStars: () => null,
}))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async (path: string) => {
    if (path.startsWith('/api/tasks-metrics')) throw new Error('the strip query failed')
    if (path.startsWith('/api/tasks-time')) return { logs: [] }
    if (path.startsWith('/api/analytics')) return { heatmap: [] }
    return {}
  }),
}))

import MetricsPage from '../../app/metrics/page'

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MetricsPage />
    </QueryClientProvider>,
  )
}

describe('metrics strip load failure', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('tells the reader the strip failed instead of inviting them to rate a day', async () => {
    show()

    await waitFor(() => screen.getByRole('button', { name: 'Try again' }))
    expect(screen.queryByText(/Rate a day below and the stars land here/i)).toBeNull()
  })
})
