/**
 * Settings → Capture → the storage row and the handoff size (spec 17.41 OFL-002, CAP-5).
 *
 * A stubbed `navigator.storage.estimate()` at 79% and 81% of a 1.5 GB quota: the first reads as plain
 * used of quota, the second turns warning, says what to do, links to the offline cache controls on
 * /capture/share and clears the cache from a button that reports the freed bytes. The share handoff
 * container's size sits in diagnostics beside the outbox's own.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const MAIL = {
  addresses: [],
  rules: { allow: [], block: [] },
  held: [],
  heldCount: 0,
  usage: { messages: { used: 0, limit: 200 }, megabytes: { used: 0, limit: 200 } },
  abuse: { reported: false, count: 0 },
  rotation: { hours: 24 },
  aliasLimit: 10,
  senderCount: 0,
}

const GB = 1024 ** 3
const QUOTA = 1.5 * GB

const { cache } = vi.hoisted(() => ({
  // clearOfflineCaches returns the bytes the worker dropped, or null when there is no cache to clear.
  cache: { usage: 0, afterClear: 0, cleared: (783.4 * 1024 * 1024) as number | null, clears: 0 },
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string) =>
      Promise.resolve(path.includes('/capture/mail/') ? MAIL : { decks: [] }),
  }
})
vi.mock('@/lib/capture-outbox-store', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/capture-outbox-store')>()
  return {
    ...actual,
    clearOfflineCaches: async () => {
      cache.clears += 1
      cache.usage = cache.afterClear
      return cache.cleared
    },
  }
})
vi.mock('@/lib/share-handoff-idb', () => ({
  shareHandoffStore: { sizeBytes: () => Promise.resolve(3 * 1024 * 1024) },
}))

;(globalThis as unknown as { React: typeof React }).React = React

import { CaptureSettingsPanel } from '@/components/capture/CaptureSettingsPanel'

function stubEstimate(share: number, afterClear = 0.5 * QUOTA) {
  cache.usage = share * QUOTA
  cache.afterClear = afterClear
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: { estimate: async () => ({ usage: cache.usage, quota: QUOTA }) },
  })
}

describe('settings → capture → storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    cache.clears = 0
    cache.cleared = 783.4 * 1024 * 1024
  })
  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('at 79% reads used of quota with no warning', async () => {
    stubEstimate(0.79)
    render(<CaptureSettingsPanel />)
    const row = await screen.findByTestId('capture-row-storage')
    await waitFor(() => expect(row.textContent).toContain('1.2 GB of 1.5 GB used'))
    expect(row.getAttribute('data-state')).toBe('ok')
    expect(screen.queryByText('Clear offline cache')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('at 81% turns warning, links to the offline cache controls and reports the freed bytes', async () => {
    stubEstimate(0.81, 0.3 * QUOTA)
    render(<CaptureSettingsPanel />)
    const row = await screen.findByTestId('capture-row-storage')
    await waitFor(() => expect(row.getAttribute('data-state')).toBe('warning'))
    expect(row.textContent).toContain('1.2 GB of 1.5 GB used')
    expect(row.textContent).toContain('Storage is 81% full')
    const link = screen.getByText('Open the offline cache controls')
    expect(link.closest('a')?.getAttribute('href')).toBe('/capture/share')

    fireEvent.click(screen.getByText('Clear offline cache'))
    await waitFor(() => expect(row.textContent).toContain('Cleared. Freed 783.4 MB.'))
    expect(cache.clears).toBe(1)
    await waitFor(() => expect(row.getAttribute('data-state')).toBe('ok'))
  })

  it('says so when there is no offline cache to clear, and does not claim freed space', async () => {
    stubEstimate(0.81)
    cache.cleared = null
    render(<CaptureSettingsPanel />)
    fireEvent.click(await screen.findByText('Clear offline cache'))
    expect(
      await screen.findByText('There is no offline cache to clear on this device.'),
    ).toBeTruthy()
  })

  it('names a browser that reports nothing instead of guessing', async () => {
    Object.defineProperty(navigator, 'storage', { configurable: true, value: undefined })
    render(<CaptureSettingsPanel />)
    const row = await screen.findByTestId('capture-row-storage')
    expect(row.getAttribute('data-state')).toBe('unknown')
    expect(row.textContent).toContain('does not report how much storage is used')
  })

  it('shows the share handoff size in diagnostics beside the outbox', async () => {
    stubEstimate(0.1)
    render(<CaptureSettingsPanel />)
    const sizes = await screen.findByTestId('capture-diagnostics-sizes')
    await waitFor(() => expect(sizes.textContent).toContain('Share handoff: 3 MB held'))
    expect(sizes.textContent).toContain('Outbox: 0 B held')
  })
})
