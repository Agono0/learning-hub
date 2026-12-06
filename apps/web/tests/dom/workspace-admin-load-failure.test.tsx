/**
 * Both console loads offer the read again (#2450, item 3).
 *
 * The workspace list and the member list each set a `*Failed` flag on a rejected read, and each
 * failure rendered a callout with no action while the copy told the reader to try again. The
 * member failure also left the panels rendering over an empty member list, although their rules
 * read that list.
 *
 * On main this fails for the right reason: neither callout has a control, so there is nothing to
 * click and the second read is never issued.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string) => key,
  }),
}))

import { WorkspaceAdminConsole } from '../../src/components/workspace-admin/WorkspaceAdminConsole'

const state = { workspaces: 'fail' as 'fail' | 'ok', members: 'fail' as 'fail' | 'ok' }

/**
 * The console reads the seat's powers through react-query (#4437), so it needs a client. It has
 * always been mounted under one in the app; this test was the one place it was not, and the read
 * threw before either failure path could run.
 */
const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <WorkspaceAdminConsole />
    </QueryClientProvider>,
  )

const calls = (fragment: string) =>
  stub.get.mock.calls.map((call) => String(call[0])).filter((url) => url.includes(fragment))

beforeEach(() => {
  state.workspaces = 'fail'
  state.members = 'ok'
  stub.get.mockReset()
  stub.get.mockImplementation((url: string) => {
    if (url.includes('/api/admin/workspaces')) {
      return state.workspaces === 'fail'
        ? Promise.reject(new Error('500'))
        : Promise.resolve({ workspaces: [{ id: 'ws-1', name: 'Workspace' }] })
    }
    // The console reads the seat's powers first and asks for the member list only when the seat
    // holds `members.read` (#4439), so this test answers the overview the way a seat with it does.
    if (url.includes('/api/access/overview')) {
      return Promise.resolve({ detail: { powers: { held: ['members.read'] } } })
    }
    if (url.includes('/api/admin/members')) {
      return state.members === 'fail'
        ? Promise.reject(new Error('500'))
        : Promise.resolve({ members: [], selfMemberId: null })
    }
    return Promise.resolve({})
  })
})
afterEach(cleanup)

describe('WorkspaceAdminConsole load failures', () => {
  it('offers a retry when the workspace list fails, and issues the read again', async () => {
    mount()

    const retry = await screen.findByText('l7.admin.common.retry')
    expect(screen.getByText('l7.admin.common.error')).toBeTruthy()

    state.workspaces = 'ok'
    const before = calls('/api/admin/workspaces').length
    fireEvent.click(retry)

    await waitFor(() => expect(calls('/api/admin/workspaces').length).toBe(before + 1))
    await waitFor(() => expect(screen.queryByText('l7.admin.common.retry')).toBeNull())
  })

  it('offers a retry when the member list fails, and issues the read again', async () => {
    state.workspaces = 'ok'
    state.members = 'fail'
    mount()

    const retry = await screen.findByText('l7.admin.common.retry')
    expect(screen.getByText('l7.admin.common.error')).toBeTruthy()

    state.members = 'ok'
    const before = calls('/api/admin/members').length
    fireEvent.click(retry)

    await waitFor(() => expect(calls('/api/admin/members').length).toBe(before + 1))
    await waitFor(() => expect(screen.queryByText('l7.admin.common.retry')).toBeNull())
  })
})
