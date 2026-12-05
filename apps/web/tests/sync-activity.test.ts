import { describe, expect, it } from 'vitest'
import {
  describeConflictGroup,
  describeReport,
  groupConflicts,
  sourceLabel,
  type MergeConflictView,
  type MergeReportView,
} from '../src/lib/sync-activity'

const base: MergeReportView = {
  id: 'r',
  at: 1,
  source: 'cloud-pull',
  ok: true,
  tablesProcessed: 12,
  inserted: 0,
  updated: 0,
  tombstoned: 0,
  rescheduledCards: 0,
  error: null,
}

describe('describeReport', () => {
  it('lists only the non-zero counts', () => {
    expect(describeReport({ ...base, inserted: 3, updated: 1 })).toBe(
      '3 added, 1 updated across 12 tables',
    )
    expect(describeReport({ ...base, rescheduledCards: 1, tablesProcessed: 1 })).toBe(
      '1 card rescheduled across 1 table',
    )
  })
  it('says so when nothing changed', () => {
    expect(describeReport(base)).toBe('Already in sync (12 tables checked)')
  })
  it('shows a refusal with its message and says nothing changed', () => {
    expect(describeReport({ ...base, ok: false, error: 'integrity check failed' })).toBe(
      'Refused: integrity check failed. Nothing was changed.',
    )
  })
  it('labels sources', () => {
    expect(sourceLabel('restore-merge')).toBe('File merge')
    expect(sourceLabel('cloud-sync')).toBe('Cloud sync')
  })
})

describe('groupConflicts', () => {
  const c = (
    table: string,
    winner: 'incoming' | 'local',
    columns: string[],
  ): MergeConflictView => ({
    id: Math.random().toString(),
    reportId: null,
    at: 1,
    table,
    winner,
    columns,
    incomingAt: '2',
    localAt: '1',
  })
  it('groups by table, busiest first, with sorted unique columns', () => {
    const g = groupConflicts([
      c('quotes', 'local', ['text']),
      c('habits', 'incoming', ['name', 'color']),
      c('habits', 'local', ['name']),
      c('habits', 'incoming', ['color']),
    ])
    expect(g.map((x) => x.table)).toEqual(['habits', 'quotes'])
    expect(g[0]).toMatchObject({
      total: 3,
      incomingWon: 2,
      localWon: 1,
      columns: ['color', 'name'],
    })
  })
  it('describes who won', () => {
    expect(
      describeConflictGroup({
        table: 'q',
        total: 1,
        incomingWon: 0,
        localWon: 1,
        columns: ['text'],
      }),
    ).toBe("1 conflict, this device's version won. Fields: text")
    expect(
      describeConflictGroup({ table: 'q', total: 2, incomingWon: 1, localWon: 1, columns: ['a'] }),
    ).toBe("2 conflicts, 1 took the other device's version, 1 kept this device's. Fields: a")
  })
  it('returns nothing for no conflicts', () => {
    expect(groupConflicts([])).toEqual([])
  })
})
