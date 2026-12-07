/**
 * Three panels whose failure sentence had nothing to press (#2854 category B).
 *
 * Each drew its sentence and stopped. The sentences stay exactly as they were; each now carries a
 * retry beside it, and pressing it runs the read that failed again.
 *
 * `OperatorAreas` needs the workspace list and the areas as two separate reads behind one failure,
 * so its case proves the retry re-runs the read that actually failed rather than only the areas.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as enAk } from '@learning-hub/core/i18n/catalogs/lanes/s6ak-operator-areas'
import { en as enWeak } from '@learning-hub/core/i18n/catalogs/lanes/a11-weakness-history'
import { en as enL6 } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn(), apiDelete: vi.fn() }))

import { OperatorAreas } from '@/components/OperatorAreas'
import { WeaknessHistoryPanel } from '@/components/WeaknessHistoryPanel'
import { CardHistory } from '@/components/cards/CardHistory'

const areasPayload = {
  areas: {
    backups: {
      scheduleText: 'Every night at 04:00.',
      drillCadenceDays: 90,
      drill: {
        due: true,
        daysSince: null,
        note: 'No restore drill has been run for this workspace yet.',
      },
      screen: { lastSuccess: null },
    },
    duplicateWorkspace: {
      alwaysCarried: ['structure', 'settings'],
      neverCarried: ['members', 'api keys'],
      boundaries: { note: 'The copy is a copy.' },
    },
    offboarding: {
      steps: ['export', 'settle', 'delete', 'close'],
      purposes: {
        export: 'take the data out',
        settle: 'settle billing',
        delete: 'delete',
        close: 'close',
      },
    },
    runbooks: { jobs: 3, runbooks: 3, check: { ok: true } },
    signinHistory: {
      retentionDays: 180,
      notes: {
        retention: 'Sign-in history is kept for 180 days and then removed.',
        start: 'The record starts on 2026-06-01.',
        gaps: 'Where the exact ending was never recorded, the row says so.',
        deletion: 'Deleting the account deletes the history.',
      },
    },
    retention: {
      kinds: ['version_history', 'deleted_pages'],
      defaults: { version_history: 90 },
      normalized: { ok: false },
    },
    secrets: {
      coverage: { kindsWithoutARow: [], rowsMissingAFact: [], hybridRows: ['webhookSigning'] },
      rotationSteps: ['write_the_new_key', 'verify'],
      rehearsal: { due: false, everyMonths: 12 },
    },
    support: { keyAccess: { keyTables: [] }, refusals: ['revealingAMembersVaultContents'] },
    incidents: {
      classification: [{ kind: 'tlsCertificate', incident: true, personNotice: true }],
    },
    breakGlass: { reasons: ['customer_requested_restore'], maxHours: 8 },
  },
}

const grantsPayload = { grants: [], reasons: ['customer_requested_restore'], maxHours: 8 }

const withQuery = (node: React.ReactElement) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{node}</QueryClientProvider>
}

afterEach(() => {
  cleanup()
  get.mockReset()
})

describe('OperatorAreas', () => {
  it('keeps its sentence, offers the retry, and the retry re-reads the read that failed', async () => {
    let workspaceReads = 0
    let workspacesAnswer = false
    get.mockImplementation(async (path: string) => {
      if (path === '/api/workspaces') {
        workspaceReads += 1
        if (!workspacesAnswer) throw new Error('boom')
        return { workspaces: [{ id: 'w1', name: 'One' }] }
      }
      if (path === '/api/operator/areas') return areasPayload
      if (path === '/api/operator/grants') return grantsPayload
      return {}
    })
    render(<OperatorAreas />)

    expect(await screen.findByText(enAk['s6ak.areas.loadError']!)).toBeTruthy()
    const before = workspaceReads

    workspacesAnswer = true
    fireEvent.click(screen.getByRole('button', { name: enAk['s6ak.areas.retry']! }))

    await waitFor(() => expect(screen.queryByText(enAk['s6ak.areas.loadError']!)).toBeNull())
    await waitFor(() => expect(screen.getByText(enAk['s6ak.backups.title']!)).toBeTruthy())
    expect(workspaceReads).toBeGreaterThan(before)
  })
})

describe('WeaknessHistoryPanel', () => {
  const body = {
    ok: true,
    snapshots: [],
    trend: {
      points: 0,
      lastChecked: new Date().toISOString().slice(0, 10),
      leechCount: { latest: null, previous: null, delta: null, direction: 'flat' },
      overconfidentCards: { latest: null, previous: null, delta: null, direction: 'flat' },
    },
  }

  it('keeps its sentence, offers the retry, and the retry reads the history again', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (path: string) => {
      if (path === '/api/curriculum/skills/weakness-history') {
        reads += 1
        if (!answers) throw new Error('boom')
        return body
      }
      return {}
    })
    render(withQuery(<WeaknessHistoryPanel />))

    expect(await screen.findByText(enWeak['a11.weaknessHistory.failed']!)).toBeTruthy()
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: enWeak['a11.weaknessHistory.retry']! }))

    await waitFor(() =>
      expect(screen.queryByText(enWeak['a11.weaknessHistory.failed']!)).toBeNull(),
    )
    expect(reads).toBeGreaterThan(before)
  })
})

describe('CardHistory', () => {
  it('keeps its sentence, offers the retry, and the retry reads the history again', async () => {
    let reads = 0
    let answers = false
    get.mockImplementation(async (path: string) => {
      if (path.startsWith('/api/cards/1/history')) {
        reads += 1
        if (!answers) throw new Error('boom')
        return {
          limit: 20,
          offset: 0,
          total: 0,
          hasMore: false,
          rows: [],
          summary: { reviews: 0, undone: 0, medianTimeMs: null },
        }
      }
      return {}
    })
    render(<CardHistory cardId={1} />)
    fireEvent.click(screen.getByRole('button', { name: enL6['l6.cardHistory.toggle']! }))

    expect(await screen.findByText(enL6['l6.cardHistory.err']!)).toBeTruthy()
    const before = reads

    answers = true
    fireEvent.click(screen.getByRole('button', { name: enL6['l6.cardHistory.retry']! }))

    await waitFor(() => expect(screen.queryByText(enL6['l6.cardHistory.err']!)).toBeNull())
    expect(reads).toBeGreaterThan(before)
  })
})
