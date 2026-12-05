/**
 * The two writes the members panel could not finish (#2901).
 *
 * The panel posted a role change and a removal without the actor id both routes required, so every
 * one of them was a 400 and the panel reported it as a permission answer. The actor now comes from
 * the session, so the body carries none, and this test pins that: a body that names an actor is the
 * bug coming back. It also pins the removal branch, because transfer is the only branch the removal
 * path implements, and the seat cap, which the panel used to print as a constant five.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core'

const t = createTranslator('en').t

const members = [
  {
    id: 'u1',
    email: 'ada@example.test',
    displayName: 'Ada',
    handle: null,
    role: 'editor',
    state: 'active',
    canRead: true,
    selectable: true,
    countsAsSeat: true,
  },
  {
    id: 'u2',
    email: 'bob@example.test',
    displayName: 'Bob',
    handle: null,
    role: 'viewer',
    state: 'active',
    canRead: true,
    selectable: true,
    countsAsSeat: true,
  },
]

const apiGet = vi.fn((url: string) => {
  if (url.startsWith('/api/admin/workspaces'))
    return Promise.resolve({ workspaces: [{ id: 'w1', name: 'Acme' }] })
  if (url.startsWith('/api/workspace/principals')) return Promise.resolve({ principals: members })
  if (url.startsWith('/api/billing/summary'))
    return Promise.resolve({ seats: { used: 2, limit: 25 } })
  if (url.startsWith('/api/me/access'))
    return Promise.resolve({ role: 'admin', revision: 1, canRead: true, canWrite: true, readOnly: false })
  return Promise.resolve({})
})
const apiSend = vi.fn((_path: string, _method: string, _body?: unknown) => Promise.resolve({}))

vi.mock('../../src/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
  apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
}))

import { WorkspacePrincipalsStudio } from '../../src/components/WorkspacePrincipalsStudio'

afterEach(() => {
  cleanup()
  apiGet.mockClear()
  apiSend.mockClear()
})

describe('the members panel writes', () => {
  it('confirms a role change and sends it without an actor in the body', async () => {
    render(<WorkspacePrincipalsStudio />)

    const select = await screen.findByLabelText('Ada: role')
    fireEvent.change(select, { target: { value: 'viewer' } })

    // Nothing is written until the change is confirmed.
    expect(apiSend).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: t('principals.role.confirm.ok') }))

    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/admin/members/role', 'POST', {
        workspaceId: 'w1',
        memberId: 'u1',
        newRole: 'viewer',
      }),
    )
    expect(JSON.stringify(apiSend.mock.calls)).not.toContain('actorId')
    expect(await screen.findByText(t('principals.role.saved', { role: 'viewer' }))).toBeTruthy()
  })

  it('removes a member on the transfer branch and sends no actor', async () => {
    render(<WorkspacePrincipalsStudio />)
    await screen.findByLabelText('Ada: role')

    const bob = document.querySelector('[data-principal-id="u2"]') as HTMLElement
    fireEvent.click(within(bob).getByText(t('principals.action.remove')))

    fireEvent.change(screen.getByLabelText(t('principals.remove.target')), {
      target: { value: 'u1' },
    })
    fireEvent.click(screen.getByRole('button', { name: t('principals.remove.confirm') }))

    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/admin/members/remove', 'POST', {
        workspaceId: 'w1',
        memberId: 'u2',
        branch: 'transfer',
        transferRecipientId: 'u1',
      }),
    )
    expect(JSON.stringify(apiSend.mock.calls)).not.toContain('actorId')
  })

  it('explains a last-owner refusal in the reader language', async () => {
    apiSend.mockRejectedValueOnce(
      Object.assign(new Error('this is the last owner; transfer ownership first'), {
        status: 400,
        code: 'last_owner',
      }),
    )
    render(<WorkspacePrincipalsStudio />)
    await screen.findByLabelText('Ada: role')

    const bob = document.querySelector('[data-principal-id="u2"]') as HTMLElement
    fireEvent.click(within(bob).getByText(t('principals.action.suspend')))

    // The server's sentence is English; the panel says it in the reader's language instead.
    expect(await screen.findByText(t('principals.refused.lastOwner'))).toBeTruthy()
    expect(screen.queryByText(t('principals.state.failed'))).toBeNull()
  })

  it('prints the plan cap instead of a constant', async () => {
    render(<WorkspacePrincipalsStudio />)
    await waitFor(() => expect(screen.getByText(new RegExp(t('principals.usage', { used: 2, cap: 25 })))).toBeTruthy())
  })

  it('says who can manage members rather than offering a retry when the workspace list is refused', async () => {
    apiGet.mockImplementationOnce(() =>
      Promise.reject(Object.assign(new Error('refused'), { status: 403, code: 'actor_not_owner' })),
    )
    render(<WorkspacePrincipalsStudio />)
    expect(await screen.findByText(t('principals.refused.ownerOnly'))).toBeTruthy()
  })
})
