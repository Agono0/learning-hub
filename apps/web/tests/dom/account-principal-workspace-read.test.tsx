/**
 * The account section's workspace read (#2974).
 *
 * The page is a server component with no session read, so the section asks for the caller's first
 * workspace itself, and that read can fail. The catch used to discard the failure, so the section
 * rendered as if the account had no workspace: both fields live, both Save buttons enabled, and
 * every save then refused by the endpoint because it needs a workspace id. A failed read now says
 * it failed, offers a retry, and keeps both saves closed until a workspace is known.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const server = vi.hoisted(() => ({ workspaceReads: 0, failWorkspace: true }))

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
      if (path.startsWith('/api/admin/workspaces')) {
        server.workspaceReads += 1
        if (server.failWorkspace) throw new HubApiError(500, 'server said no')
        return { workspaces: [{ id: 'ws-first' }] }
      }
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

const saveButton = (label: string) => screen.getByRole('button', { name: label }) as HTMLButtonElement

beforeEach(() => {
  server.workspaceReads = 0
  server.failWorkspace = true
})
afterEach(cleanup)

describe('the account section when the workspace read fails', () => {
  it('says the read failed and keeps both saves closed', async () => {
    render(<AccountPrincipalSection />)
    await waitFor(() => expect(screen.getByTestId('localized-load-failure')).toBeTruthy())
    expect(saveButton('principal.handle.save').disabled).toBe(true)
    expect(saveButton('principal.email.save').disabled).toBe(true)
  })

  it('re-reads the workspace on retry and clears the failure once it lands', async () => {
    render(<AccountPrincipalSection />)
    await waitFor(() => expect(screen.getByTestId('localized-load-failure')).toBeTruthy())
    server.failWorkspace = false
    fireEvent.click(screen.getByRole('button', { name: 's4.failure.retry' }))
    await waitFor(() => expect(server.workspaceReads).toBe(2))
    await waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
  })
})
