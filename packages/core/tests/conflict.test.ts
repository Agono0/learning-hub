/** Conflict history (VRS-005): both sides kept 14 days, listed, restorable, counted, purged. */
import { describe, expect, it } from 'vitest'
import {
  CONFLICT_KEEP_DAYS,
  conflictCount,
  conflictExpiresAt,
  isConflictKept,
  keepResolvedConflict,
  listResolvedConflicts,
  purgeExpiredConflicts,
  restoreConflictSide,
  type ResolvedConflict,
} from '../src/history/conflict'

const DAY = 86_400_000
const T0 = Date.UTC(2026, 0, 1)

type Row = { title: string }

const conflict = (id: string, resolvedAt: number): ResolvedConflict<Row> =>
  keepResolvedConflict<Row>({
    id,
    recordKey: `highlights:${id}`,
    resolvedAt,
    local: { title: `local ${id}` },
    remote: { title: `remote ${id}` },
    winner: 'remote',
  })

describe('conflict history (VRS-005)', () => {
  it('keeps both sides for 14 days and purges at the expiry instant', () => {
    const c = conflict('a', T0)
    expect(CONFLICT_KEEP_DAYS).toBe(14)
    expect(conflictExpiresAt(c)).toBe(T0 + 14 * DAY)
    expect(isConflictKept(c, T0 + 14 * DAY - 1)).toBe(true)
    expect(isConflictKept(c, T0 + 14 * DAY)).toBe(false)
  })

  it('stores both sides exactly as given', () => {
    const c = conflict('a', T0)
    expect(c.local).toEqual({ title: 'local a' })
    expect(c.remote).toEqual({ title: 'remote a' })
    expect(c.winner).toBe('remote')
  })

  it('restores either side while the conflict is kept', () => {
    const list = [conflict('a', T0)]
    const now = T0 + DAY
    expect(restoreConflictSide(list, 'a', 'local', now)).toEqual({
      ok: true,
      value: { title: 'local a' },
    })
    expect(restoreConflictSide(list, 'a', 'remote', now)).toEqual({
      ok: true,
      value: { title: 'remote a' },
    })
  })

  it('refuses a restore after the 14 days, and an unknown id', () => {
    const list = [conflict('a', T0)]
    const after = T0 + 14 * DAY
    expect(restoreConflictSide(list, 'a', 'local', after)).toEqual({ ok: false, reason: 'expired' })
    expect(restoreConflictSide(list, 'zzz', 'local', T0)).toEqual({
      ok: false,
      reason: 'not_found',
    })
  })

  it('lists kept conflicts newest first and drops expired ones', () => {
    const list = [conflict('old', T0), conflict('new', T0 + 5 * DAY), conflict('mid', T0 + 2 * DAY)]
    const now = T0 + 14 * DAY + 1 // "old" has expired by now
    expect(listResolvedConflicts(list, now).map((c) => c.id)).toEqual(['new', 'mid'])
  })

  it('breaks a tie on resolvedAt by id, so the list order is stable', () => {
    const list = [conflict('b', T0), conflict('a', T0)]
    expect(listResolvedConflicts(list, T0).map((c) => c.id)).toEqual(['a', 'b'])
  })

  it('counts only the conflicts still kept', () => {
    const list = [conflict('a', T0), conflict('b', T0 + 10 * DAY)]
    expect(conflictCount(list, T0)).toBe(2)
    expect(conflictCount(list, T0 + 14 * DAY)).toBe(1)
    expect(conflictCount(list, T0 + 24 * DAY)).toBe(0)
  })

  it('splits kept and purged, and only the purged ones are for deletion', () => {
    const list = [conflict('old', T0), conflict('new', T0 + 10 * DAY)]
    const { kept, purged } = purgeExpiredConflicts(list, T0 + 14 * DAY)
    expect(kept.map((c) => c.id)).toEqual(['new'])
    expect(purged.map((c) => c.id)).toEqual(['old'])
    expect(list.map((c) => c.id)).toEqual(['old', 'new'])
  })

  it('keeps every conflict when the clock value is not a number', () => {
    const list = [conflict('a', T0)]
    const { kept, purged } = purgeExpiredConflicts(list, Number.NaN)
    expect(kept.map((c) => c.id)).toEqual(['a'])
    expect(purged).toEqual([])
    expect(conflictCount(list, Number.NaN)).toBe(1)
  })
})
