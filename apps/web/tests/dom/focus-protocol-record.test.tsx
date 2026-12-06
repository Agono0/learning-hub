/**
 * #2311: the ticks a person sets on /focus have to reach the start request. The page hands them to
 * the one timer, so this drives the timer's own start with a ticked set and reads the POST body.
 *
 * Before the fix `timerStartConfigSchema` dropped the unknown `protocol` key, so the request went
 * out without it and the session row could not say what was true at the start.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const net = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('@/lib/transport', () => ({ apiGet: net.apiGet, apiSend: net.apiSend }))
vi.mock('@/lib/audio-graph', () => ({
  getSharedAudioContext: vi.fn(),
  getMasterGain: vi.fn(async () => ({})),
}))
vi.mock('@/platform/permissions', () => ({ deliverLocalNotification: vi.fn(async () => true) }))

const { GlobalTimerProvider, useGlobalTimer } = await import('../../src/lib/use-global-timer')

const TICKS = {
  phone_away: true,
  notifications_off: false,
  grayscale: false,
  water: true,
  one_task: true,
}

function Probe() {
  const timer = useGlobalTimer()
  return (
    <button type="button" onClick={() => void timer.start({ plannedMinutes: 25, protocol: TICKS })}>
      start
    </button>
  )
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  net.apiGet.mockReset()
  net.apiSend.mockReset()
})

describe('#2311 the phone protocol rides the start request', () => {
  it('posts the ticked set with the session it creates', async () => {
    net.apiGet.mockResolvedValue({ running: null })
    net.apiSend.mockResolvedValue({ session: { id: 7 } })
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={qc}>
        <GlobalTimerProvider>
          <Probe />
        </GlobalTimerProvider>
      </QueryClientProvider>,
    )

    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(net.apiSend).toHaveBeenCalled())

    const call = net.apiSend.mock.calls.find((c) => c[0] === '/api/focus')
    expect(call).toBeTruthy()
    expect(call![1]).toBe('POST')
    expect((call![2] as { protocol?: Record<string, boolean> }).protocol).toEqual(TICKS)
  })
})
