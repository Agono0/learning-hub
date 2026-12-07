/**
 * A timer that is not counting down does no per-second work.
 *
 * `GlobalTimerProvider` re-renders on a 1 Hz tick so a running countdown's digits move. It used to
 * schedule that tick from mount and never stop it, so every page in the app committed a render
 * twice a second forever - including pages where no block was running and the number on screen
 * could not change.
 *
 * The measure is React commits of the provider's subtree, not the interval's existence and not a
 * consumer's renders: the context value is memoized, so a consumer does not redraw on those ticks
 * and a test that counted consumer renders would pass with the defect still in place. Ten seconds
 * of a fake clock, one second per flush (a tick is its own macrotask, so each one commits; ten
 * seconds in a single `act` would batch them and measure React instead of the cadence).
 */
import React, { Profiler } from 'react'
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

/** Commits of the provider's subtree, which is what a 1 Hz tick costs a page. */
let commits = 0

function seedRunningTimer(minutes = 25) {
  const state = startFocus(idleTimerState(), { plannedMinutes: minutes }, new Date())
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
      <button type="button" onClick={timer.cancel}>
        cancel
      </button>
    </div>
  )
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Profiler id="focus-timer" onRender={() => (commits += 1)}>
        <GlobalTimerProvider>
          <Probe />
        </GlobalTimerProvider>
      </Profiler>
    </QueryClientProvider>,
  )
}

const timer = () => screen.getByTestId('timer').textContent

/** Let mount's rehydration and its one server read settle before counting commits. */
async function settled() {
  await act(async () => {})
}

/** Ten seconds of the fake clock, one second at a time. */
async function tenSeconds() {
  for (let second = 0; second < 10; second += 1) {
    await act(async () => {
      vi.advanceTimersByTime(1_000)
    })
  }
}

describe('a timer that is not counting down', () => {
  beforeEach(() => {
    window.localStorage.clear()
    commits = 0
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance', 'Date'] })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('an idle provider commits nothing over ten seconds', async () => {
    mount()
    await settled()
    expect(timer()).toBe('idle:0')
    const atRest = commits

    await tenSeconds()

    expect(commits).toBe(atRest)
    expect(timer()).toBe('idle:0')
  })

  it('an idle provider schedules no interval at all', async () => {
    const scheduled = vi.spyOn(globalThis, 'setInterval')
    mount()
    await settled()

    expect(scheduled.mock.calls.filter((call) => call[1] === 1000)).toHaveLength(0)
    scheduled.mockRestore()
  })

  it('a running block ticks once a second', async () => {
    seedRunningTimer()
    mount()
    await settled()
    expect(timer()).toBe('focusing:1500')
    const atRest = commits

    await tenSeconds()

    expect(commits).toBe(atRest + 10)
    expect(timer()).toBe('focusing:1490')
  })

  it('a paused block does not tick: its remaining time is frozen, not recomputed', async () => {
    seedRunningTimer()
    mount()
    await settled()
    fireEvent.click(screen.getByRole('button', { name: 'pause' }))
    expect(timer()).toBe('paused:1500')
    const atRest = commits

    await tenSeconds()

    expect(commits).toBe(atRest)
    expect(timer()).toBe('paused:1500')
  })

  it('the tick stops when the block does', async () => {
    seedRunningTimer()
    mount()
    await settled()
    fireEvent.click(screen.getByRole('button', { name: 'cancel' }))
    expect(timer()).toBe('idle:0')
    const atRest = commits

    await tenSeconds()

    expect(commits).toBe(atRest)
    expect(timer()).toBe('idle:0')
  })

  it('a resumed block ticks again', async () => {
    seedRunningTimer()
    mount()
    await settled()
    fireEvent.click(screen.getByRole('button', { name: 'pause' }))
    fireEvent.click(screen.getByRole('button', { name: 'resume' }))
    expect(timer()).toBe('focusing:1500')
    const atRest = commits

    await tenSeconds()

    expect(commits).toBe(atRest + 10)
    expect(timer()).toBe('focusing:1490')
  })
})
