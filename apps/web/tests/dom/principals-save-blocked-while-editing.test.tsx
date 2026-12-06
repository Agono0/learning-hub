/**
 * PRM-102 rule 5 at the point of saving, on the members panel (spec 11).
 *
 * The panel holds an unsaved change exactly while one of its confirm dialogs is open. That value
 * used to be the constant `false` handed to the downgrade notice, so `blockSave` could never be
 * true: a person who had a role change staged when their own access narrowed kept the dialog open
 * over a write the server would refuse. This drives the real sequence: stage a role change, then
 * have the server report the narrowing, and check that the staged change is dropped and the reason
 * is on screen.
 *
 * Without the wiring this test fails: the dialog stays open and no sentence is shown.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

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

/** The actor is an admin until the server says otherwise, so a change can be staged first. */
let narrowed = false

const apiGet = vi.fn((url: string) => {
  if (url.startsWith('/api/admin/workspaces'))
    return Promise.resolve({ workspaces: [{ id: 'w1', name: 'Acme' }] })
  if (url.startsWith('/api/workspace/principals')) return Promise.resolve({ principals: [member] })
  if (url.startsWith('/api/me/access')) {
    return Promise.resolve(
      narrowed
        ? { role: 'viewer', revision: 2, canRead: true, canWrite: false, readOnly: true }
        : { role: 'admin', revision: 1, canRead: true, canWrite: true, readOnly: false },
    )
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
  narrowed = false
})

describe('the members panel when a change is staged as the actor is narrowed', () => {
  it('drops the staged change and says why instead of leaving the dialog over a refused save', async () => {
    render(<WorkspacePrincipalsStudio />)

    // Open as an admin and stage a role change: that opens the confirm dialog.
    const select = await screen.findByLabelText('Ada: role')
    fireEvent.change(select, { target: { value: 'viewer' } })
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeTruthy()

    // The server reports the actor's own narrowing while that dialog is still open.
    narrowed = true
    await act(async () => {
      window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT))
    })

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByText(/so this change was not saved/)).toBeTruthy()
    // The change was refused here rather than sent to be refused there.
    expect(apiSend).not.toHaveBeenCalled()
  })
})
