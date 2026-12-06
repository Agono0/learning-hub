/**
 * Which workspace the grant panel reads (#2444).
 *
 * On main the panel read `pages-active-workspace` straight out of localStorage, and nothing in the
 * app writes that key, so a reader who has a workspace was shown "no workspace" and no request went
 * out at all. The panel now resolves the workspace the way the sites and automations screens do
 * (`lib/active-workspace.ts`): the remembered workspace when the account can still see it,
 * otherwise the first visible one.
 *
 * On main both cases fail for the right reason: no grants request is issued, and the empty state is
 * what renders.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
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

const FIRST = 'ws-first'
const REMEMBERED = 'ws-remembered'

const grant = {
  pageId: 'page-1',
  pageTitle: 'Grants of the resolved workspace',
  principalId: 'member-1',
  level: 'view' as const,
  scope: 'page' as const,
  effect: 'allow' as const,
  expiresAt: null,
  state: 'permanent' as const,
}

const grantUrls = () =>
  stub.get.mock.calls
    .map((call) => String(call[0]))
    .filter((url) => url.includes('workspace-grants'))

beforeEach(() => {
  window.localStorage.clear()
  stub.get.mockReset()
  stub.get.mockImplementation((url: string) => {
    if (url === '/api/workspaces') {
      return Promise.resolve({ workspaces: [{ id: FIRST }, { id: REMEMBERED }] })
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

describe('AccessGrantPanel workspace', () => {
  it('asks for the first visible workspace when nothing is remembered, and renders its grants', async () => {
    renderPanel()

    expect(await screen.findByText(grant.pageTitle)).toBeTruthy()
    expect(screen.queryByText('grantPanel.noWorkspace')).toBeNull()
    expect(grantUrls().some((url) => url.includes(`workspaceId=${FIRST}`))).toBe(true)
  })

  it('uses the remembered workspace when the account can see it', async () => {
    window.localStorage.setItem('databases-active-workspace', REMEMBERED)
    renderPanel()

    expect(await screen.findByText(grant.pageTitle)).toBeTruthy()
    expect(grantUrls().some((url) => url.includes(`workspaceId=${REMEMBERED}`))).toBe(true)
    expect(grantUrls().some((url) => url.includes(`workspaceId=${FIRST}`))).toBe(false)
  })
})
