/**
 * The queue tab of the capture tools (spec 17.07 CST-007, 17.65 OFL-008).
 *
 * The console is mounted over a seeded outbox: three waiting rows render kind, size, time,
 * attempts and "No error"; Retry all drains them through the transport; Discard removes one and
 * says nothing was saved; a row parked at five attempts says why a retry will not help. There is
 * no way to invent a row by typing a URL - the demo form is gone.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const apiSend = vi.fn(
  async (_path: string, _method: string, _body?: unknown): Promise<unknown> => ({ ok: true }),
)

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { CaptureQueuePanel } from '@/components/capture/CaptureQueuePanel'

const OUTBOX_KEY = 'lh.capture.outbox.v1'

interface SeedRow {
  clientId: string
  accountId: string
  path: string
  body: unknown
  queuedAt: number
  tries: number
  state: 'waiting' | 'sending' | 'failed'
  lastReason?: string | null
}

function seed(rows: Partial<SeedRow>[]): void {
  const full = rows.map((over, i) => ({
    clientId: `c-${i}`,
    accountId: 'local',
    path: '/api/hud/capture',
    body: { text: `capture ${i}`, sourceUrl: '' },
    queuedAt: 1_700_000_000_000 + i * 1000,
    tries: 0,
    state: 'waiting' as const,
    ...over,
  }))
  window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(full))
}

function stored(): SeedRow[] {
  return JSON.parse(window.localStorage.getItem(OUTBOX_KEY) ?? '[]') as SeedRow[]
}

function consoleRows(): HTMLElement[] {
  return screen.queryAllByTestId('capture-console-row')
}

describe('the capture queue console over the real outbox', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    apiSend.mockClear()
    apiSend.mockImplementation(async () => ({ ok: true }))
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined })
  })

  it('renders three seeded rows with kind, size, time, attempts and "No error", and no form', async () => {
    seed([{}, {}, {}])
    render(<CaptureQueuePanel />)
    await waitFor(() => expect(consoleRows()).toHaveLength(3))
    for (const row of consoleRows()) {
      expect(row.textContent).toContain('capture')
      expect(row.textContent).toContain('KB')
      expect(row.textContent).toContain('0 attempts')
      expect(row.textContent).toContain('No error')
    }
    expect(screen.getByTestId('capture-console-counts').textContent).toBe(
      '3 waiting · 0 sending · 0 parked · 0 done',
    )
    expect(screen.queryByLabelText('Clip address')).toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('Retry all sends the waiting rows and the console goes empty', async () => {
    seed([{}, {}, {}])
    render(<CaptureQueuePanel />)
    await waitFor(() => expect(consoleRows()).toHaveLength(3))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Retry all' }))
    })
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(3))
    await waitFor(() =>
      expect(screen.getByText('Nothing is waiting. Every capture on this device was sent.')),
    )
    expect(stored()).toHaveLength(0)
  })

  it('a selected retry drains the queue', async () => {
    seed([{}, {}, {}])
    render(<CaptureQueuePanel />)
    await waitFor(() => expect(consoleRows()).toHaveLength(3))

    fireEvent.click(within(consoleRows()[0] as HTMLElement).getByRole('checkbox'))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Retry selected (1)' }))
    })
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(3))
    await waitFor(() => expect(consoleRows()).toHaveLength(0))
  })

  it('discard removes one row and says nothing was saved', async () => {
    seed([{}, {}, {}])
    render(<CaptureQueuePanel />)
    await waitFor(() => expect(consoleRows()).toHaveLength(3))
    const before = stored().map((r) => r.clientId)
    await act(async () => {
      fireEvent.click(
        within(consoleRows()[1] as HTMLElement).getByRole('button', { name: 'Discard' }),
      )
    })
    expect(screen.getByText('Discarded. Nothing was saved.')).toBeTruthy()
    await waitFor(() => expect(consoleRows()).toHaveLength(2))
    const after = stored().map((r) => r.clientId)
    expect(after).toEqual([before[0], before[2]])
  })

  it('a row parked at five attempts says why a retry will not help', async () => {
    seed([
      { state: 'failed', tries: 5, lastReason: 'offline_or_server_error' },
      { state: 'failed', tries: 1, lastReason: 'rejected' },
    ])
    render(<CaptureQueuePanel />)
    await waitFor(() => expect(consoleRows()).toHaveLength(2))
    expect(consoleRows()[0]?.textContent).toContain('Waiting for a connection')
    expect(consoleRows()[0]?.textContent).toContain('5 attempts')
    expect(consoleRows()[1]?.textContent).toContain('This needs a small edit')
    expect(consoleRows()[1]?.textContent).not.toContain('Waiting for')
    // `outboxCounts` reads every failed outbox row as parked, whatever the try count.
    expect(screen.getByTestId('capture-console-counts').textContent).toBe(
      '0 waiting · 0 sending · 2 parked · 0 done',
    )
  })
})
