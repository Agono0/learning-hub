/**
 * A scheduled deletion's date is the reader's date, not the UTC day of the stored instant.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { MemberListEntry } from '@learning-hub/core/workspace'
import { en as l9 } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { en as l11 } from '@learning-hub/core/i18n/catalogs/lanes/l11-access-notice'
import { en as admin } from '@learning-hub/core/i18n/catalogs/lanes/l15b-admin-console'
import { formatMoment } from '@/lib/app-locale'

/** The words the workspace and member the panel is handed carry, as the catalogs spell them. */
const ACTIVE = l9['l9.life.state.active']
const OWNER = l11['l11.access.role.owner']
const FREE_PLAN = admin['admin.plan.free']

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn() }))

import { DangerZonePanel } from '../../src/components/workspace-admin/DangerZonePanel'

const scheduledFor = '2027-01-01T00:30:00.000Z'

afterEach(cleanup)

describe('a pending deletion', () => {
  it('states the day in the reader zone', async () => {
    get.mockImplementation(async (url: string) => {
      if (url === '/api/admin/workspace/delete') {
        return {
          workspace: { id: 'w1', name: 'Alpha', slug: 'alpha', planId: FREE_PLAN, state: ACTIVE },
          pending: { id: 'd1', scheduledAt: scheduledFor, scheduledFor, requestedBy: 'm1' },
        }
      }
      return { workspaces: [] }
    })
    render(
      <DangerZonePanel
        workspaceId="w1"
        workspaceName="Alpha"
        members={[] as unknown as MemberListEntry[]}
        selfMemberId={null}
        t={((key: string) => key) as never}
        reload={() => {}}
      />,
    )
    const expected = formatMoment(scheduledFor, 'en', 'date')
    expect(expected).toBeTruthy()
    expect((await screen.findAllByText(new RegExp(String(expected)))).length).toBeGreaterThan(0)
  })
})

describe('deleting a pending workspace now', () => {
  it('needs the workspace name typed again', async () => {
    const { apiSend } = await import('@/lib/transport')
    get.mockImplementation(async (url: string) => {
      if (url === '/api/admin/workspace/delete') {
        return {
          workspace: { id: 'w1', name: 'Alpha', slug: 'alpha', planId: FREE_PLAN, state: ACTIVE },
          pending: { id: 'd1', scheduledAt: scheduledFor, scheduledFor, requestedBy: 'm1' },
        }
      }
      return { workspaces: [] }
    })
    render(
      <DangerZonePanel
        workspaceId="w1"
        workspaceName="Alpha"
        members={[{ id: 'm1', role: OWNER, state: ACTIVE }] as unknown as MemberListEntry[]}
        selfMemberId="m1"
        t={((key: string) => key) as never}
        reload={() => {}}
      />,
    )
    const button = await screen.findByTestId('admin-delete-now')
    expect((button as HTMLButtonElement).disabled).toBe(true)
    // TextField forwards its input props, so the test id lands on the <input> itself.
    const field = screen.getByTestId('admin-delete-now-name') as HTMLInputElement
    fireEvent.change(field, { target: { value: 'Alpha' } })
    expect((button as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(button)
    await waitFor(() => expect(apiSend).toHaveBeenCalled())
    expect(apiSend).toHaveBeenCalledWith('/api/admin/workspace/delete/confirm', 'POST', {
      workspaceId: 'w1',
      actorId: 'm1',
      typedName: 'Alpha',
      freshConfirmation: true,
    })
  })
})
