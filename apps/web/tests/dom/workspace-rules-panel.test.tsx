/**
 * The workspace rules panel on /settings/admin (WS-1): it states what the one read says and sends
 * the owner's levers to the one route. It decides nothing itself.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn()
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...args),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import { WorkspaceRulesPanel, activityWords } from '../../src/components/admin/WorkspaceRulesPanel'

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}:${JSON.stringify(params)}` : key

const rules = (over: Record<string, unknown> = {}) => ({
  state: {
    banner: { state: 'active', reasonWords: null, stillWorks: [], endsAtMs: null },
    notice: null,
    acceptsHostedWork: true,
    readsAndExportsWork: true,
    deletionMayStart: true,
    retentionPaused: false,
    memberDeleteRefusal: null,
  },
  deletion: { scheduled: false, notice: null, publicSurfaces: [], publicAnswer: null },
  members: {
    rows: [
      {
        fields: { id: 'm1', displayName: 'Mona', role: 'owner' },
        activity: { step: 'week', daysAgo: 15, lastActiveDay: '2026-11-19', label: 'x' },
      },
      { fields: { id: 'm2', displayName: 'Omar', role: 'viewer' }, activity: null },
    ],
    activityDefinition: '',
    minAggregateSize: 5,
    oversight: '',
    leakedFields: [],
  },
  terms: {
    current: { version: 2, text: 't', setBy: 'm1', setAt: '' },
    acceptedCurrent: 1,
    activeMembers: 2,
    pendingMemberIds: ['m2'],
    record: { answers: [], doesNotAnswer: [] },
  },
  ...over,
})

beforeEach(() => {
  apiGet.mockReset()
  apiSend.mockClear()
})
afterEach(cleanup)

describe('WorkspaceRulesPanel', () => {
  it('states the active state, the coarse activity and what a viewer may not see', async () => {
    apiGet.mockResolvedValue(rules())
    render(<WorkspaceRulesPanel workspaceId="ws1" t={t} />)
    await screen.findByText('s6e.rules.state.active')
    expect(screen.getByText('s6e.rules.activity.weeks:{"count":2}')).toBeTruthy()
    expect(screen.getByText('s6e.rules.activity.hidden')).toBeTruthy()
    expect(screen.getByText(/s6e.rules.terms.accepted/)).toBeTruthy()
  })

  it('a suspended workspace names what still works and offers the lift', async () => {
    apiGet.mockResolvedValue(
      rules({
        state: {
          ...rules().state,
          banner: {
            state: 'suspended',
            reasonWords: 'x',
            stillWorks: ['reading and searching', 'exporting your own data'],
            endsAtMs: null,
          },
          acceptsHostedWork: false,
        },
      }),
    )
    render(<WorkspaceRulesPanel workspaceId="ws1" t={t} />)
    await screen.findByText('s6e.rules.works.read')
    expect(screen.getByText('s6e.rules.works.export')).toBeTruthy()
    fireEvent.click(screen.getByText('s6e.rules.lift'))
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/admin/workspace-rules', 'POST', {
        workspaceId: 'ws1',
        action: 'lift',
      }),
    )
  })

  it('a deleting workspace says every public surface answers not found', async () => {
    apiGet.mockResolvedValue(
      rules({
        deletion: {
          scheduled: true,
          notice: 'x',
          publicSurfaces: [{ surface: 'join-link', state: 'not-found' }],
          publicAnswer: { status: 404, body: 'Not found.' },
        },
      }),
    )
    render(<WorkspaceRulesPanel workspaceId="ws1" t={t} />)
    await screen.findByText('s6e.rules.deletion.scheduled')
    expect(screen.getByText(/s6e.rules.surface.join-link/)).toBeTruthy()
  })

  it('saves new terms through the one route', async () => {
    apiGet.mockResolvedValue(rules())
    render(<WorkspaceRulesPanel workspaceId="ws1" t={t} />)
    const box = await screen.findByLabelText('s6e.rules.terms.label')
    fireEvent.change(box, { target: { value: 'Be kind.' } })
    fireEvent.click(screen.getByText('s6e.rules.terms.save'))
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/admin/workspace-rules', 'POST', {
        workspaceId: 'ws1',
        action: 'set-terms',
        text: 'Be kind.',
      }),
    )
  })
})

describe('activityWords', () => {
  it('rounds to day, week and month and never finer', () => {
    expect(activityWords({ step: 'day', daysAgo: 0 }, t)).toBe('s6e.rules.activity.today')
    expect(activityWords({ step: 'day', daysAgo: 1 }, t)).toBe('s6e.rules.activity.yesterday')
    expect(activityWords({ step: 'month', daysAgo: 65 }, t)).toContain('"count":2')
  })
})
