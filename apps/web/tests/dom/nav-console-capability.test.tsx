// @vitest-environment happy-dom
/**
 * A destination or a member a seat cannot read is not offered (#nav-capability).
 *
 * The negative case is the point: a viewer whose powers do not include the capability the route
 * asks does not see the entry, and the console does not list members its own route would refuse.
 * The powers come from the same overview the routes answer from (`powersFor` off the one role
 * table), and the destination table lives in core (`NAV_DESTINATION_CAPABILITIES`).
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))

import { navForViewer } from '../../src/components/nav'
import { NAV_DESTINATION_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'
import { WorkspaceAdminConsole } from '../../src/components/workspace-admin/WorkspaceAdminConsole'

const hrefs = (held: string[] | null) =>
  navForViewer(true, held).flatMap((group) => group.items.map((item) => item.href))

describe('the nav offers only what the seat can open', () => {
  it('leaves out every gated destination when the seat lacks its capability', () => {
    const seen = hrefs(['content.read'])
    for (const [href, capability] of Object.entries(NAV_DESTINATION_CAPABILITIES)) {
      expect(capability).toBeTruthy()
      expect(seen).not.toContain(href)
    }
  })

  it('offers them back to a seat that holds the capabilities, and keeps ungated entries', () => {
    const held = Object.values(NAV_DESTINATION_CAPABILITIES)
    const seen = hrefs(held)
    for (const href of Object.keys(NAV_DESTINATION_CAPABILITIES)) expect(seen).toContain(href)
    expect(seen).toContain('/settings')
  })

  it('treats unknown powers as no', () => {
    const seen = hrefs(null)
    for (const href of Object.keys(NAV_DESTINATION_CAPABILITIES)) expect(seen).not.toContain(href)
  })
})

describe('the console does not list members the seat cannot read', () => {
  afterEach(() => {
    cleanup()
    stub.get.mockReset()
  })

  const wire = (held: string[]) => {
    stub.get.mockImplementation((url: string) => {
      if (url.includes('/api/admin/workspaces'))
        return Promise.resolve({ workspaces: [{ id: 'ws-1', name: 'Workspace' }] })
      if (url.includes('/api/access/overview')) return Promise.resolve({ detail: { powers: { held } } })
      if (url.includes('/api/admin/members'))
        return Promise.resolve({ members: [{ id: 'm-1', name: 'A Member' }], selfMemberId: null })
      return Promise.resolve({})
    })
  }

  it('asks for no member list when members.read is not held', async () => {
    wire(['content.read'])
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <WorkspaceAdminConsole />
      </QueryClientProvider>,
    )
    await waitFor(() => expect(stub.get.mock.calls.length).toBeGreaterThan(1))
    const memberReads = stub.get.mock.calls.filter((c) => String(c[0]).includes('/api/admin/members'))
    expect(memberReads).toHaveLength(0)
    expect(screen.queryByText('A Member')).toBeNull()
  })
})
