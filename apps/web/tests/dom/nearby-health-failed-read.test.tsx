/**
 * The nearby sync-health read (#2894).
 *
 * `SyncHealthSection` reads `/api/nearby/session` and used to turn a rejection into `setRows([])`.
 * `[]` is also what a successful read with no rows returns, and that state is drawn with
 * `nearby.health.empty`, so a device that could not ask said its devices had never synced. A failed
 * read is now its own state: it says it failed and can be retried.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const server = vi.hoisted(() => ({ fail: true, reads: 0 }))

vi.mock('@/lib/transport', () => {
  class HubApiError extends Error {
    status: number
    code?: string
    constructor(status: number, message: string, _detail?: unknown, code?: string) {
      super(message)
      this.status = status
      this.code = code
    }
  }
  return {
    HubApiError,
    apiGet: async (url: string) => {
      if (url.startsWith('/api/nearby/session')) {
        server.reads += 1
        if (server.fail) throw new HubApiError(500, 'server said no')
        return {
          health: [
            {
              day: '2026-12-04',
              device: 'slot-1',
              sessions: 2,
              failed: 0,
              bytesIn: 10,
              bytesOut: 5,
              failuresByStage: { connect: 0, authenticate: 0, transfer: 0, merge: 0 },
            },
          ],
        }
      }
      return {}
    },
    apiSend: async () => ({}),
  }
})

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key, dir: 'ltr' }),
}))

import { SyncHealthSection } from '../../src/components/NearbyPanel'

const translate = (key: string) => key

beforeEach(() => {
  server.fail = true
  server.reads = 0
})
afterEach(cleanup)

describe('the nearby sync health section', () => {
  it('says the read failed instead of the empty sentence', async () => {
    render(<SyncHealthSection t={translate} />)
    await waitFor(() => expect(screen.getByTestId('localized-load-failure')).toBeTruthy())
    expect(screen.queryByText('nearby.health.empty')).toBeNull()
  })

  it('re-reads on retry and draws the rows it gets', async () => {
    render(<SyncHealthSection t={translate} />)
    await waitFor(() => expect(screen.getByTestId('localized-load-failure')).toBeTruthy())
    server.fail = false
    fireEvent.click(screen.getByRole('button', { name: 's4.failure.retry' }))
    await waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
    await waitFor(() => expect(document.querySelectorAll('li').length).toBe(1))
    expect(server.reads).toBe(2)
  })
})
