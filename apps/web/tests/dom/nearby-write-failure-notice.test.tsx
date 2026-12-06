/**
 * A revoke the server never received is not a devices list that failed to load (#2894).
 *
 * `revoke` set the same `failed` flag the peers read uses, so the panel replaced the device list
 * with "Nearby devices did not load" and a retry that reloaded the list. The pairing was still live
 * and nothing on screen said so. A failed write now reports itself in the notice the panel already
 * has for that, and leaves the list in place.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// The catalog copy this asserts on, by value: importing the core barrel from a DOM test pulls the
// scheduler and every module the barrel re-exports into the transform.
const REVOKE = 'Revoke'
const REVOKE_CONFIRM = 'Revoke pairing'
const WRITE_FAILED = 'Check the connection and try again.'
const LOAD_FAILED = 'Nearby devices did not load'

const peer = {
  pairId: 'pair-1',
  label: 'Phone',
  active: true,
  lastSyncAt: null,
  syncMode: 'manual' as const,
  deviceId: 'device-1',
  createdAt: Date.now() - 86_400_000,
  lastSession: null,
}

const apiSend = vi.fn(async (_path: string, method: string) => {
  if (method === 'DELETE') throw new Error('offline')
  return {}
})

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
    apiGet: vi.fn(async () => ({
      session: null,
      sessions: [],
      activeSessions: [],
      peers: [peer],
      conflicts: [],
      matches: [],
      records: [],
      hosting: [],
      local: { totals: { tables: 0, rows: 0 } },
    })),
    apiSend: (...args: [string, string]) => apiSend(...args),
  }
})

import { NearbyPanel } from '../../src/components/NearbyPanel'

afterEach(() => {
  cleanup()
  apiSend.mockClear()
})

describe('a revoke that does not reach the server', () => {
  it('reports the write, not a devices list that failed to load', async () => {
    const user = userEvent.setup()
    render(<NearbyPanel />)

    const revoke = (await screen.findAllByRole('button', { name: REVOKE }))[0]
    await user.click(revoke)

    const confirm = await screen.findByRole('button', { name: REVOKE_CONFIRM })
    await user.click(confirm)

    expect(await screen.findByText(WRITE_FAILED)).toBeTruthy()
    expect(screen.queryByText(LOAD_FAILED)).toBeNull()
    expect(apiSend).toHaveBeenCalledWith(
      expect.stringContaining('/api/nearby/peers?pairId=pair-1'),
      'DELETE',
    )
  })
})
