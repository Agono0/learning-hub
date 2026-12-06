/**
 * The nearby polls stop while the tab is hidden.
 *
 * Both live lists polled on a 2000 ms interval with no visibility check, so a tab nobody was looking
 * at kept asking. The guard's whole point is the pair: a hidden tab makes no poll call, and the
 * first visible moment makes one. Both halves are here, because an assertion on the hidden half
 * alone passes on a component that never polls at all.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string) => ({
  session: null,
  sessions: [],
  activeSessions: [],
  peers: [],
  conflicts: [],
  matches: [],
  records: [],
  hosting: [],
  local: { totals: { tables: 0, rows: 0 } },
}))

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children?: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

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
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: vi.fn(async () => ({})),
  }
})

import { NearbyPanel } from '../../src/components/NearbyPanel'

let visibility: DocumentVisibilityState = 'visible'
Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility })

/** The held-stream poll. Its path is the one only that poll asks for. */
const pollCalls = () =>
  apiGet.mock.calls.filter(([path]) => String(path).includes('/api/nearby/events'))

afterEach(() => {
  cleanup()
  apiGet.mockClear()
  visibility = 'visible'
})

describe('polling a hidden tab', () => {
  it('makes no poll while hidden and polls on the first visible moment', async () => {
    visibility = 'hidden'
    render(<NearbyPanel />)

    // The panel's own reads are not gated: only the polls are.
    await waitFor(() => expect(apiGet).toHaveBeenCalled())
    expect(pollCalls()).toHaveLength(0)

    visibility = 'visible'
    document.dispatchEvent(new Event('visibilitychange'))
    await waitFor(() => expect(pollCalls().length).toBeGreaterThan(0))
  })
})
