/**
 * An invalid handle is not a taken handle (spec 11 PRM-101).
 *
 * `/api/me/handle-available` answers `{ available: false, reason: 'invalid' }` when the handle
 * breaks the rules and `{ available: false }` when someone else has it. The screen read only
 * `available`, so an invalid handle was reported as taken: the member was told the name was gone
 * instead of being told to pick a different one.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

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
    apiGet: async (path: string) => {
      if (path.startsWith('/api/admin/workspaces')) return { workspaces: [{ id: 'ws-first' }] }
      // The section scopes its form from the memberships read, and seeds the fields from the
      // principal read once a workspace is in scope; `ready` gates the save button on both.
      if (path === '/api/me')
        return { memberships: [{ workspaceId: 'ws-first', name: 'First', role: 'owner' }] }
      if (path.startsWith('/api/me?workspaceId')) return { principal: { handle: null, email: '' } }
      if (path.startsWith('/api/me/handle-available'))
        return { available: false, reason: 'invalid' }
      return {}
    },
    apiSend: async () => ({ ok: true }),
  }
})

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key, dir: 'ltr' }),
}))
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children: React.ReactNode }) => <section>{children}</section>,
  }
})

import { AccountPrincipalSection } from '../../src/components/AccountPrincipalSection'

afterEach(cleanup)

describe('an invalid handle', () => {
  it('says the handle is invalid, not that it is taken', async () => {
    render(<AccountPrincipalSection />)
    // The form seeds itself from the workspace in scope, and the field is not there to type in
    // until it does; changing it earlier is a race the real screen does not have.
    await waitFor(() => expect(screen.getByLabelText('principal.handle.label')).toBeTruthy())
    // By label, not by position: the section carries more than one field.
    const handle = screen.getByLabelText('principal.handle.label') as HTMLInputElement
    fireEvent.change(handle, { target: { value: 'not a handle!' } })
    await waitFor(() =>
      expect(screen.getAllByText('principal.handle.invalid').length).toBeGreaterThan(0),
    )
    expect(screen.queryByText('principal.handle.taken')).toBeNull()
  })
})
