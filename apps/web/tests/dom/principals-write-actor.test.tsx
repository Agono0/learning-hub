/**
 * The two defects on /workspace-members, rendered in happy-dom with the workspace API mocked.
 *
 * 1. The role and remove routes used to require the caller's own member id as `actorId` in the body,
 *    and this page had no way to know it: it sent `selfMemberId ?? ''`, an empty string the schema
 *    refused, so neither write reached a table while the screen reported a permission limit. The
 *    routes now take the acting member from the session and this page sends no actor id at all.
 *    The first assertion below used to require that id and now requires its absence: a body field
 *    the client has to fill in is one the client can fill in wrongly.
 * 2. The catch dressed every failure as a ceiling. A 400 from the body schema is not an authority
 *    refusal, and telling an owner their own role is the limit is a confident wrong answer.
 *
 * What this proves: the write goes out with no actor id in the body, and a schema refusal does not
 * produce the ceiling sentence. What it does not prove: that the server accepts the write, since
 * nothing here runs the route.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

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
  await waitFor(() => expect(apiSend).toHaveBeenCalled())
}

describe('/workspace-members writes', () => {
  it('sends the write without an actor id: the route takes the acting member from the session', async () => {
    await openAndChangeRole()
    expect(apiSend).toHaveBeenCalledWith(
      '/api/admin/members/role',
      'POST',
      expect.objectContaining({ memberId: 'u1', newRole: 'viewer' }),
    )
    const sent = apiSend.mock.calls[0]![2] as Record<string, unknown>
    expect(sent).not.toHaveProperty('actorId')
  })

  it('does not report a body the server rejected as a role ceiling', async () => {
    apiSend.mockRejectedValueOnce(
      new HubApiError(400, 'The request body is not valid', undefined, 'invalid_body'),
    )
    render(<WorkspacePrincipalsStudio />)
    const select = await screen.findByLabelText('Ada: role')
    const ceilingBefore = screen.queryAllByText(/You can grant up to/).length
    fireEvent.change(select, { target: { value: 'viewer' } })

    await screen.findByText(/did not accept that change/)
    // The header already names the ceiling once; a refused body must not add a second one.
    expect(screen.queryAllByText(/You can grant up to/).length).toBe(ceilingBefore)
  })
})
