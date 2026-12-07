/**
 * A refused rename or revoke is not a device list that failed to load (#6118).
 *
 * Both catches called `setFailed(true)`, which is the panel-wide read-failure state: the devices
 * were replaced by "Nearby devices did not load" and a retry that reloads the list. The list was
 * fine and still current, the pairing was still live, and the action the person took was dropped
 * without a word. Both now report through the notice the panel already uses for a session-level
 * refusal, and the list stays where it was.
 *
 * The assertions are the catalog's own sentences, taken from the translator rather than retyped,
 * because the whole point of the change is what the person reads.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTranslator } from '@learning-hub/core'

const t = createTranslator('en').t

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

const peer = {
  pairId: 'pair-1',
  deviceId: 'device-1',
  displayName: 'Pixel 8',
  alias: null,
  label: 'Pixel 8',
  active: true,
  pairedAt: Date.now() - 60_000,
  lastSyncAt: null,
  revokedAt: null,
  syncMode: 'manual',
}

// The real module is kept: the panel reaches it for `isTauri` and friends. Only the two calls are
// stubbed, and a PATCH or a DELETE is the server refusing the write.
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
    apiSend: vi.fn(async (_path: string, method: string) => {
      if (method === 'PATCH' || method === 'DELETE') {
        throw new actual.HubApiError(500, 'the server refused the write')
      }
      return {}
    }),
  }
})

import { NearbyPanel } from '../../src/components/NearbyPanel'

afterEach(cleanup)

describe('a refused write in the nearby panel', () => {
  it('reports a refused rename as a rename, and keeps the list on screen', async () => {
    const user = userEvent.setup()
    render(<NearbyPanel />)
    expect(await screen.findByText('Pixel 8')).toBeTruthy()

    await user.click(await screen.findByRole('button', { name: t('nearby.devices.rename') }))
    const field = await screen.findByLabelText(t('nearby.devices.rename.label'))
    await user.clear(field)
    await user.type(field, 'Kitchen tablet')
    await user.click(screen.getByRole('button', { name: t('nearby.devices.rename.save') }))

    expect(await screen.findByText(t('nearby.rename.error'))).toBeTruthy()
    expect(screen.queryByText(t('nearby.error.title'))).toBeNull()
    expect(screen.getByText('Pixel 8')).toBeTruthy()
  })

  it('reports a refused revoke as a revoke, and keeps the pairing on screen', async () => {
    const user = userEvent.setup()
    render(<NearbyPanel />)
    expect(await screen.findByText('Pixel 8')).toBeTruthy()

    await user.click(await screen.findByRole('button', { name: t('nearby.devices.revoke') }))
    await user.click(await screen.findByRole('button', { name: t('nearby.devices.revoke.confirm') }))

    expect(await screen.findByText(t('nearby.revoke.error'))).toBeTruthy()
    expect(screen.queryByText(t('nearby.error.title'))).toBeNull()
    expect(screen.getByText('Pixel 8')).toBeTruthy()
  })
})
