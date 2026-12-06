/**
 * A sync-health read that fails is not a device that never synced.
 *
 * `SyncHealthSection` caught its own read error and set the rows to `[]`, which is exactly what a
 * successful read with no rows returns, so the panel printed "no exchanges yet" for a request that
 * never landed. The two states are now separate: a failure shows the load-failure panel with a
 * retry, and only a successful empty read prints the empty sentence.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const apiGet = vi.fn()
vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiSend: vi.fn(),
  HubApiError: class HubApiError extends Error {},
}))

import { SyncHealthSection } from '../../src/components/NearbyPanel'

afterEach(() => {
  cleanup()
  apiGet.mockReset()
})

const t = ((key: string) => key) as unknown as Parameters<typeof SyncHealthSection>[0]['t']

describe('the sync health section', () => {
  it('does not call a failed read an empty history', async () => {
    apiGet.mockRejectedValue(new Error('offline'))
    render(<SyncHealthSection t={t} />)

    await screen.findByRole('alert').catch(() => undefined)

    expect(document.body.textContent ?? '').not.toContain('nearby.health.empty')
  })

  it('still prints the empty sentence for a successful read with no rows', async () => {
    apiGet.mockResolvedValue({ health: [] })
    render(<SyncHealthSection t={t} />)

    expect(await screen.findByText('nearby.health.empty')).toBeTruthy()
  })
})
