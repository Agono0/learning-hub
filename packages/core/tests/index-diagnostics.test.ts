import { describe, expect, it } from 'vitest'
import {
  DIAGNOSTIC_VALUE_KEYS,
  actionOrder,
  diagnosticsAccess,
  diagnosticsActions,
  diagnosticsValues,
  failedPageRows,
  quarantineView,
  showsPageContent,
} from '../src/link-index/diagnostics'
import type { QuarantineRow } from '../src/link-index/recovery'

const full = {
  rows: 120,
  pages: 20,
  avgRows: 6,
  lagWrites: 2,
  lagSeconds: 45,
  lastBuildAt: 1000,
  lastPruneAt: 900,
  failedPages: 1,
  quarantinedRows: 3,
  measuredAt: 2000,
}

describe('values', () => {
  it('shows nine values with the time each was measured', () => {
    const values = diagnosticsValues(full)
    expect(values).toHaveLength(9)
    expect(values.map((value) => value.key)).toEqual([...DIAGNOSTIC_VALUE_KEYS])
    expect(values.every((value) => value.measuredAt === 2000)).toBe(true)
  })

  it('says a value is unavailable instead of showing zero', () => {
    const values = diagnosticsValues({ ...full, lagSeconds: null })
    const lag = values.find((value) => value.key === 'diagnostics.lag-seconds')!
    expect(lag.unavailable).toBe(true)
    expect(lag.value).toBeNull()
    expect(lag.note).toEqual({ key: 'diagnostics.unavailable' })
  })

  it('marks no value unavailable when every number is present', () => {
    expect(diagnosticsValues(full).every((value) => !value.unavailable)).toBe(true)
  })
})

describe('access', () => {
  it('lets an owner and an admin open the page', () => {
    expect(diagnosticsAccess('owner')).toEqual({ allowed: true })
    expect(diagnosticsAccess('admin')).toEqual({ allowed: true })
  })

  it('tells a member who can open it', () => {
    expect(diagnosticsAccess('member')).toEqual({
      allowed: false,
      note: { key: 'diagnostics.member-note' },
      contact: 'owner-or-admin',
    })
  })
})

describe('failed pages', () => {
  it('shows the title and the parse error with both actions', () => {
    expect(failedPageRows([{ pageId: 'p1', title: 'Alpha', error: 'unclosed embed' }])).toEqual([
      {
        pageId: 'p1',
        title: 'Alpha',
        error: 'unclosed embed',
        actions: ['open-page', 'reindex-page'],
      },
    ])
  })
})

describe('quarantine', () => {
  const at = 1_000_000
  const day = 24 * 60 * 60 * 1000
  const row: QuarantineRow = {
    id: 'q1',
    workspaceId: 'ws',
    row: '{}',
    reason: 'duplicate-row',
    quarantinedAt: at,
  }

  it('shows the reason, the date and the 30 day window', () => {
    const view = quarantineView([row], at)
    expect(view.rows[0]).toMatchObject({ id: 'q1', reason: 'duplicate-row', expired: false })
    expect(view.rows[0]!.actions).toEqual(['delete-row', 'keep-row'])
    expect(view.params.days).toBe(30)
  })

  it('marks a row expired after the window', () => {
    expect(quarantineView([row], at + 31 * day).rows[0]!.expired).toBe(true)
  })
})

describe('actions', () => {
  const actions = diagnosticsActions({ pages: 40, orphanRows: 12 })

  it('offers the three actions in order with prune last', () => {
    expect(actionOrder(actions)).toEqual(['reindex-page', 'rebuild-workspace', 'prune-orphans'])
  })

  it('states what each action will do and its estimate', () => {
    for (const action of actions) {
      expect(action.descriptionKey).toMatch(/^diagnostics\.action\./)
      expect(action.estimateKey).toMatch(/^diagnostics\.estimate\./)
    }
    expect(actions[1]!.estimate).toBe(40)
    expect(actions[2]!.estimate).toBe(12)
  })

  it('asks for confirmation only for the destructive action', () => {
    expect(actions.filter((action) => action.needsConfirm)).toEqual([
      expect.objectContaining({ action: 'prune-orphans', destructive: true }),
    ])
  })
})

describe('content', () => {
  it('never shows a page body or a link context line', () => {
    expect(showsPageContent()).toBe(false)
  })
})
