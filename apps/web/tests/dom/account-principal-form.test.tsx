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
      if (path.startsWith('/api/me/handle-available')) return { available: true }
      if (path.startsWith('/api/me?workspaceId=')) return { principal: { handle: 'saved-handle' } }
      if (path === '/api/me')
        return {
          memberships: [
            { workspaceId: 'ws-first', name: 'First', role: 'owner' },
            { workspaceId: 'ws-second', name: 'Second', role: 'member' },
          ],
        }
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
  })

  it('sends the resolved workspace with the availability check', async () => {
    const { container } = render(<AccountPrincipalSection />)
    await waitFor(() => expect(server.calls.some((call) => call.path === '/api/me')).toBe(true))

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

  it('does not call a failed save a taken handle', async () => {
    server.failPatch = { status: 500 }
    const { container } = render(<AccountPrincipalSection />)
    // The seed read lands after the first render and writes the fields, so typing before it arrives
    // leaves the button disabled with an empty handle. Wait for the saved value, then type.
    await waitFor(() => expect(inputs(container)[0]!.value).toBe('saved-handle'))
    fireEvent.change(inputs(container)[0]!, { target: { value: 'reader-handle' } })
    fireEvent.click(screen.getByText('principal.handle.save'))

    // A 500 is the save not landing, so the sentence names what failed and what to do about it.
    // The old copy said the handle was taken, which is a claim about the person's own account that
    // the server never made. The translator is mocked to answer with its keys, so the assertion is
    // on the write-failure sentence's key.
    const status = await screen.findByRole('status')
    expect(status.textContent).toContain('s4.el.failure.writeTitle')
    expect(status.textContent).not.toContain('principal.handle.taken')
  })

  it('still says taken when the handle really is taken', async () => {
    server.failPatch = { status: 409, code: 'handle_taken' }
    const { container } = render(<AccountPrincipalSection />)
    // The seed read lands after the first render and writes the fields, so typing before it arrives
    // leaves the button disabled with an empty handle. Wait for the saved value, then type.
    await waitFor(() => expect(inputs(container)[0]!.value).toBe('saved-handle'))
    fireEvent.change(inputs(container)[0]!, { target: { value: 'reader-handle' } })
    fireEvent.click(screen.getByText('principal.handle.save'))

    const status = await screen.findByRole('status')
    expect(status.textContent).toContain('principal.handle.taken')
    expect(status.textContent).not.toContain('s4.el.failure.writeTitle')
  })
})
