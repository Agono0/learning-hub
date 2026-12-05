/**
 * A failed read is not a refusal (#2885, #2711, #3567).
 *
 * Two panels answered a failed load with a sentence about permission. The workspace health panel
 * said "This summary is for workspace admins. Your own usage is on the usage screen." and the
 * security policy panel said "Only the workspace owner can change these policies." So a 500, a
 * timeout or a dropped connection told an admin, on the admin screen, that the screen was not for
 * them, and the security panel told an owner they were not the owner.
 *
 * Each panel is rendered with its queries in the error state, and the expected sentence is read
 * from the lane catalog rather than typed here, so the assertion cannot drift from the copy.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as adminEn } from '@learning-hub/core/i18n/catalogs/lanes/l15b-admin-console'
import { en as securityEn } from '@learning-hub/core/i18n/catalogs/lanes/l15-security-settings'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

// The panel's own translator, answering from the lane catalogs so the rendered text is the real
// sentence rather than the key.
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string) => adminEn[key] ?? securityEn[key] ?? key,
  }),
}))

import { AdminHealthPanel } from '../../src/components/AdminConsolePanel'
import { SecurityPolicyPanel } from '../../src/components/SecurityPolicyPanel'

const FAILURE = 'Request failed (500)'

beforeEach(() => {
  window.localStorage.clear()
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get.mockImplementation((url: string) => {
    // The workspace list resolves, so each panel's own reads are the ones that fail: that is the
    // shape of a 500 on one endpoint, not a signed-out session.
    if (url === '/api/workspaces') return Promise.resolve({ workspaces: [{ id: 'ws-1', name: 'W' }] })
    return Promise.reject(new Error(FAILURE))
  })
})
afterEach(cleanup)

function renderWith(node: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>)
}

describe('a failed read is not a refusal', () => {
  it('the health panel states what could not be read and offers the read again', async () => {
    renderWith(<AdminHealthPanel locale="en" />)
    await waitFor(() =>
      expect(screen.getByText(adminEn['admin.health.unreadable'])).toBeTruthy(),
    )
    expect(screen.getByText(adminEn['admin.health.retry'])).toBeTruthy()
    // The sentence that told an admin the summary was not for them is gone from the catalog, so it
    // cannot come back by accident.
    expect(adminEn['admin.health.refused']).toBeUndefined()
  })

  it('the security panel states what could not be read, not that the reader is not the owner', async () => {
    renderWith(<SecurityPolicyPanel locale="en" />)
    await waitFor(() =>
      expect(screen.getByText(securityEn['security.policy.unreadable'])).toBeTruthy(),
    )
    expect(screen.getByText(securityEn['security.policy.retry'])).toBeTruthy()
    expect(screen.queryByText(securityEn['security.adminOnly'])).toBeNull()
  })
})

