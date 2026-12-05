/**
 * A failed grants read leaves a warning with no action, and `retry: false` means it never retries on
 * its own, so the owner had no way back into the screen short of a reload. The panel now offers a
 * retry that asks again.
 *
 * The workspace is resolved through `lib/active-workspace.ts`, so the first read on mount is the
 * workspace list; only the grants read is made to fail here.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn() }))

import { AccessGrantPanel } from '../../src/components/access/AccessGrantPanel'

const WORKSPACE = 'w1'

const body = {
  workspaceName: 'Alpha',
  grants: [],
  summary: { total: 0, live: 0, expired: 0 },
}

const grantsRead = () =>
  get.mock.calls.filter((call) => String(call[0]).includes('workspace-grants'))

function panel() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <AccessGrantPanel />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  get.mockReset()
  get.mockImplementation((url: string) => {
    if (url === '/api/workspaces') return Promise.resolve({ workspaces: [{ id: WORKSPACE }] })
    return Promise.resolve(body)
  })
})
afterEach(cleanup)

describe('grants load failure', () => {
  it('offers a retry that loads the grants again', async () => {
    get.mockImplementation((url: string) => {
      if (url === '/api/workspaces') return Promise.resolve({ workspaces: [{ id: WORKSPACE }] })
      return Promise.reject({})
    })
    panel()
    const failed = await screen.findByTestId('grant-panel-failed')
    expect(grantsRead()).toHaveLength(1)

    get.mockImplementation((url: string) => {
      if (url === '/api/workspaces') return Promise.resolve({ workspaces: [{ id: WORKSPACE }] })
      return Promise.resolve(body)
    })
    fireEvent.click(failed.querySelector('button') as HTMLButtonElement)
    expect(await screen.findByText(/Alpha/)).toBeTruthy()
    expect(screen.queryByTestId('grant-panel-failed')).toBeNull()
    expect(grantsRead()).toHaveLength(2)
  })
})
