/**
 * The finish-day close happens once, on the reader's day (#2593).
 *
 * Two things here that a source-level assertion cannot see. First, the day the button offers is the
 * reader's calendar day, not the UTC date of the instant: the clock is pinned to 01:30 in Cairo,
 * which is still the previous day in UTC, so a UTC `toISOString()` slice would offer the wrong day.
 * Second, once the day is closed the close is not offered again, so a second click cannot re-run the
 * archive pass for a day already filed.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { CalendarPrefs } from '@learning-hub/core'

const h = vi.hoisted(() => ({
  posts: [] as Array<{ url: string; method: string; body: unknown }>,
}))

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url.startsWith('/api/tasks?')) return Promise.resolve({ tasks: [] })
    if (url === '/api/tasks-tags') return Promise.resolve({ tags: [] })
    return Promise.resolve({})
  },
  apiSend: (url: string, method: string, body: unknown) => {
    h.posts.push({ url, method, body })
    return Promise.resolve({
      day: '2026-12-05',
      zone: 'Africa/Cairo',
      completedThatDay: [],
      trackedMs: 0,
      stillOpenForDay: [],
      archive: { archived: [], promoted: [], restored: [] },
    })
  },
  HubApiError: class extends Error {},
}))

vi.mock('@/lib/use-calendar-prefs', () => ({
  useCalendarPrefs: () => ({ zone: 'Africa/Cairo' }) as unknown as CalendarPrefs,
}))

vi.mock('@/components/tasks/PlanTomorrow', () => ({ PlanTomorrow: () => null }))

import FinishDayPage from '../../app/tasks/finish-day/page'

function renderPage(): void {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <FinishDayPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  h.posts.length = 0
  vi.useRealTimers()
})

describe('/tasks/finish-day — the close', () => {
  it("offers the reader's day, then stops offering it once closed", async () => {
    // 01:30 on 5 December in Cairo; 4 December in UTC.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-04T23:30:00.000Z'))
    renderPage()

    const closeButtons = await screen.findAllByRole('button', { name: /Close 2026-12-05/ })
    expect(closeButtons.length).toBeGreaterThan(0)
    await userEvent.click(closeButtons[0]!)

    expect(await screen.findByText(/Day closed/)).toBeTruthy()
    expect(h.posts).toHaveLength(1)
    expect(h.posts[0]).toMatchObject({
      url: '/api/tasks-finish-day',
      method: 'POST',
      body: { day: '2026-12-05', zone: 'Africa/Cairo' },
    })
    // Closed is closed: the button is gone, so the same day cannot be closed twice.
    expect(screen.queryAllByRole('button', { name: /Close 2026-12-05/ })).toHaveLength(0)
  })
})
