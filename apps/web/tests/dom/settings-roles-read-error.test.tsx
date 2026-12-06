/**
 * The custom roles screen when the roles read fails (spec 15.09 / ADX-002).
 *
 * The defect: `loadRoles` set the list to empty on a failed read, so the section fell through to
 * the empty state and told the reader "No custom roles yet" about a workspace whose roles it had
 * never seen. An error has to read as an error, offer the retry, and keep the create form away
 * from a list nobody could read.
 *
 * What this proves: the failure is distinguishable from an empty workspace, the retry re-reads and
 * the list appears when it succeeds, and the create action is disabled while the read is failed.
 * What it does not prove: any styling. This is a DOM render, not a screenshot.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const roleRow = {
  id: 'r1',
  name: 'Reviewer',
  baseRole: 'viewer',
  capabilities: [],
  createdAt: '2026-01-01T00:00:00.000Z',
}

let rolesFail = true
const apiGet = vi.fn((url: string) => {
  if (url.startsWith('/api/admin/workspaces'))
    return Promise.resolve({ workspaces: [{ id: 'w1', name: 'Acme' }] })
  if (url.startsWith('/api/admin/members'))
    return Promise.resolve({
      members: [{ id: 'u1', displayName: 'Ada', email: 'ada@example.test', role: 'owner' }],
    })
  if (url.startsWith('/api/admin/roles')) {
    return rolesFail
      ? Promise.reject(new Error('roles unavailable'))
      : Promise.resolve({ customRoles: [roleRow] })
  }
  return Promise.resolve({})
})
const apiSend = vi.fn((..._args: unknown[]) => Promise.resolve({}))

vi.mock('../../src/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
  apiSend: (...args: unknown[]) => apiSend(...args),
}))

import { WorkspaceRolesStudio } from '../../src/components/WorkspaceRolesStudio'

afterEach(() => {
  cleanup()
  apiGet.mockClear()
  rolesFail = true
})

describe('the custom roles screen when the read fails', () => {
  it('says the read failed instead of claiming there are no custom roles', async () => {
    render(<WorkspaceRolesStudio />)
    await screen.findByText('The roles did not load.')
    expect(screen.queryByText('No custom roles yet')).toBeNull()
    // The create action stays on the page but out of reach while the list is unknown.
    const create = screen.getByRole('button', { name: /New role/ }) as HTMLButtonElement
    expect(create.disabled).toBe(true)
  })

  it('retries the read and shows the roles when it succeeds', async () => {
    render(<WorkspaceRolesStudio />)
    await screen.findByText('The roles did not load.')
    const before = apiGet.mock.calls.filter(([url]) =>
      String(url).startsWith('/api/admin/roles'),
    ).length

    rolesFail = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    await screen.findByText('Reviewer')
    expect(screen.queryByText('The roles did not load.')).toBeNull()
    const after = apiGet.mock.calls.filter(([url]) =>
      String(url).startsWith('/api/admin/roles'),
    ).length
    expect(after).toBe(before + 1)
  })
})
