/**
 * `timer.adopt` replaces a running block, so it owes that block the same settlement a cancel does
 * (#5688). It used to drop the state with `cancelTimer` inside the updater and write nothing, which
 * left the replaced row open with no `actualMinutes`.
 *
 * The second half is the reason the fix is not a copy of the replacing start: `adopt` is also how
 * the timer takes over a session the server already created, so it can be handed the same session
 * it is already holding. Settling that row would end the block that is about to run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  idleTimerState,
  pauseTimer,
  serializeTimerState,
  startFocus,
  type FocusTimerState,
} from '@learning-hub/core/focus-timer'

const send = vi.hoisted(() => vi.fn())
const toast = vi.hoisted(() => vi.fn())

vi.mock('@/ui', () => ({ useToast: () => ({ toast }) }))
vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({ prefs: {}, deliveredToday: 0 }),
  apiSend: (...args: unknown[]) => send(...args),
  isTimeoutError: () => false,
  HubApiError: class HubApiError extends Error {},
}))
vi.mock('@/platform/permissions', () => ({
  deliverLocalNotification: () => Promise.resolve(),
}))

;(globalThis as unknown as { React: typeof React }).React = React

import { GlobalTimerProvider, useGlobalTimer } from '../../src/lib/use-global-timer'

const TIMER_KEY = 'lh-focus-timer-state'
const RUNNING = 7
const ADOPTED = 12

type Timer = ReturnType<typeof useGlobalTimer>

/** A block that started ten minutes ago with a server session, running or paused. */
function seedOpenBlock(phase: 'focusing' | 'paused') {
  const startedAt = new Date(Date.now() - 10 * 60_000)
  const running: FocusTimerState = {
    ...startFocus(idleTimerState(), { plannedMinutes: 25 }, startedAt),
    serverSessionId: RUNNING,
  }
  const state = phase === 'paused' ? pauseTimer(running, new Date()) : running
  window.localStorage.setItem(TIMER_KEY, JSON.stringify(serializeTimerState(state)))
}

function Probe({ seen }: { seen: { timer?: Timer } }) {
  seen.timer = useGlobalTimer()
  return null
}

const patches = (sessionId: number) =>
  send.mock.calls.filter(
    ([path, method]) => path === `/api/focus/${sessionId}` && method === 'PATCH',
  )

function mount() {
  const seen: { timer?: Timer } = {}
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <GlobalTimerProvider>
        <Probe seen={seen} />
      </GlobalTimerProvider>
    </QueryClientProvider>,
  )
  return seen
}

const adoptFrom = (sessionId: number) => ({
  sessionId,
  plannedMinutes: 25,
  startedAt: new Date().toISOString(),
})

beforeEach(() => {
  window.localStorage.clear()
  send.mockReset()
  send.mockResolvedValue({})
  toast.mockReset()
})
afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('timer.adopt and the block it replaces', () => {
  it('settles the running block it replaces, with the minutes sat through', async () => {
    seedOpenBlock('focusing')
    const seen = mount()

    await act(async () => {
      seen.timer?.adopt(adoptFrom(ADOPTED))
    })

    const settled = patches(RUNNING)
    expect(settled).toHaveLength(1)
    const body = settled[0]![2] as { completed: boolean; actualMinutes: number }
    expect(body.completed).toBe(false)
    expect(body.actualMinutes).toBeGreaterThanOrEqual(9)
    // The adopted session is the one the timer now holds, and nothing settled it.
    expect(seen.timer?.sessionId).toBe(ADOPTED)
    expect(patches(ADOPTED)).toHaveLength(0)
  })

  it('settles a paused block it replaces rather than overwriting it', async () => {
    seedOpenBlock('paused')
    const seen = mount()

    await act(async () => {
      seen.timer?.adopt(adoptFrom(ADOPTED))
    })

    expect(patches(RUNNING)).toHaveLength(1)
    expect(seen.timer?.sessionId).toBe(ADOPTED)
  })

  it('does not settle a session it is re-adopting', async () => {
    seedOpenBlock('focusing')
    const seen = mount()

    await act(async () => {
      seen.timer?.adopt(adoptFrom(RUNNING))
    })

    expect(patches(RUNNING)).toHaveLength(0)
    expect(seen.timer?.sessionId).toBe(RUNNING)
    expect(seen.timer?.focusing).toBe(true)
  })
})
