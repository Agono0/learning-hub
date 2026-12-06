/**
 * The timer's `end` keeps settling a block exactly once, and its identity holds still while the
 * clock ticks.
 *
 * `settleSession` used to be a plain function in the hook body, rebuilt on every render, so the
 * `end` callback could not name it: its dependency list said `[queryClient, toast]` and carried a
 * comment explaining the omission. The fix makes the function stable - it reads its arguments and
 * module imports, nothing from the render - so `end` can list it. What must not change is what a
 * person gets: one settlement for one ended block, with the minutes that were actually sat through.
 * The identity check is the second half: a dependency that is rebuilt every render would make
 * `end` churn on every tick, which is the reason the omission was there.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { idleTimerState, serializeTimerState, startFocus } from '@learning-hub/core/focus-timer'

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
const SESSION_ID = 7

/** A block that started five minutes ago and is still running, with a server session. */
function seedRunningTimer() {
  const startedAt = new Date(Date.now() - 5 * 60_000)
  const state = {
    ...startFocus(idleTimerState(), { plannedMinutes: 25 }, startedAt),
    serverSessionId: SESSION_ID,
  }
  window.localStorage.setItem(TIMER_KEY, JSON.stringify(serializeTimerState(state)))
}

type Timer = ReturnType<typeof useGlobalTimer>

function Probe({ seen }: { seen: { end?: Timer['end'] } }) {
  const timer = useGlobalTimer()
  seen.end = timer.end
  return null
}

const settles = () =>
  send.mock.calls.filter(
    ([path, method]) => path === `/api/focus/${SESSION_ID}` && method === 'PATCH',
  )

beforeEach(() => {
  window.localStorage.clear()
  send.mockReset()
  send.mockResolvedValue({})
  toast.mockReset()
  seedRunningTimer()
})
afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('the focus timer', () => {
  it('settles an ended block once, and end keeps its identity across a tick', async () => {
    const seen: { end?: Timer['end'] } = {}
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <GlobalTimerProvider>
          <Probe seen={seen} />
        </GlobalTimerProvider>
      </QueryClientProvider>,
    )

    const first = seen.end
    expect(first).toBeTypeOf('function')

    // The provider re-renders on its own clock; `end` must not be a new function afterwards.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1200))
    })
    expect(seen.end).toBe(first)

    await act(async () => {
      await seen.end!()
    })

    expect(settles()).toHaveLength(1)
    const body = settles()[0]![2] as { completed?: boolean; actualMinutes?: number }
    expect(body.completed).toBe(false)
    expect(body.actualMinutes).toBeGreaterThanOrEqual(4)
    expect(body.actualMinutes).toBeLessThanOrEqual(6)
  })
})
