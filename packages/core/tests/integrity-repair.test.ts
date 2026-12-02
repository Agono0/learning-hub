import { describe, expect, it } from 'vitest'

import {
  MAX_REPAIR_ROWS,
  REPAIR_ACTIONS,
  planRepair,
  recordRepair,
  recurrences,
} from '../src/integrity/repair'

const AT = '2026-12-01T00:00:00.000Z'

describe('REL-1004 repair with a record and a limit', () => {
  it('gives each kind exactly one action and no generic path', () => {
    expect(Object.keys(REPAIR_ACTIONS).sort()).toEqual(['count-mismatch', 'duplicate', 'orphan'])
  })

  it('caps a repair at 100 rows and counts the batches', () => {
    const plan = planRepair({
      kind: 'orphan',
      findingCount: 250,
      actor: 'sara',
      reason: 'relink orphans after the delete path fix',
      deletesRows: false,
    })
    expect(MAX_REPAIR_ROWS).toBe(100)
    expect(plan).toMatchObject({ ok: true, rows: 100, batches: 3 })
  })

  it('needs a person and a reason', () => {
    const base = {
      kind: 'orphan' as const,
      findingCount: 1,
      actor: '',
      reason: 'relink orphans after the delete path fix',
      deletesRows: false,
    }
    expect(planRepair(base)).toMatchObject({ ok: false, reason: 'no-actor' })
    expect(planRepair({ ...base, actor: 'sara', reason: 'fix' })).toMatchObject({
      ok: false,
      reason: 'no-reason',
    })
  })

  it('needs a second confirmation with the count when the repair deletes rows', () => {
    const base = {
      kind: 'duplicate' as const,
      findingCount: 12,
      actor: 'sara',
      reason: 'remove duplicate certificates after the fix',
      deletesRows: true,
    }
    expect(planRepair(base)).toMatchObject({ ok: false, reason: 'second-confirmation-missing' })
    expect(planRepair({ ...base, confirmedRowCount: 11 })).toMatchObject({
      ok: false,
      reason: 'confirmation-does-not-match',
    })
    expect(planRepair({ ...base, confirmedRowCount: 12 }).ok).toBe(true)
  })

  it('counts the rows it must leave alone', () => {
    const plan = planRepair({
      kind: 'orphan',
      findingCount: 3,
      actor: 'sara',
      reason: 'relink orphans after the delete path fix',
      deletesRows: false,
      exemptRowIds: ['r1', 'r2'],
    })
    expect(plan).toMatchObject({ ok: true, exemptRows: 2 })
  })

  it('records the after count from a re-run of the check', () => {
    const record = recordRepair(
      {
        kind: 'orphan',
        findingCount: 4,
        actor: 'sara',
        reason: 'relink orphans after the delete path fix',
        deletesRows: false,
      },
      { afterCount: 0, createdAt: AT },
    )
    expect(record).toMatchObject({ beforeCount: 4, afterCount: 0 })
  })

  it('counts a finding that comes back as a recurrence', () => {
    const record = (afterCount: number) =>
      recordRepair(
        {
          kind: 'duplicate',
          findingCount: 2,
          actor: 'sara',
          reason: 'remove duplicate certificates after the fix',
          deletesRows: false,
        },
        { afterCount, createdAt: AT },
      )
    expect(recurrences([record(0), record(1), record(0)])).toEqual({ duplicate: 1 })
  })
})
