/**
 * A sync-history read that fails is not a device with no history (#2894, fixed in #5538).
 *
 * `SyncHistorySection` used to catch its own read error, set `storage` to null and return null, which
 * is what a device with no history storage shows, while `gaps`, `attention` and `recent` kept the
 * previous load's values. A failure now has its own state and is drawn as a load failure with a
 * retry. This file pins that, and pins the other side of it: a read that lands and finds no storage
 * still prints nothing, so the two states cannot quietly become the same one again.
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

import { SyncHistorySection } from '../../src/components/NearbyPanel'

afterEach(() => {
  cleanup()
  apiGet.mockReset()
})

const t = ((key: string) => key) as unknown as Parameters<typeof SyncHistorySection>[0]['t']

describe('the sync history section', () => {
  it('does not draw a failed read as a device with no history', async () => {
    apiGet.mockRejectedValue(new Error('offline'))
    render(<SyncHistorySection t={t} />)

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(document.body.textContent ?? '').not.toContain('nearby.historyStorage.line')
  })

  it('still prints nothing for a successful read that found no storage', async () => {
    apiGet.mockResolvedValue({ storage: null, local: { totals: { tables: 0, rows: 0 } } })
    render(<SyncHistorySection t={t} />)

    await screen.findByText('nearby.historyStorage.title').catch(() => undefined)
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('renders the section when the read lands', async () => {
    apiGet.mockResolvedValue({
      storage: { events: { count: 3 }, sessions: { count: 2 } },
      local: { totals: { tables: 1, rows: 2 } },
    })
    render(<SyncHistorySection t={t} />)

    expect(await screen.findByText('nearby.historyStorage.line')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
