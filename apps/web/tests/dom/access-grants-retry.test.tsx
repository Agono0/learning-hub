/**
 * The grants read has two states that must not be confused: a read that FAILED offers a retry, and a
 * read that has not answered yet shows the loading skeleton. Treating both as failure shows a
 * warning (and a retry button) on a screen that is simply still loading, which is the regression
 * this pins.
 *
 * The distinction landed on main in ce898ffb1 "fix(web): a failed read says which state it is in,
 * and offers the read again (#4421)". This file was written for an earlier branch that fixed the
 * same read in a single `isError || !data` branch; that branch is superseded, and what is kept here
 * is the test, rewritten against main's markup and main's test ids.
 *
 * The workspace is resolved through `lib/active-workspace.ts`, so the first read on mount is the
 * workspace list; only the grants read is made to misbehave here.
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

const grantsRead = () => get.mock.calls.filter((call) => String(call[0]).includes('workspace-grants'))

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

describe('the grants read: a failure is not the same state as no answer yet', () => {
  it('an error shows the warning with a retry that reads again', async () => {
    get.mockImplementation((url: string) => {
      if (url === '/api/workspaces') return Promise.resolve({ workspaces: [{ id: WORKSPACE }] })
      return Promise.reject({})
    })
    panel()
    const failed = await screen.findByTestId('grant-panel-load-error')
    expect(grantsRead()).toHaveLength(1)

    get.mockImplementation((url: string) => {
      if (url === '/api/workspaces') return Promise.resolve({ workspaces: [{ id: WORKSPACE }] })
      return Promise.resolve(body)
    })
    fireEvent.click(failed.querySelector('button') as HTMLButtonElement)
    expect(await screen.findByText(/Alpha/)).toBeTruthy()
    expect(screen.queryByTestId('grant-panel-load-error')).toBeNull()
    expect(grantsRead()).toHaveLength(2)
  })

  it('no answer yet shows the loading skeleton, not the warning', async () => {
    // The grants read never settles, so the panel is in the pending state for the whole case.
    get.mockImplementation((url: string) => {
      if (url === '/api/workspaces') return Promise.resolve({ workspaces: [{ id: WORKSPACE }] })
      return new Promise(() => {})
    })
    panel()
    // The workspace read settles first; after that the grants query is in flight.
    expect(await screen.findByTestId('grant-panel')).toBeTruthy()
    expect(screen.queryByTestId('grant-panel-load-error')).toBeNull()
    // The skeleton is the panel's own loading surface (`Skeleton` is aria-hidden and pulsing).
    expect(document.querySelector('[aria-hidden].animate-pulse')).toBeTruthy()
  })
})
