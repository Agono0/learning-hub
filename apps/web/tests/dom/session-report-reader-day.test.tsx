/**
 * The session report's days are the reader's, not the device's (#2905).
 *
 * `localDay` shifted the instant by the device's offset and sliced the ISO string, so the day a
 * session was filed under was the device's day - and the offset was read at *now* and applied to a
 * past instant, which is wrong on the other side of a daylight change. The report now asks
 * `readerDayKey` for each session, which reads the reader's stored zone and day-start hour and asks
 * `Intl` for that instant's wall clock.
 *
 * The boundary below is 12:00 UTC on 5 December, which is 02:00 on 6 December in Kiritimati
 * (UTC+14): the reader's day is the 6th and the device's is the 5th. The assertion is the rendered
 * "Longest session" day, formatted by the same core helper the panel formats it with.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { formatDate } from '@learning-hub/core/i18n/format-dates'

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    apiGet: () =>
      Promise.resolve({
        sessions: [
          {
            id: 1,
            startedAt: '2026-12-05T12:00:00.000Z',
            endedAt: '2026-12-05T12:25:00.000Z',
            plannedMinutes: 25,
            actualMinutes: 25,
            completed: true,
            task: null,
          },
        ],
      }),
    apiSend: () => Promise.resolve({}),
  }
})

import { SessionReportPanel } from '../../src/components/focus/SessionReportPanel'

/** What the panel prints for a day key: `fmt.date(new Date(`${day}T00:00:00`))`. */
const dayLabel = (day: string) =>
  formatDate(new Date(`${day}T00:00:00`), 'en', { calendar: 'gregory' }, undefined)

function renderPanel(): string {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  render(
    <QueryClientProvider client={client}>
      <SessionReportPanel />
    </QueryClientProvider>,
  )
  return document.body.textContent ?? ''
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
  window.localStorage.setItem('calendar.day-start-hour', JSON.stringify(0))
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date('2026-12-05T12:00:00.000Z'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  window.localStorage.clear()
})

describe('the day the session report files a session under', () => {
  it("is the reader's day when the device is still on the day before", async () => {
    window.localStorage.setItem('calendar.timezone', JSON.stringify('Pacific/Kiritimati'))

    renderPanel()
    // The day sits inside a sentence ("<day>: 25 min"), so the match is a substring one; waiting
    // for it is also what waits for the read to land.
    await screen.findByText(dayLabel('2026-12-06'), { exact: false })

    const text = document.body.textContent ?? ''
    expect(text).toContain(dayLabel('2026-12-06'))
    expect(text).not.toContain(dayLabel('2026-12-05'))
  })

  it('is the same day when the reader is on UTC', async () => {
    window.localStorage.setItem('calendar.timezone', JSON.stringify('UTC'))

    renderPanel()
    await screen.findByText(dayLabel('2026-12-05'), { exact: false })

    expect(document.body.textContent ?? '').toContain(dayLabel('2026-12-05'))
  })
})
