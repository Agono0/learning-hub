/**
 * A clock jump must not decide how long a block is (AMB-5300 rules 1 and 2, AMB-5303 rules 1,
 * 2 and 5).
 *
 * The block's length is minutes spent, not clock digits: a forward jump never shortens it and a
 * backward jump never lengthens it, and a pause that spans a jump resumes with the time it had.
 * These render the real `GlobalTimerProvider` with a seeded running block and move the wall clock
 * under it, which is the only way to see whether the timer reads the wall clock to decide the
 * block is over.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { idleTimerState, serializeTimerState, startFocus } from '@learning-hub/core/focus-timer'
import { GlobalTimerProvider, useGlobalTimer } from '../../src/lib/use-global-timer'

vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({}),
  apiSend: () => Promise.resolve({}),
  HubApiError: class extends Error {},
}))

vi.mock('@/platform/permissions', () => ({ deliverLocalNotification: () => Promise.resolve() }))

const TIMER_KEY = 'lh-focus-timer-state'

function seedRunningTimer(minutes = 25) {
  const state = { ...startFocus(idleTimerState(), { plannedMinutes: minutes }, new Date()) }
  window.localStorage.setItem(TIMER_KEY, JSON.stringify(serializeTimerState(state)))
}

function Probe() {
  const timer = useGlobalTimer()
  return (
    <div>
      <p data-testid="timer">{`${timer.state.phase}:${timer.remaining}`}</p>
      <button type="button" onClick={timer.pause}>
        pause
      </button>
      <button type="button" onClick={timer.resume}>
        resume
      </button>
    </div>
  )
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <GlobalTimerProvider>
        <Probe />
      </GlobalTimerProvider>
    </QueryClientProvider>,
  )
}

const timer = () => screen.getByTestId('timer').textContent

/** Ten real seconds pass while the wall clock moves by `jumpMs`. */
async function tenSecondsAcrossJump(jumpMs: number) {
  await act(async () => {
    vi.setSystemTime(Date.now() + jumpMs)
    vi.advanceTimersByTime(10_000)
  })
}

describe('a focus block across a clock change', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'Date'] })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('a forward jump of an hour does not end it: ten real seconds in, 24:50 is left', () => {
    seedRunningTimer()
    mount()
    expect(timer()).toBe('focusing:1500')
    return tenSecondsAcrossJump(3_600_000).then(() => {
      expect(timer()).toBe('focusing:1490')
    })
  })

  it('a backward jump of two hours does not lengthen it: ten real seconds in, 24:50 is left', () => {
    seedRunningTimer()
    mount()
    expect(timer()).toBe('focusing:1500')
    return tenSecondsAcrossJump(-7_200_000).then(() => {
      expect(timer()).toBe('focusing:1490')
    })
  })

  it('a pause that spans a jump resumes with the time it had', async () => {
    seedRunningTimer()
    mount()
    expect(timer()).toBe('focusing:1500')
    fireEvent.click(screen.getByRole('button', { name: 'pause' }))
    expect(timer()).toBe('paused:1500')
    await tenSecondsAcrossJump(3_600_000)
    expect(timer()).toBe('paused:1500')
    fireEvent.click(screen.getByRole('button', { name: 'resume' }))
    expect(timer()).toBe('focusing:1500')
    await act(async () => {
      vi.advanceTimersByTime(10_000)
    })
    expect(timer()).toBe('focusing:1490')
  })
})
