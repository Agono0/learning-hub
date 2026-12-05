/**
 * A row in today's list that has not ended has no tracked minutes, so it must not print a number.
 *
 * The server stores an open session with `minutes: 0` because nothing has counted any yet, and the
 * list rendered `l6.studyTimer.minutes` for every row, so an open session read "0 min" - a
 * finished-looking figure for a session that had not finished. Main already picks the open session
 * back up in the panel above (timer/page.tsx:198-222, :273-303); this holds the list row to the same
 * truth.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as l6 } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'

// Expected words come from the lane catalog the surface loads, so the test asserts against the
// same source the code reads instead of a typed-out copy (check:surface-lanes reads t('...') calls).
const minutes = (n: number) => l6['l6.studyTimer.minutes'].replace('{n}', String(n))
const stillOpenRow = l6['l6.studyTimer.stillOpen.row']

const DAY = 86_400_000
const openRow = {
  id: 'open-1',
  startedAt: new Date(Date.now() - 3 * DAY).toISOString(),
  endedAt: null,
  minutes: 0,
  corrected: false,
}
const closedRow = {
  id: 'closed-1',
  startedAt: new Date(Date.now() - DAY).toISOString(),
  endedAt: new Date(Date.now() - DAY + 25 * 60_000).toISOString(),
  minutes: 25,
  corrected: false,
}

vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    // Both queries on the page (today's list, and the week-long open-session lookback) get the
    // same day: one open row and one finished row.
    apiGet: vi.fn(async () => ({
      sessions: [openRow, closedRow],
      totalMinutes: 25,
      correctedMinutes: 0,
    })),
    apiSend: vi.fn(async () => ({})),
  }
})

import TimerPage from '../../app/study-session/timer/page'

afterEach(() => cleanup())

describe("today's list", () => {
  it('says an open session is still open instead of printing its zero minutes', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <TimerPage />
      </QueryClientProvider>,
    )

    // The finished row still reports its minutes.
    expect(await screen.findByText(minutes(25))).toBeTruthy()
    // The open row's zero is nowhere in the list, and the row says what is true of it instead.
    expect(screen.queryByText(minutes(0))).toBeNull()
    expect(screen.getByText(stillOpenRow)).toBeTruthy()
  })
})
