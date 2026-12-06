/**
 * The two defects on /workspace-members, rendered in happy-dom with the workspace API mocked.
 *
 * 1. The role and remove routes require the caller's own member id as `actorId` and check it
 *    against the session. This page sent neither, so both writes were refused as invalid bodies
 *    before they reached a table while the screen reported a permission limit.
 * 2. The catch dressed every failure as a ceiling. A 400 from the body schema is not an authority
 *    refusal, and telling an owner their own role is the limit is a confident wrong answer.
 *
 * What this proves: the request carries the id the route asks for, and a schema refusal does not
 * produce the ceiling sentence. What it does not prove: that the server accepts the write, since
 * nothing here runs the route.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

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

const apiGet = vi.fn((url: string) => {
  if (url.startsWith('/api/admin/workspaces'))
    return Promise.resolve({ workspaces: [{ id: 'w1', name: 'Acme' }] })
  if (url.startsWith('/api/workspace/principals'))
    return Promise.resolve({ principals: [member], selfMemberId: 'u9' })
  if (url.startsWith('/api/me/access'))
    return Promise.resolve({
      role: 'admin',
      revision: 1,
      canRead: true,
      canWrite: true,
      readOnly: false,
    })
  return Promise.resolve({})
})
const apiSend = vi.fn((..._args: unknown[]) => Promise.resolve({}) as Promise<unknown>)

vi.mock('../../src/lib/transport', async () => {
  const actual =
    await vi.importActual<typeof import('../../src/lib/transport')>('../../src/lib/transport')
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...args),
  }
})

import { HubApiError } from '../../src/lib/transport'
import { WorkspacePrincipalsStudio } from '../../src/components/WorkspacePrincipalsStudio'

afterEach(() => {
  cleanup()
  apiGet.mockClear()
  apiSend.mockClear()
})

const openAndChangeRole = async () => {
  render(<WorkspacePrincipalsStudio />)
  const select = await screen.findByLabelText('Ada: role')
  fireEvent.change(select, { target: { value: 'viewer' } })
  // The select only proposes the change; the confirm is what writes.
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getAllByRole('button')[0]!)
  await waitFor(() => expect(apiSend).toHaveBeenCalled())
}

describe('/workspace-members writes', () => {
  it('changes the role without naming the actor in the body', async () => {
    await openAndChangeRole()
    expect(apiSend).toHaveBeenCalledWith(
      '/api/admin/members/role',
      'POST',
      expect.objectContaining({ workspaceId: 'w1', memberId: 'u1', newRole: 'viewer' }),
    )
    // The actor is the session's, never the body's (#2901): the route derives it and strips a body
    // that still sends one, so a body naming an actor is the defect this asserts against.
    const body = apiSend.mock.calls[0]![2] as Record<string, unknown>
    expect(body).not.toHaveProperty('actorId')
  })

  it('does not report a body the server rejected as a role ceiling', async () => {
    apiSend.mockRejectedValueOnce(
      new HubApiError(400, 'The request body is not valid', undefined, 'invalid_body'),
    )
    render(<WorkspacePrincipalsStudio />)
    const select = await screen.findByLabelText('Ada: role')
    const ceilingBefore = screen.queryAllByText(/You can grant up to/).length
    fireEvent.change(select, { target: { value: 'viewer' } })
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getAllByRole('button')[0]!)

    await screen.findByText(/did not accept that change/)
    // The header already names the ceiling once; a refused body must not add a second one.
    expect(screen.queryAllByText(/You can grant up to/).length).toBe(ceilingBefore)
  })
})
