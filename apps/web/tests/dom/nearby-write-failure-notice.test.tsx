/**
 * A refused rename or revoke says so where the person made it (#6118).
 *
 * Both handlers answered a refused write with the panel-wide failure card, whose sentence is
 * "Nearby devices did not load" and whose only action reloads the list. The list had loaded; what
 * failed was the write. The card also replaced the list, so the device being renamed disappeared and
 * the retry dropped the rename. The refusal now lands in the session notice the panel already uses
 * for a write that did not go through, and the list stays where it was.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTranslator } from '@learning-hub/core'

const t = createTranslator('en').t

const LABEL = 'Kitchen tablet'

/** Built per call, not at module scope: the transport mock runs before this file's body does. */
const peerRow = () => ({
  pairId: 'pair-1',
  deviceId: 'device-1',
  displayName: LABEL,
  alias: null,
  label: LABEL,
  active: true,
  pairedAt: 1_700_000_000_000,
  lastSyncAt: 1_700_000_000_000,
  lastSession: null,
  revokedAt: null,
  syncMode: 'manual' as const,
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

// The real module is kept: the panel reaches it for `isTauri` and friends. Only the two calls are
// stubbed, and the reads succeed while the writes are refused - which is the whole point of the case.
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async () => ({
      session: null,
      sessions: [],
      activeSessions: [],
      peers: [peerRow()],
      conflicts: [],
      matches: [],
      records: [],
      hosting: [],
      local: { totals: { tables: 0, rows: 0 } },
    })),
    apiSend: vi.fn(async (_path: string, method: string) => {
      if (method === 'PATCH' || method === 'DELETE') {
        throw new HubApiError(500, 'the device write did not go through')
      }
      return {}
    }),
  }
})

import { HubApiError } from '../../src/lib/transport'
import { NearbyPanel } from '../../src/components/NearbyPanel'

afterEach(cleanup)

const failureCard = () => screen.queryAllByText(t('nearby.error.title'))
const refusal = () => screen.queryAllByText(t('nearby.session.error'))

describe('a refused device write', () => {
  it('reports a refused rename without replacing the list', async () => {
    const user = userEvent.setup()
    render(<NearbyPanel />)
    await waitFor(() => expect(screen.getByText(LABEL)).toBeTruthy())

    await user.click(screen.getByRole('button', { name: t('nearby.devices.rename') }))
    const field = await screen.findByLabelText(t('nearby.devices.rename.label'))
    await user.type(field, 'Studio tablet')
    await user.click(screen.getByRole('button', { name: t('nearby.devices.rename.save') }))

    await waitFor(() => expect(refusal().length).toBeGreaterThan(0))
    // The list is still the list: the device is on screen and the panel did not claim it failed.
    expect(screen.getByText(LABEL)).toBeTruthy()
    expect(failureCard()).toHaveLength(0)
  })

  it('reports a refused revoke without replacing the list', async () => {
    const user = userEvent.setup()
    render(<NearbyPanel />)
    await waitFor(() => expect(screen.getByText(LABEL)).toBeTruthy())

    await user.click(screen.getByRole('button', { name: t('nearby.devices.revoke') }))
    await user.click(await screen.findByRole('button', { name: t('nearby.devices.revoke.confirm') }))

    await waitFor(() => expect(refusal().length).toBeGreaterThan(0))
    expect(screen.getByText(LABEL)).toBeTruthy()
    expect(failureCard()).toHaveLength(0)
  })
})
