/**
 * The kept cleaned source on the inbox (SNAP-1).
 *
 * What the panel must do: state the opt-in in words, show the countdown from the stored expiry, and
 * offer the delete-now action per snapshot. The assertions read the real English sentences from the
 * slice's catalog, so a key that drifts fails here rather than rendering a raw key to a person.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const apiGet = vi.fn(async (_path: string, _query?: unknown) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

// The panel's own lane is not aggregated into the app catalogs yet (that is a shared-file edit),
// so the mock resolves the merged English plus this slice's lane, keyed the way the screen asks.
vi.mock('@/lib/use-app-translator', async () => {
  const merged = await import('@learning-hub/core/i18n/catalogs/en')
  const lane = await import('@learning-hub/core/i18n/catalogs/lanes/s6l-billing-snapshot')
  const table: Record<string, string> = {
    ...(merged.en as Record<string, string>),
    ...lane.en,
  }
  // The real translator, so plural messages read the way the screen states them.
  const { createTranslator } = await import('@learning-hub/core/i18n')
  return { useAppTranslator: () => createTranslator('en', { en: table }) }
})

import {
  SnapshotRetentionPanel,
  formatBytes,
} from '../../src/components/conversion/SnapshotRetentionPanel'

const empty = {
  workspaceId: 'local',
  setting: { keepSource: false, updatedAt: '', updatedBy: null },
  defaultKeepSource: false,
  explainerKey: 's6l.snapshot.settingExplainer',
  retentionDays: 30,
  items: [],
  totalBytes: 0,
}

const withItems = {
  ...empty,
  setting: { keepSource: true, updatedAt: '2026-12-04T00:00:00.000Z', updatedBy: 'm-1' },
  items: [
    {
      captureId: 7,
      snapshotBytes: 2048,
      keptAt: '2026-12-04T00:00:00.000Z',
      expiresAt: '2027-01-03T00:00:00.000Z',
      daysLeft: 30,
    },
  ],
  totalBytes: 2048,
}

beforeEach(() => {
  apiSend.mockResolvedValue({ ok: true })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

/** The panel reads through react-query, so every mount carries its own client: no cache shared
 * between tests, and no retry that would hide a refusal behind a second request. */
const mount = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>,
  )

describe('the snapshot panel', () => {
  it('says what is stored, for how long, and that nothing is kept while it is off', async () => {
    apiGet.mockResolvedValue(empty)
    mount(<SnapshotRetentionPanel />)
    await waitFor(() => expect(screen.getByText('Off: nothing is kept.')).toBeTruthy())
    expect(screen.getByText('No cleaned source is kept on this device.')).toBeTruthy()
    expect(
      screen.getByText(/thirty days, so you can open the original or convert it again/),
    ).toBeTruthy()
  })

  it("announces the long state sentence outside the switch's narrow state column (S6-AG render fix)", async () => {
    apiGet.mockResolvedValue(withItems)
    mount(<SnapshotRetentionPanel />)
    await waitFor(() => expect(screen.getByTestId('snapshot-switch-state')).toBeTruthy())
    const line = screen.getByTestId('snapshot-switch-state')
    expect(line.textContent).toBe('On: the cleaned source is kept for thirty days.')
    expect(line.className).toContain('sr-only')
    expect(line.getAttribute('role')).toBe('status')
  })

  it('turns the opt-in on through the route', async () => {
    apiGet.mockResolvedValue(empty)
    mount(<SnapshotRetentionPanel />)
    await waitFor(() => expect(screen.getByRole('switch')).toBeTruthy())
    fireEvent.click(screen.getByRole('switch'))
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/snapshots', 'POST', {
        action: 'set-keep',
        keepSource: true,
      }),
    )
  })

  it('shows the days left and deletes one earlier', async () => {
    apiGet.mockResolvedValue(withItems)
    mount(<SnapshotRetentionPanel />)
    await waitFor(() => expect(screen.getByTestId('snapshot-7')).toBeTruthy())
    expect(screen.getByTestId('snapshot-7').textContent).toContain('Deleted in 30 days')
    expect(screen.getByTestId('snapshot-7').textContent).toContain('2 KB')
    fireEvent.click(screen.getByText('Delete it now'))
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/snapshots', 'POST', {
        action: 'delete',
        captureId: 7,
      }),
    )
  })

  it('formats a size without a six digit number', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB')
  })
})
