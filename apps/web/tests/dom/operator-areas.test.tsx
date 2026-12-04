/**
 * The operator areas and break-glass panel on /settings/operator (S6-AK, WS-2 + OPS-1): the
 * screen renders the areas the route assembles, opens a grant only with a reason and a second
 * person, and never shows a secret value.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiGet = vi.fn()
const apiSend = vi.fn<(path: string, method: string, body?: unknown) => Promise<unknown>>(
  async () => ({}),
)
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => (apiGet as (...a: unknown[]) => unknown)(...args),
    apiSend: (...args: unknown[]) =>
      (apiSend as (...a: unknown[]) => unknown)(...args),
  }
})

import { OperatorAreas } from '../../src/components/OperatorAreas'
import { en as enAk } from '@learning-hub/core/i18n/catalogs/lanes/s6ak-operator-areas'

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

function mockGets() {
  apiGet.mockImplementation((path: string) => {
    if (path === '/api/workspaces')
      return Promise.resolve({ workspaces: [{ id: 'w1', name: 'One' }] })
    if (path === '/api/operator/areas') return Promise.resolve(areasPayload)
    if (path === '/api/operator/grants')
      return Promise.resolve({ grants: [], reasons: ['customer_requested_restore'], maxHours: 8 })
    return Promise.reject(new Error(`unexpected ${path}`))
  })
}

describe('operator areas panel', () => {
  beforeEach(() => {
    apiGet.mockReset()
    apiSend.mockClear()
    mockGets()
  })
  afterEach(cleanup)

  it('renders every area from the route payload', async () => {
    render(<OperatorAreas />)
    await waitFor(() => expect(screen.getByText(enAk['s6ak.backups.title'])).toBeTruthy())
    for (const key of [
      enAk['s6ak.duplicate.title'],
      enAk['s6ak.offboarding.title'],
      enAk['s6ak.runbooks.title'],
      enAk['s6ak.signin.title'],
      enAk['s6ak.retention.title'],
      enAk['s6ak.secrets.title'],
      enAk['s6ak.support.title'],
      enAk['s6ak.incidents.title'],
      enAk['s6ak.grants.title'],
    ]) {
      expect(screen.getByText(key)).toBeTruthy()
    }
    expect(screen.getByText('Every night at 04:00.')).toBeTruthy()
    expect(screen.getByText(enAk['s6ak.runbooks.ok'])).toBeTruthy()
    expect(screen.getByText(enAk['s6ak.support.noKeys'])).toBeTruthy()
  })

  it('shows an empty grants list and opens one with a reason and a second person', async () => {
    render(<OperatorAreas />)
    await waitFor(() => expect(screen.getByText(enAk['s6ak.grants.empty'])).toBeTruthy())

    const open = screen.getByText(enAk['s6ak.grants.open']) as HTMLButtonElement
    expect(open.disabled).toBe(true)

    fireEvent.change(
      screen.getByText(enAk['s6ak.grants.reason']).parentElement!.querySelector('select')!,
      {
        target: { value: 'customer_requested_restore' },
      },
    )
    fireEvent.change(screen.getByPlaceholderText(enAk['s6ak.grants.approverHint']), {
      target: { value: 'second-operator' },
    })
    await waitFor(() =>
      expect((screen.getByText(enAk['s6ak.grants.open']) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    )

    fireEvent.click(screen.getByText(enAk['s6ak.grants.open']))
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/operator/grants', 'POST', {
        workspaceId: 'w1',
        reason: 'customer_requested_restore',
        hours: 1,
        approverId: 'second-operator',
      }),
    )
  })

  it('records a read through the grant endpoint and shows the used flag', async () => {
    const grant = {
      id: 'g1',
      operatorId: 'operator-one',
      approverId: 'second-operator',
      reason: 'customer_requested_restore',
      openedAt: '2026-12-04T18:00:00.000Z',
      expiresAt: '2026-12-04T22:00:00.000Z',
      summary: { used: false },
    }
    let used = false
    apiGet.mockImplementation((path: string) => {
      if (path === '/api/workspaces')
        return Promise.resolve({ workspaces: [{ id: 'w1', name: 'One' }] })
      if (path === '/api/operator/areas') return Promise.resolve(areasPayload)
      if (path === '/api/operator/grants')
        return Promise.resolve({
          grants: [{ ...grant, summary: { used } }],
          reasons: ['customer_requested_restore'],
          maxHours: 8,
        })
      return Promise.reject(new Error(`unexpected ${path}`))
    })
    apiSend.mockImplementation(async (path: string, _method: string, body: unknown) => {
      if (path === '/api/operator/grants/reads') {
        used = true
        return {}
      }
      throw new Error(`unexpected send ${path} ${JSON.stringify(body)}`)
    })

    render(<OperatorAreas />)
    await waitFor(() => expect(screen.getByText(enAk['s6ak.grants.unused'])).toBeTruthy())

    fireEvent.click(screen.getByText(enAk['s6ak.grants.recordRead']))
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('/api/operator/grants/reads', 'POST', {
        workspaceId: 'w1',
        grantId: 'g1',
      }),
    )
    await waitFor(() => expect(screen.getByText(enAk['s6ak.grants.used'])).toBeTruthy())
  })

  it('renders no secret value anywhere', async () => {
    const { container } = render(<OperatorAreas />)
    await waitFor(() => expect(screen.getByText(enAk['s6ak.secrets.title'])).toBeTruthy())
    expect(container.textContent).not.toMatch(/BEGIN [A-Z ]*PRIVATE KEY/)
    expect(screen.getByText(enAk['s6ak.secrets.noValues'])).toBeTruthy()
    expect(screen.getByText(enAk['s6ak.areas.noSecrets'])).toBeTruthy()
  })
})
