/**
 * A study session that is still open on the server is picked back up (#2519, sections 13 and 19).
 *
 * The page used to hold the timer and the session id in component state while the server held the
 * row, so a refresh left the row open with no timer on screen and offered the start form again: one
 * orphan per refresh, and minutes nobody could get back. These tests mount the page with a transport
 * that returns an open session and check what it does with it.
 *
 * The cap is the other half. An elapsed seed is only believable for one interval plus one break;
 * past that the page must not fast-forward, because the day's total would then carry work nobody
 * did. `resumeStudyTimer` is the pure part and is tested directly.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  DEFAULT_BREAK_SETTINGS,
  resumeCapMs,
  resumeStudyTimer,
} from '@learning-hub/core/session-timer/breaks'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/settings-store')>()
  return { ...actual, useStoredSetting: () => 'en' }
})
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
  }
})
;(globalThis as unknown as { React: typeof React }).React = React

import StudyTimerPage from '../../app/study-session/timer/page'

const MIN = 60_000

function rowAgo(ms: number) {
  return {
    id: 'sess-open',
    startedAt: new Date(Date.now() - ms).toISOString(),
    endedAt: null,
    minutes: 0,
    corrected: false,
  }
}

function mount() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <StudyTimerPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.send.mockResolvedValue({ session: { id: 'sess-new' } })
})

afterEach(cleanup)

describe('resumeStudyTimer', () => {
  it('caps the seed at one work interval plus one break', () => {
    expect(resumeCapMs(DEFAULT_BREAK_SETTINGS)).toBe((25 + 5) * MIN)
    expect(resumeCapMs({ workMinutes: 50, breakMinutes: 10 })).toBe(60 * MIN)
  })

  it('continues inside the work interval with that much work counted', () => {
    const seed = resumeStudyTimer(DEFAULT_BREAK_SETTINGS, 5 * MIN)
    expect(seed.resumable).toBe(true)
    expect(seed.state?.phase).toBe('work')
    expect(seed.state?.workMs).toBe(5 * MIN)
    expect(seed.state?.phaseMs).toBe(5 * MIN)
    expect(seed.state?.intervalCount).toBe(0)
  })

  it('counts the interval once and continues in its break when the interval ran out', () => {
    const seed = resumeStudyTimer(DEFAULT_BREAK_SETTINGS, 27 * MIN)
    expect(seed.resumable).toBe(true)
    expect(seed.state?.phase).toBe('break')
    expect(seed.state?.intervalCount).toBe(1)
    expect(seed.state?.workMs).toBe(25 * MIN)
    expect(seed.state?.phaseMs).toBe(2 * MIN)
    expect(seed.state?.longBreak).toBe(false)
  })

  it('refuses to seed past the cap instead of crediting hours nobody studied', () => {
    const seed = resumeStudyTimer(DEFAULT_BREAK_SETTINGS, 3 * 24 * 60 * MIN)
    expect(seed.resumable).toBe(false)
    expect(seed.state).toBeNull()
  })

  it('treats a clock that runs backwards as no elapsed time', () => {
    const seed = resumeStudyTimer(DEFAULT_BREAK_SETTINGS, -5000)
    expect(seed.elapsedMs).toBe(0)
    expect(seed.state?.workMs).toBe(0)
  })
})

describe('/study-session/timer on mount', () => {
  it('resumes a session opened five minutes ago instead of offering a second start', async () => {
    stub.get.mockResolvedValue({
      sessions: [rowAgo(5 * MIN)],
      totalMinutes: 0,
      correctedMinutes: 0,
    })
    mount()
    await waitFor(() => expect(screen.getByTestId('timer-bar')).toBeTruthy())
    expect(screen.getByText('20:00')).toBeTruthy()
    expect(screen.queryByText('l6.studyTimer.start')).toBeNull()
    // Nothing was started on the server: the existing row was adopted.
    expect(stub.send).not.toHaveBeenCalled()
  })

  it('shows a session that has been open for days as still open, with both honest verbs', async () => {
    stub.get.mockResolvedValue({
      sessions: [rowAgo(3 * 24 * 60 * MIN)],
      totalMinutes: 0,
      correctedMinutes: 0,
    })
    mount()
    await waitFor(() => expect(screen.getByTestId('open-session')).toBeTruthy())
    expect(screen.queryByTestId('timer-bar')).toBeNull()
    expect(screen.queryByText('l6.studyTimer.start')).toBeNull()
    expect(screen.getByText('l6.studyTimer.stillOpen.title')).toBeTruthy()
    expect(screen.getByText('l6.studyTimer.stillOpen.end')).toBeTruthy()
    expect(screen.getByText('l6.studyTimer.stillOpen.fresh')).toBeTruthy()
  })

  it('ends an over-cap session with no tracked minutes', async () => {
    stub.get.mockResolvedValue({
      sessions: [rowAgo(3 * 24 * 60 * MIN)],
      totalMinutes: 0,
      correctedMinutes: 0,
    })
    mount()
    await waitFor(() => expect(screen.getByTestId('open-session')).toBeTruthy())
    fireEvent.click(screen.getByText('l6.studyTimer.stillOpen.end'))
    await waitFor(() => expect(stub.send).toHaveBeenCalled())
    expect(stub.send).toHaveBeenCalledWith('/api/study-sessions/sess-open/end', 'POST', {
      workMinutes: 0,
      cardsDone: 0,
      intervalCount: 0,
    })
  })

  it('starts a fresh session after closing the stale one', async () => {
    stub.get.mockResolvedValue({
      sessions: [rowAgo(3 * 24 * 60 * MIN)],
      totalMinutes: 0,
      correctedMinutes: 0,
    })
    mount()
    await waitFor(() => expect(screen.getByTestId('open-session')).toBeTruthy())
    fireEvent.click(screen.getByText('l6.studyTimer.stillOpen.fresh'))
    await waitFor(() => expect(stub.send).toHaveBeenCalledTimes(2))
    expect(stub.send.mock.calls[0][0]).toBe('/api/study-sessions/sess-open/end')
    expect(stub.send.mock.calls[1][0]).toBe('/api/study-sessions')
  })

  it('looks a week back for an open session, not only at today', async () => {
    stub.get.mockResolvedValue({ sessions: [], totalMinutes: 0, correctedMinutes: 0 })
    mount()
    await waitFor(() => expect(stub.get).toHaveBeenCalled())
    const froms = stub.get.mock.calls.map((c) => {
      const url = new URL(String(c[0]), 'http://harness')
      return new Date(String(url.searchParams.get('from'))).getTime()
    })
    const oldest = Math.min(...froms)
    expect(Date.now() - oldest).toBeGreaterThan(6 * 24 * 60 * MIN)
  })

  it('shows the start form when nothing is open', async () => {
    stub.get.mockResolvedValue({ sessions: [], totalMinutes: 0, correctedMinutes: 0 })
    mount()
    await waitFor(() => expect(screen.getByText('l6.studyTimer.start')).toBeTruthy())
    expect(screen.queryByTestId('timer-bar')).toBeNull()
    expect(screen.queryByTestId('open-session')).toBeNull()
  })
})
