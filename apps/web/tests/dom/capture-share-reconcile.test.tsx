/**
 * `/capture/share` after a gap (CAP-6, spec 17.08 CRL-008): the outbox was seeded with rows queued
 * two days ago, one of them for a destination that no longer exists. The drain sends them all, the
 * deleted-destination row goes out for the inbox, and one line above the outbox gives the counts.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn(async (path: string) =>
  path.includes('organize/folders')
    ? ({ root: [{ path: 'bio', children: [] }], unfiled: 0 } as Record<string, unknown>)
    : ({ decks: [] } as Record<string, unknown>),
)
const apiSend = vi.fn(async (_p: string, _m: string, _b?: unknown) => ({ ok: true }))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...a: unknown[]) => apiGet(...(a as [string])),
    apiSend: (...a: unknown[]) => apiSend(...(a as [string, string, unknown])),
  }
})

import CaptureSharePage from '../../app/capture/share/page'

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000

function seed(rows: { id: string; text: string; destinationId?: string }[]) {
  const now = Date.now()
  window.localStorage.setItem(
    'lh.capture.outbox.v1',
    JSON.stringify(
      rows.map((r, i) => ({
        clientId: r.id,
        accountId: 'local',
        path: '/api/hud/capture',
        body: { text: r.text, destinationId: r.destinationId },
        queuedAt: now - TWO_DAYS + i * 60 * 60 * 1000,
        tries: 0,
        state: 'waiting',
      })),
    ),
  )
}

describe('/capture/share - reconnect after a gap', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    window.history.replaceState({}, '', '/capture/share')
    apiSend.mockClear()
    apiSend.mockImplementation(async () => ({ ok: true }))
    Object.defineProperty(window, 'indexedDB', { configurable: true, value: undefined })
  })

  it('shows one summary line and sends a deleted-destination row to the inbox', async () => {
    seed([
      { id: 'a', text: 'first', destinationId: 'bio' },
      { id: 'b', text: 'second', destinationId: 'gone/folder' },
      { id: 'c', text: 'third' },
    ])
    render(<CaptureSharePage />)
    const line = await waitFor(() => screen.getByTestId('reconcile-summary'))
    expect(line.textContent).toContain('3 sent, 0 waiting, 0 failed, 0 merged')
    expect(line.textContent).toContain('The destination was deleted, so this went to your inbox.')
    expect(screen.getAllByTestId('reconcile-summary')).toHaveLength(1)
    const bodies = apiSend.mock.calls.map((c) => c[2] as { text: string; destinationId?: string })
    expect(bodies.find((b) => b.text === 'second')?.destinationId).toBe('inbox')
    expect(bodies.find((b) => b.text === 'first')?.destinationId).toBe('bio')
  })

  it('shows no summary when the queue is fresh', async () => {
    window.localStorage.setItem(
      'lh.capture.outbox.v1',
      JSON.stringify([
        {
          clientId: 'n',
          accountId: 'local',
          path: '/api/hud/capture',
          body: { text: 'new' },
          queuedAt: Date.now() - 1000,
          tries: 0,
          state: 'waiting',
        },
      ]),
    )
    render(<CaptureSharePage />)
    await waitFor(() => expect(apiSend).toHaveBeenCalled())
    expect(screen.queryByTestId('reconcile-summary')).toBeNull()
  })
})
