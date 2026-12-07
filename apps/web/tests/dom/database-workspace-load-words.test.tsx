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
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

afterEach(() => {
  cleanup()
  apiGet.mockReset()
})

const SERVER = s4En['s4.el.failure.recovery.server']!

/**
 * The failure line is the shared `<LoadFailure>` (#3953), which splits it into a title that names
 * what did not load and a recovery line from the classification. The two are separate elements, so
 * the sentence is asserted in its parts rather than as one joined string.
 */
describe('database workspace load failures', () => {
  it('names a failed workspace list as a load', async () => {
    apiGet.mockRejectedValue(failure(500))
    render(<DatabaseWorkspace />)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain("Couldn't load your workspaces.")
    expect(alert.textContent).toContain(SERVER)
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
      expect(text).toContain("Couldn't load your databases.")
      expect(text).toContain(SERVER)
      expect(text).not.toContain("Couldn't save")
      expect(text).not.toContain('SQLITE')
    })
  })
})
