/**
 * The rename control is a field on the page. A native `window.prompt` carried the browser's words,
 * could not show the refusal beside the field, and could be suppressed so the button did nothing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as l3 } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

/** The name the workspace is renamed to. */
const RENAMED_NAME = l3['updates.channel.beta']

const { get, send } = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: send }))

import { WorkspaceAdminConsole } from '../../src/components/workspace-admin/WorkspaceAdminConsole'

beforeEach(() => {
  get.mockReset()
  send.mockReset()
  get.mockImplementation(async (url: string) => {
    if (url === '/api/admin/workspaces') {
      return { workspaces: [{ id: 'w1', name: 'Alpha', slug: 'alpha' }] }
    }
    // Renaming is `settings.workspace`, so the seat this test acts as holds it (#nav-capability).
    if (url === '/api/access/overview')
      return { detail: { powers: { held: ['settings.workspace', 'members.read'] } } }
    if (url === '/api/admin/members') return { members: [], selfMemberId: null }
    return {}
  })
})
afterEach(cleanup)

describe('renaming a workspace', () => {
  it('opens a field with the current name and sends the typed one', async () => {
    // jsdom has no `prompt`, so `vi.spyOn(window, 'prompt')` threw before it could assert
    // anything. A stub gives the same check a real target: if the component went back to a
    // native prompt, this mock would be the thing that caught it.
    const prompt = vi.fn()
    vi.stubGlobal('prompt', prompt)
    send.mockResolvedValue({ workspace: { name: RENAMED_NAME, slug: 'alpha' } })
    // A child of the console reads the query client, so the tree needs a provider the way the
    // page gives it one.
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <WorkspaceAdminConsole />
      </QueryClientProvider>,
    )
    fireEvent.click(await screen.findByTestId('admin-rename-open'))
    const form = screen.getByTestId('admin-rename')
    const field = form.querySelector('input') as HTMLInputElement
    expect(field.value).toBe('Alpha')
    expect(prompt).not.toHaveBeenCalled()
    fireEvent.change(field, { target: { value: RENAMED_NAME } })
    fireEvent.submit(form)
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send).toHaveBeenCalledWith('/api/admin/workspace/identity?workspaceId=w1', 'PATCH', {
      name: RENAMED_NAME,
    })
    await waitFor(() => expect(screen.queryByTestId('admin-rename')).toBeNull())
    vi.unstubAllGlobals()
  })
})

describe('the rename control is offered only where it can act', () => {
  it('is absent for a seat the console draws for that does not hold settings.workspace', async () => {
    get.mockImplementation(async (url: string) => {
      if (url === '/api/admin/workspaces') {
        return { workspaces: [{ id: 'w1', name: 'Alpha', slug: 'alpha' }] }
      }
      if (url === '/api/access/overview') return { detail: { powers: { held: ['members.read'] } } }
      if (url === '/api/admin/members') return { members: [], selfMemberId: null }
      return {}
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <WorkspaceAdminConsole />
      </QueryClientProvider>,
    )
    // The console drew for this seat - the member list it may read is asked for - so an absent
    // control is a decision and not a screen that never painted.
    await waitFor(() =>
      expect(get.mock.calls.some((call) => String(call[0]).includes('/api/admin/members'))).toBe(
        true,
      ),
    )
    expect(screen.queryByTestId('admin-rename-open')).toBeNull()
    expect(screen.queryByTestId('workspace-admin-not-offered')).toBeNull()
  })
})
