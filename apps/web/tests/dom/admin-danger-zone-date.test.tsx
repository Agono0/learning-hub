/**
 * A scheduled deletion's date is the reader's date, not the UTC day of the stored instant.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { MemberListEntry } from '@learning-hub/core/workspace'
import { formatMoment } from '@/lib/app-locale'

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
          workspace: { id: 'w1', name: 'Alpha', slug: 'alpha', planId: 'free', state: 'active' },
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
