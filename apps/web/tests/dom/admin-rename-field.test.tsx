/**
 * The rename control is a field on the page. A native `window.prompt` carried the browser's words,
 * could not show the refusal beside the field, and could be suppressed so the button did nothing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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
    if (url === '/api/admin/members') return { members: [], selfMemberId: null }
    return {}
  })
})
afterEach(cleanup)

describe('renaming a workspace', () => {
  it('opens a field with the current name and sends the typed one', async () => {
    const prompt = vi.spyOn(window, 'prompt')
    send.mockResolvedValue({ workspace: { name: RENAMED_NAME, slug: 'alpha' } })
    render(<WorkspaceAdminConsole />)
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
    prompt.mockRestore()
  })
})
