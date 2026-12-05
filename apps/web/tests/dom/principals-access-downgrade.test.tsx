/**
 * PRM-102 rules 3 and 5 on the members panel (spec 11), rendered in happy-dom with the workspace
 * API mocked.
 *
 * What this proves, and what it does not: the panel re-reads the actor's own access on the server's
 * `workspace.access.changed` event, so a role change reaches a tab that is already open without a
 * reload; the sentence names the role it changed to; and the controls that would write are gone
 * rather than left there to be refused one click at a time. It is a DOM render, not a browser
 * screenshot: nothing here checks layout or styling.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'

const member = {
  id: 'u1',
  email: 'ada@example.test',
  displayName: 'Ada',
  handle: null,
  role: 'editor',
  state: 'active',
  canRead: true,
  selectable: true,
  countsAsSeat: true,
}

/**
 * Two answers, in order: the panel opens while the actor is an admin, then the same tab is told the
 * actor is a viewer. Everything after the first read gets the viewer answer.
 */
const answers = [
  { role: 'admin', revision: 1, canRead: true, canWrite: true, readOnly: false },
  { role: 'viewer', revision: 2, canRead: true, canWrite: false, readOnly: true },
]
let reads = 0

const apiGet = vi.fn((url: string) => {
  if (url.startsWith('/api/admin/workspaces'))
    return Promise.resolve({ workspaces: [{ id: 'w1', name: 'Acme' }] })
  if (url.startsWith('/api/workspace/principals')) return Promise.resolve({ principals: [member] })
  if (url.startsWith('/api/me/access')) {
    const answer = answers[Math.min(reads, answers.length - 1)]
    reads += 1
    return Promise.resolve(answer)
  }
  return Promise.resolve({})
})
const apiSend = vi.fn((_path: string, _method: string, _body?: unknown) => Promise.resolve({}))

vi.mock('../../src/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
  apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
}))

import { WorkspacePrincipalsStudio } from '../../src/components/WorkspacePrincipalsStudio'
import { ACCESS_CHANGED_EVENT } from '../../src/lib/use-access'

afterEach(() => {
  cleanup()
  apiGet.mockClear()
  apiSend.mockClear()
  reads = 0
})

describe('the members panel when the actor is narrowed', () => {
  it('re-reads on the server event, names the new role and turns the controls off', async () => {
    render(<WorkspacePrincipalsStudio />)

    // Open as an admin: the role select is there to use.
    const select = await screen.findByLabelText('Ada: role')
    expect(select).toBeTruthy()

    // The server says this person's access moved. Rule 3: the event is the nudge to re-read.
    await act(async () => {
      window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT))
    })

    await waitFor(() => expect(screen.queryByLabelText('Ada: role')).toBeNull())
    expect(screen.getByText(/Your role changed to viewer/)).toBeTruthy()
    // Nothing was written to find this out: the panel asked, the server answered.
    expect(apiSend).not.toHaveBeenCalled()
    // It read the access route again rather than trusting the answer it already had.
    expect(reads).toBeGreaterThan(1)
  })
})
