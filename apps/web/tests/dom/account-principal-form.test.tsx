/**
 * The account screen's handle check and its failure copy (spec 11 PRM-101).
 *
 * Two defects this pins down. The availability request used to carry the workspace id the
 * callback had captured before the lookup landed, so every check went out with an empty id and
 * the handler's `min(1)` refused it silently. And any failed save reported "that handle is
 * taken", including a 403, a 500 and a dropped connection.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const server = vi.hoisted(() => ({
  calls: [] as { method: string; path: string; body?: unknown }[],
  failPatch: null as null | { status: number; code?: string },
  noSeat: false,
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
      if (path.startsWith('/api/me/workspaces')) {
        // The caller's own seats, which is what the account screen names the workspace from. It
        // used to read the owner-only admin list, so a member's screen resolved nothing.
        if (server.noSeat) throw new HubApiError(403, 'no seat', undefined, 'no_seat')
        return {
          memberships: [
            { workspaceId: 'ws-first', name: 'First', role: 'editor' },
            { workspaceId: 'ws-second', name: 'Second', role: 'viewer' },
          ],
        }
      }
      if (path.startsWith('/api/me/handle-available')) return { available: true }
      return {}
    },
    apiSend: async (path: string, method: string, body?: unknown) => {
      server.calls.push({ method, path, body })
      if (server.failPatch)
        throw new HubApiError(
          server.failPatch.status,
          'server said no',
          undefined,
          server.failPatch.code,
        )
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

describe('AccountPrincipalSection', () => {
  afterEach(() => {
    cleanup()
    server.calls.length = 0
    server.failPatch = null
    server.noSeat = false
  })

  it('sends the resolved workspace with the availability check', async () => {
    const { container } = render(<AccountPrincipalSection />)
    await waitFor(() =>
      expect(server.calls.some((call) => call.path.startsWith('/api/me/workspaces'))).toBe(true),
    )

    fireEvent.change(inputs(container)[0]!, { target: { value: 'reader-handle' } })

    await waitFor(
      () =>
        expect(server.calls.some((call) => call.path.startsWith('/api/me/handle-available'))).toBe(
          true,
        ),
      { timeout: 2000 },
    )
    const check = server.calls.find((call) => call.path.startsWith('/api/me/handle-available'))!
    expect(check.path).toContain('workspaceId=ws-first')
    expect(check.path).not.toContain('workspaceId=&')
  })

  it('says there is no workspace yet instead of offering fields that cannot be saved', async () => {
    server.noSeat = true
    const { container } = render(<AccountPrincipalSection />)

    await waitFor(() => expect(screen.getByText('account.noWorkspace')).toBeTruthy())
    // No fields, because there is no workspace to save a handle into, and no request that would
    // have gone out with an empty id and come back a silent 400.
    expect(inputs(container)).toHaveLength(0)
    expect(server.calls.filter((call) => !call.path.startsWith('/api/me/workspaces'))).toEqual([])
  })

  it('does not call a failed save a taken handle', async () => {
    server.failPatch = { status: 500 }
    const { container } = render(<AccountPrincipalSection />)
    fireEvent.change(inputs(container)[0]!, { target: { value: 'reader-handle' } })
    fireEvent.click(screen.getByText('principal.handle.save'))

    await waitFor(() => expect(screen.getByText('principal.save.failed')).toBeTruthy())
    expect(screen.queryByText('principal.handle.taken')).toBeNull()
  })

  it('still says taken when the handle really is taken', async () => {
    server.failPatch = { status: 409, code: 'handle_taken' }
    const { container } = render(<AccountPrincipalSection />)
    fireEvent.change(inputs(container)[0]!, { target: { value: 'reader-handle' } })
    fireEvent.click(screen.getByText('principal.handle.save'))

    await waitFor(() => expect(screen.getByText('principal.handle.taken')).toBeTruthy())
    expect(screen.queryByText('principal.save.failed')).toBeNull()
  })
})
