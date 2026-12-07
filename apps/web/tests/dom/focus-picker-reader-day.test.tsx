/**
 * The focus picker is told the reader's day, not UTC's (#2905).
 *
 * The page handed `FocusModePicker` `new Date().toISOString().slice(0, 10)`, which is the UTC day.
 * The picker plans the countdown strategy's remaining estimate against that key, so east of UTC,
 * after the reader's midnight, it read yesterday's day and a task finished "today" still counted
 * as unfinished. The boundary below is 12:00 UTC on 5 December, which is 02:00 on 6 December in
 * Kiritimati (UTC+14): the reader's day is the 6th and UTC's is the 5th.
 *
 * The assertion is on the prop the page passes, because the day key is the page's decision: the
 * picker's own arithmetic was already right for whatever key it was given.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ seen: [] as string[] }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  // Every read answers one shape the page can take: the allowlist preview reads
  // `data.allowlists.find(...)` and the history header reads `data.sessions.length`, so empty lists
  // rather than an empty object keep the mount clean.
  return {
    ...actual,
    apiGet: (path: string) =>
      Promise.resolve(
        // The detox wizard renders when its read says it is not done, and then reads `state`.
        path.startsWith('/api/onboarding/detox')
          ? { done: true, state: {}, steps: [] }
          : { allowlists: [], sessions: [] },
      ),
    apiSend: () => Promise.resolve({}),
  }
})

vi.mock('@/platform/pwa', () => ({
  requestFocusPresentation: () => Promise.resolve(),
  releaseFocusPresentation: () => {},
}))

vi.mock('@/ui', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, useToast: () => ({ toast: () => {} }) }
})

vi.mock('@/components/tasks/FocusModePicker', () => ({
  FocusModePicker: ({ today }: { today: string }) => {
    h.seen.push(today)
    return <div data-testid="focus-mode-picker" />
  },
}))

;(globalThis as unknown as { React: typeof React }).React = React

async function mountAndReadDay(): Promise<string[]> {
  const { GlobalTimerProvider } = await import('../../src/lib/use-global-timer')
  const page = await import('../../app/focus/page')
  const Page = page.default
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  render(
    <QueryClientProvider client={client}>
      <GlobalTimerProvider>
        <Page />
      </GlobalTimerProvider>
    </QueryClientProvider>,
  )
  await screen.findByTestId('focus-mode-picker')
  return h.seen
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('calendar.day-start-hour', JSON.stringify(0))
  // Fake clock for `Date`, real timers for the promises the mount settles, so the day cannot drift
  // into the next one while the page renders.
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-12-05T12:00:00.000Z'))
  h.seen.length = 0
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  window.localStorage.clear()
})

describe('the day the focus page hands the picker', () => {
  it("is the reader's day when UTC is still on the day before", async () => {
    window.localStorage.setItem('calendar.timezone', JSON.stringify('Pacific/Kiritimati'))
    const seen = await mountAndReadDay()
    expect(seen.length).toBeGreaterThan(0)
    for (const day of seen) expect(day).toBe('2026-12-06')
  })

  it('is the same day when the reader is on UTC', async () => {
    window.localStorage.setItem('calendar.timezone', JSON.stringify('UTC'))
    const seen = await mountAndReadDay()
    expect(seen.length).toBeGreaterThan(0)
    for (const day of seen) expect(day).toBe('2026-12-05')
  })
})
