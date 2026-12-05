/**
 * The account screen shows the values it is editing (#2935).
 *
 * The section that exists to let a person change their handle and their address made exactly one
 * read - the workspace list - and never asked for the principal row. Both boxes therefore opened
 * empty, and nothing on the page said what the handle or the address currently is. The section now
 * reads `GET /api/me?workspaceId=`, which answers the caller's own row, and fills the fields from
 * it once; a value the reader has already typed is never replaced by that read.
 *
 * Reverting the read leaves both inputs empty, so the first test times out on its first assertion.
 */
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const server = vi.hoisted(() => ({
  calls: [] as { method: string; path: string }[],
  member: { memberId: 'member-1', handle: 'ahmed', email: 'ahmed@example.com' } as null | {
    memberId: string
    handle: string | null
    email: string
  },
  failRead: false,
}))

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
      server.calls.push({ method: 'GET', path })
      if (path.startsWith('/api/admin/workspaces')) return { workspaces: [{ id: 'ws-first' }] }
      if (path.startsWith('/api/me/handle-available')) return { available: true }
      if (path.startsWith('/api/me?')) {
        if (server.failRead) throw new TypeError('Failed to fetch')
        return { ok: true, member: server.member }
      }
      return {}
    },
    apiSend: async (path: string, method: string) => {
      server.calls.push({ method, path })
      return { ok: true }
    },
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

const inputs = (container: HTMLElement) => Array.from(container.querySelectorAll('input'))

afterEach(() => {
  cleanup()
  server.calls.length = 0
  server.failRead = false
  server.member = { memberId: 'member-1', handle: 'ahmed', email: 'ahmed@example.com' }
})

describe('AccountPrincipalSection current values', () => {
  it("fills both fields from the caller's own row", async () => {
    const { container } = render(<AccountPrincipalSection />)

    await waitFor(() =>
      expect(server.calls.some((call) => call.path.startsWith('/api/me?'))).toBe(true),
    )
    await waitFor(() => expect(inputs(container)[0]!.value).toBe('ahmed'))
    expect(inputs(container)[1]!.value).toBe('ahmed@example.com')

    // The member is the principal's own: the request names the workspace and nothing else.
    const read = server.calls.find((call) => call.path.startsWith('/api/me?'))!
    expect(read.path).toContain('workspaceId=ws-first')
    expect(read.path).not.toContain('memberId')
  })

  it('says the read failed instead of showing an account with no values', async () => {
    server.failRead = true
    render(<AccountPrincipalSection />)

    await waitFor(() => expect(screen.getByTestId('localized-load-failure')).toBeTruthy())
  })
})
