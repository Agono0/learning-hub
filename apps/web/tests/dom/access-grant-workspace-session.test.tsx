/**
 * Which workspace the grant panel reads (#2430, #2444).
 *
 * The defect was not that the panel called `localStorage`. It is that after a workspace switch the
 * screen still showed the previous workspace's grants, because the id came from a key the browser
 * held and a switch in another tab never rewrote it. So the assertion here is about what the screen
 * asks for and what it shows: the browser holds `ws-previous`, the session is pinned to `ws-current`,
 * and the panel must read the current one.
 *
 * On main this fails for the right reason: no `/api/me` call, and the grants request carries the
 * browser's `ws-previous`.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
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

const PREVIOUS = 'ws-previous'
const CURRENT = 'ws-current'

const grant = {
  pageId: 'page-1',
  pageTitle: 'Grants of the current workspace',
  principalId: 'member-1',
  level: 'view' as const,
  scope: 'page' as const,
  effect: 'allow' as const,
  expiresAt: null,
  state: 'permanent' as const,
}

beforeEach(() => {
  window.localStorage.clear()
  // What the browser still holds after a switch happened somewhere else.
  window.localStorage.setItem('pages-active-workspace', PREVIOUS)
  stub.get.mockReset()
  stub.get.mockImplementation((url: string) => {
    if (url === '/api/me') return Promise.resolve({ workspaceId: CURRENT })
    return Promise.resolve({ grants: [grant], summary: { total: 1, live: 1, expired: 0 } })
  })
})
afterEach(cleanup)

describe('AccessGrantPanel workspace', () => {
  it('asks for the session workspace, not the one the browser holds', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <AccessGrantPanel />
      </QueryClientProvider>,
    )

    await waitFor(() => {
      const urls = stub.get.mock.calls.map((call) => String(call[0]))
      expect(urls.some((url) => url.includes(`workspaceId=${CURRENT}`))).toBe(true)
      expect(urls.some((url) => url.includes(`workspaceId=${PREVIOUS}`))).toBe(false)
    })
    expect(stub.get.mock.calls.map((call) => String(call[0]))).toContain('/api/me')
  })

  it('shows the grants of the session workspace after a switch', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <AccessGrantPanel />
      </QueryClientProvider>,
    )
    expect(await screen.findByText(grant.pageTitle)).toBeTruthy()
  })
})
