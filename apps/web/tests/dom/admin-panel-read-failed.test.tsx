/**
 * The rest of the class: a failed read is not a refusal (follow-up to #3577).
 *
 * Eight admin panels answered a failed load with `security.adminOnly`, "Only the workspace owner
 * can change these policies." So a 500, a timeout or a dropped connection told an owner, in the
 * admin console, that the panel was not for them. Each now states that the panel could not be read
 * and offers the read again.
 *
 * The expected sentence is read from the lane catalog, never typed here.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { en as securityEn } from '@learning-hub/core/i18n/catalogs/lanes/l15-security-settings'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import { RestorePointsPanel } from '../../src/components/admin/RestorePointsPanel'
import { LimitWarningsPanel } from '../../src/components/admin/LimitWarningsPanel'
import { WorkspaceRulesPanel } from '../../src/components/admin/WorkspaceRulesPanel'
import { StoragePanel } from '../../src/components/admin/StoragePanel'
import { InviteMailPanel } from '../../src/components/admin/InviteMailPanel'
import { ManagedPolicyPanel } from '../../src/components/admin/ManagedPolicyPanel'
import { HandoverPanel } from '../../src/components/workspace-admin/HandoverPanel'
import { AnnouncementsPanel } from '../../src/components/workspace-admin/AnnouncementsPanel'

const t = (key: string) => securityEn[key] ?? key

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get.mockRejectedValue(new Error('Request failed (500)'))
})
afterEach(cleanup)

const cases: { name: string; node: React.ReactElement }[] = [
  { name: 'RestorePointsPanel', node: <RestorePointsPanel workspaceId="ws-1" t={t} /> },
  { name: 'LimitWarningsPanel', node: <LimitWarningsPanel workspaceId="ws-1" t={t} /> },
  { name: 'WorkspaceRulesPanel', node: <WorkspaceRulesPanel workspaceId="ws-1" t={t} /> },
  { name: 'StoragePanel', node: <StoragePanel workspaceId="ws-1" t={t} /> },
  { name: 'InviteMailPanel', node: <InviteMailPanel workspaceId="ws-1" t={t} /> },
  { name: 'ManagedPolicyPanel', node: <ManagedPolicyPanel workspaceId="ws-1" t={t} /> },
  {
    name: 'HandoverPanel',
    node: (
      <HandoverPanel workspaceId="ws-1" workspaceName="Workspace" members={[]} selfMemberId={null} t={t} reload={() => {}} />
    ),
  },
  {
    name: 'AnnouncementsPanel',
    node: (
      <AnnouncementsPanel
        workspaceId="ws-1"
        workspaceName="Workspace"
        members={[]}
        selfMemberId={null}
        t={t}
        reload={() => {}}
      />
    ),
  },
]

describe('a failed read in an admin panel is not a refusal', () => {
  for (const { name, node } of cases) {
    it(`${name} states what could not be read and offers the read again`, async () => {
      render(node)
      await waitFor(() => expect(screen.getByText(securityEn['security.readFailed'])).toBeTruthy())
      expect(screen.getByText(securityEn['security.readFailed.retry'])).toBeTruthy()
      expect(screen.queryByText(securityEn['security.adminOnly'])).toBeNull()
    })
  }
})
