/**
 * A failed load on the databases screen says it could not load, never that a change did not save.
 * Only the two list loads are driven here (workspaces, then databases). The row query has the same
 * helper but needs a full database fixture, so it is covered by the UI spec in Release, not here.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const failure = (status: number) => Object.assign(new Error('SQLITE_BUSY at db.ts:41'), { status })
const apiGet = vi.fn()

vi.mock('@/lib/transport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/transport')>()),
  apiGet: (path: string) => apiGet(path),
}))

import { DatabaseWorkspace } from '@/components/databases/DatabaseWorkspace'

afterEach(() => {
  cleanup()
  apiGet.mockReset()
})

const SERVER = 'Wait a moment and try again. If it keeps failing, try again in a few minutes.'

describe('database workspace load failures', () => {
  it('names a failed workspace list as a load', async () => {
    apiGet.mockRejectedValue(failure(500))
    render(<DatabaseWorkspace />)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain(
      `Couldn't load your workspaces. Nothing was changed. ${SERVER}`,
    )
    expect(alert.textContent).not.toContain("Couldn't save")
    expect(alert.textContent).not.toContain('SQLITE')
  })

  it('names a failed database list as a load', async () => {
    apiGet.mockImplementation((path: string) =>
      path.startsWith('/api/workspaces')
        ? Promise.resolve({ workspaces: [{ id: 'w1', name: 'Main' }] })
        : Promise.reject(failure(500)),
    )
    render(<DatabaseWorkspace />)
    await waitFor(() => {
      const text = screen
        .queryAllByRole('alert')
        .map((a) => a.textContent)
        .join(' ')
      expect(text).toContain(`Couldn't load your databases. Nothing was changed. ${SERVER}`)
    })
  })
})
