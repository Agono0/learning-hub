import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const transport = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: transport.get, apiSend: transport.send }))

import { OperatorConsole } from '../../src/components/OperatorConsole'

/**
 * The operator console runs actions whose undo is none. The reason and the ticked confirmation are
 * the operator's statement about one workspace's action, so they must not survive a switch to
 * another workspace: with both carried over, Run is armed for a different workspace's same-named
 * action on a confirmation given for the first one.
 */
const WORKSPACES = {
  workspaces: [
    { id: 'ws-a', name: 'Alpha' },
    { id: 'ws-b', name: 'Beta' },
  ],
}

const ACTIONS = {
  rows: [
    {
      name: 'vault.compact',
      effect: 'Rewrites the vault file',
      undo: 'none',
      secondConfirmation: true,
      enabled: true,
      why: '',
    },
  ],
  contentActions: [],
  canBulk: false,
  counts: { total: 1, refused: 0 },
}

beforeEach(() => {
  cleanup()
  transport.get.mockReset()
  transport.send.mockReset()
  transport.get.mockImplementation(async (path: string) => {
    if (path === '/api/workspaces') return WORKSPACES
    if (path === '/api/operator/actions') return ACTIONS
    if (path === '/api/operator/audit') return { rows: [] }
    throw new Error(`unexpected read ${path}`)
  })
})

describe('switching workspace in the operator console', () => {
  it('clears the reason and the confirmation given for the other workspace', async () => {
    render(<OperatorConsole />)

    const radio = await screen.findByRole('radio')
    fireEvent.click(radio)
    const reason = screen.getByRole('textbox')
    fireEvent.change(reason, { target: { value: 'compacting after the export' } })
    const confirm = screen.getByRole('checkbox')
    fireEvent.click(confirm)
    const run = () => screen.getByRole('button') as HTMLButtonElement
    expect(run().disabled).toBe(false)

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'ws-b' } })

    await waitFor(() => expect(screen.getByRole('radio')).toBeTruthy())
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('')
    // The confirmation only exists beside a selected action, so a carried-over tick has nothing
    // left to attach to: no action is selected in the workspace that just loaded.
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(run().disabled).toBe(true)
    expect(transport.send).not.toHaveBeenCalled()
  })
})
