/** CAP-12: a failed share shows its reason, and Retry sends it once (SHR-010). */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const drain = vi.fn(async () => ({ sent: 1, retry: 0, failed: 0, skippedOtherAccount: 0 }))
let rows = [
  {
    clientId: 'c1',
    accountId: 'local',
    path: '/api/hud/capture',
    body: {},
    queuedAt: Date.now(),
    tries: 3,
    state: 'failed' as const,
  },
]
const put = vi.fn(async (row: (typeof rows)[number]) => {
  rows = [row]
})

vi.mock('../../src/lib/capture-session', () => ({
  // ShareStudio asks which session it is in; this test is an account session.
  offeredDecks: <T,>(_kind: string, decks: T[]) => decks,
  useSessionKind: () => 'account',
}))
vi.mock('../../src/lib/capture-outbox-store', () => ({
  OUTBOX_ACCOUNT: 'local',
  drainLocalOutbox: () => drain(),
  localOutboxStore: {
    list: async () => rows,
    put: (row: (typeof rows)[number]) => put(row),
    remove: async () => {},
    // The real store notifies its readers on every change; this fake keeps the surface it is used by.
    onChange: () => () => {},
    isHeld: () => false,
  },
}))
vi.mock('../../src/lib/share-handoff-idb', () => ({
  shareHandoffStore: {
    peek: async () => ({ items: [], dropped: 0 }),
    sizeBytes: async () => 0,
  },
}))
vi.mock('../../src/lib/transport', () => ({
  apiGet: async () => ({ decks: [] }),
  apiSend: async () => ({}),
}))

import { ShareStudio } from '../../src/components/capture/ShareStudio'

afterEach(cleanup)

describe('share studio failed item', () => {
  it('shows the reason and a Retry that sends once', async () => {
    render(<ShareStudio />)
    await screen.findByText(/A share failed: /)
    const retry = await screen.findByRole('button', { name: /Retry this share/ })
    fireEvent.click(retry)
    await waitFor(() => expect(drain).toHaveBeenCalledTimes(1))
    expect(put).toHaveBeenCalledWith(expect.objectContaining({ tries: 0, state: 'waiting' }))
  })
})
