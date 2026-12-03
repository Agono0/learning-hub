/**
 * What a person is told when a focus session ends while the server is unreachable.
 *
 * PWS-004 rule 6's carve-out has two conditions, and this file is the proof of the second one:
 * the settlement is kept, and the screen says so instead of claiming the session was saved.
 * The module tests prove `settleFocusSession` returns 'queued'; they cannot prove anybody sees
 * it. This renders the real `GlobalTimerProvider`, seeds the persisted timer with a session
 * that has already ended, makes the server unreachable, and reads the toast text.
 *
 * Remove either `kept` branch in `apps/web/src/lib/use-global-timer.tsx` and one of these fails.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { idleTimerState, serializeTimerState, startFocus } from '@learning-hub/core/focus-timer'

const net = vi.hoisted(() => ({ reachable: false }))
const toast = vi.hoisted(() => vi.fn())

vi.mock('@/ui', () => ({ useToast: () => ({ toast }) }))

vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.reject(new TypeError('Failed to fetch')),
  apiSend: () =>
    net.reachable ? Promise.resolve({}) : Promise.reject(new TypeError('Failed to fetch')),
  isTimeoutError: () => false,
  HubApiError: class HubApiError extends Error {},
}))

vi.mock('@/platform/permissions', () => ({
  deliverLocalNotification: () => Promise.resolve(),
}))

// The DOM config transforms JSX with the classic runtime, so a source module that writes JSX
// without importing React resolves `React` from the global. Next compiles it with the automatic
// runtime, which is why the module itself does not carry the import.
;(globalThis as unknown as { React: typeof React }).React = React

import { GlobalTimerProvider, useGlobalTimer } from '../../src/lib/use-global-timer'

const TIMER_KEY = 'lh-focus-timer-state'
const QUEUE_KEY = 'lh.offline-queue.v1'
const SESSION_ID = 7

/** A persisted timer whose focus block ended (or is still running) with a server session. */
function seedTimer(phase: 'ended' | 'running') {
  const minutesAgo = phase === 'ended' ? 26 : 5
  const startedAt = new Date(Date.now() - minutesAgo * 60_000)
  const state = {
    ...startFocus(idleTimerState(), { plannedMinutes: 25 }, startedAt),
    serverSessionId: SESSION_ID,
  }
  window.localStorage.setItem(TIMER_KEY, JSON.stringify(serializeTimerState(state)))
}

function Probe() {
  const { cancel } = useGlobalTimer()
  return (
    <button type="button" onClick={() => cancel()}>
      stop
    </button>
  )
}

function renderProvider(children: React.ReactNode = <div />) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <GlobalTimerProvider>{children}</GlobalTimerProvider>
    </QueryClientProvider>,
  )
}

function lastToast(): { title?: string; description?: string; tone?: string } {
  const calls = toast.mock.calls
  return calls.length ? calls[calls.length - 1]![0] : {}
}

describe('the focus timer, when the server is not reachable', () => {
  beforeEach(() => {
    net.reachable = false
    toast.mockReset()
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('says a finished session is saved on this device, and keeps the write', async () => {
    seedTimer('ended')
    renderProvider()

    await waitFor(() => expect(toast).toHaveBeenCalled())
    expect(lastToast().title).toBe('Focus session saved on this device')
    expect(lastToast().description).toBe('It will sync when the connection is back.')

    const queue: unknown = JSON.parse(window.localStorage.getItem(QUEUE_KEY) ?? '[]')
    const entries = Array.isArray(queue) ? queue : []
    expect(entries).toHaveLength(1)
    expect(entries[0].path).toBe(`/api/focus/${SESSION_ID}`)
    expect(entries[0].method).toBe('PATCH')
  })

  it('says the session is complete when the server did take it', async () => {
    net.reachable = true
    seedTimer('ended')
    renderProvider()

    await waitFor(() => expect(toast).toHaveBeenCalled())
    expect(lastToast().title).toBe('Focus session complete')

    const raw = window.localStorage.getItem(QUEUE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    const entries = Array.isArray(parsed) ? parsed : []
    expect(entries).toHaveLength(0)
  })

  it('says stopped time is saved on this device when a session is stopped offline', async () => {
    seedTimer('running')
    renderProvider(<Probe />)

    fireEvent.click(screen.getByRole('button', { name: 'stop' }))

    await waitFor(() => expect(toast).toHaveBeenCalled())
    expect(lastToast().title).toBe('Stopped time saved on this device')
    expect(lastToast().description).toBe('It will sync when the connection is back.')
  })
})
