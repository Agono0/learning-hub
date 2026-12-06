/**
 * The Handover tab must not say more than it read (#2450, #3055).
 *
 * `HandoverPanel` feeds the handover rule empty lists for automations, API keys and webhooks and a
 * null billing contact; only pending invites are real. On main it still said "This member holds
 * nothing that needs handing over" when no invite was pending, and its sources line listed API keys
 * as read. This is a render plus catalog test, not a browser run: (1) the panel's only read is the
 * settings route, so the sources line may name only what the member list gives it; (2) the empty
 * state and the sources line the page shows are the catalog's, in English and Arabic, and do not
 * claim the member holds nothing or that API keys are read. The negative fragments below are the two
 * false claims themselves, not a copy of the new wording.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l15c-c8-workspace-admin'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l15c-c8-workspace-admin.ar'

const apiGet = vi.fn(async (path: string) => {
  if (path === '/api/admin/settings') {
    return {
      values: [{ key: 'workspace.handover', value: { leavingMemberId: 'm2', resolved: {} } }],
    }
  }
  return {}
})

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../src/lib/transport')>()
  return { ...original, apiGet: (...a: unknown[]) => apiGet(...(a as [string])), apiSend: vi.fn() }
})

import { HandoverPanel } from '../../src/components/workspace-admin/HandoverPanel'

const members = [
  { id: 'm1', displayName: 'Owner', role: 'owner', pendingInvite: null },
  { id: 'm2', displayName: 'Leaving', role: 'member', pendingInvite: null },
] as never

describe('HandoverPanel says only what it read', () => {
  beforeEach(() => apiGet.mockClear())
  afterEach(cleanup)

  it('reads only the settings route and shows the catalog empty state and sources line', async () => {
    render(
      <HandoverPanel
        workspaceId="w-1"
        workspaceName="W"
        members={members}
        selfMemberId="m1"
        reload={() => {}}
        t={(key: string) => en[key] ?? key}
      />,
    )

    expect(await screen.findByText(en['c8.ho.empty'])).toBeTruthy()
    expect(screen.getByText(en['c8.ho.sources'])).toBeTruthy()
    expect(apiGet.mock.calls.map((c) => c[0])).toEqual(['/api/admin/settings'])
  })

  it('does not claim the member holds nothing, or that API keys are read, in either language', () => {
    for (const catalog of [en, ar]) {
      expect(catalog['c8.ho.empty']).not.toMatch(
        /^(This member holds nothing|لا يحمل هذا العضو شيئًا)/,
      )
      const readHere = catalog['c8.ho.sources'].split('.')[0]
      expect(readHere).not.toMatch(/API keys|مفاتيح الواجهة/)
    }
  })
})
