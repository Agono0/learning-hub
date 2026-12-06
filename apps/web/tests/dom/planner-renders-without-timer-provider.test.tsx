/**
 * The planner renders where nothing provides the global timer.
 *
 * The page reads the timer to know whether a focus block is running, so the night guard does not
 * interrupt one. Reading it used to require the app-level `GlobalTimerProvider`: with none mounted
 * the hook threw and the route rendered nothing. A page mounted outside `Providers` - a render
 * harness, a story, a route added later - has a true answer available, that no session is running,
 * so it renders with the timer idle instead of failing.
 *
 * This file does not mock the timer module on purpose. The other planner test mocks both hooks; this
 * one mounts the real hook with no provider above it, which is the case that used to throw.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'

const t = createTranslator('en').t

vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({}),
  apiSend: () => Promise.resolve({}),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/planner',
  useSearchParams: () => new URLSearchParams(''),
}))

import PlannerPage from '../../app/planner/page'

beforeEach(() => {
  window.localStorage.clear()
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(2026, 5, 1, 23, 45, 0))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('the planner with no timer provider mounted', () => {
  it('renders the page instead of throwing', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <PlannerPage />
      </QueryClientProvider>,
    )
    // The header is the page's own content, not the guard's: it proves the route mounted.
    expect(await screen.findByText(t('pln.page.title'))).toBeTruthy()
  })
})
