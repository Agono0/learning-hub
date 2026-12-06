/**
 * A failed workspace lookup is not "no workspace" (#2444, #3055).
 *
 * The grant panel resolves its workspace with one read of `/api/workspaces`. On main a failure of
 * that read was caught and turned into the same `null` as "this account has no workspace", so an
 * owner was told "No workspace selected" and shown nothing to revoke. The two states are now
 * separate: no workspace still renders its own empty state, a failed read renders the localized
 * load failure with a retry, and the retry reaches the grants. This is a render test against a
 * stubbed transport; no browser and no Arabic render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

import { AccessGrantPanel } from '../../src/components/access/AccessGrantPanel'

const grant = {
  pageId: 'page-1',
  pageTitle: 'A grant the owner can revoke',
  principalId: 'member-1',
  level: 'view' as const,
  scope: 'page' as const,
  effect: 'allow' as const,
  expiresAt: null,
  state: 'permanent' as const,
}

const workspaces = { current: 'fail' as 'fail' | 'none' | 'one' }

beforeEach(() => {
  window.localStorage.clear()
  stub.get.mockReset()
  stub.get.mockImplementation((url: string) => {
    if (url === '/api/workspaces') {
      if (workspaces.current === 'fail') return Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
      return Promise.resolve({ workspaces: workspaces.current === 'none' ? [] : [{ id: 'ws-1' }] })
    }
    return Promise.resolve({
      workspaceName: 'Workspace',
      grants: [grant],
      summary: { total: 1, live: 1, expired: 0 },
    })
  })
})
afterEach(cleanup)

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <AccessGrantPanel />
    </QueryClientProvider>,
  )
}

describe('AccessGrantPanel: the workspace lookup failed versus no workspace', () => {
  it('says the lookup failed, never "no workspace", and never shows the server text', async () => {
    workspaces.current = 'fail'
    renderPanel()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText('grantPanel.noWorkspace')).toBeNull()
    expect(document.body.textContent ?? '').not.toContain('boom')
  })

  it('still renders "no workspace" for an account that really has none', async () => {
    workspaces.current = 'none'
    renderPanel()

    expect(await screen.findByText('grantPanel.noWorkspace')).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('retries the lookup and then shows the grants', async () => {
    workspaces.current = 'fail'
    renderPanel()
    await screen.findByTestId('localized-load-failure')

    workspaces.current = 'one'
    fireEvent.click(screen.getByRole('button'))

    expect(await screen.findByText(grant.pageTitle)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
