/**
 * F13: a session record names its plan block and round-trips it; `interruptionsOn` sums a local
 * day's interruptions and ignores tombstones; the caller's endedEarly is kept.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  deleteSessionRecord,
  getSessionRecord,
  initDb,
  insertSessionRecord,
  interruptionsOn,
  listSessionRecords,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-blink-')), 'b.db') })
})

const run = (hour: number, extra: Record<string, unknown> = {}) => ({
  segments: [
    {
      startedAt: `2026-03-10T${String(hour).padStart(2, '0')}:00:00.000Z`,
      endedAt: `2026-03-10T${String(hour).padStart(2, '0')}:25:00.000Z`,
    },
  ],
  plannedMinutes: 25,
  breaks: 0,
  localDate: '2026-03-10',
  workspaceId: null,
  ...extra,
})

describe('session block link', () => {
  it('stores and returns the block id', () => {
    const rec = insertSessionRecord({ ...run(9), blockId: '540-600' }, db)
    expect(rec?.blockId).toBe('540-600')
    expect(getSessionRecord(rec!.id, null, db)?.blockId).toBe('540-600')
    expect(listSessionRecords(null, db).find((r) => r.id === rec!.id)?.blockId).toBe('540-600')
  })

  it('leaves block id null when none is given', () => {
    const rec = insertSessionRecord(run(10), db)
    expect(rec?.blockId).toBeUndefined()
    expect(getSessionRecord(rec!.id, null, db)?.blockId).toBeNull()
  })

  it('keeps a caller-stated endedEarly and interruptionsUntracked', () => {
    const rec = insertSessionRecord(run(11, { endedEarly: true, interruptionsUntracked: true }), db)
    const row = getSessionRecord(rec!.id, null, db)
    expect(row?.endedEarly).toBe(true)
    expect(row?.interruptionsUntracked).toBe(true)
  })
})

describe('interruptionsOn', () => {
  it('sums the day, ignores tombstones and other days', () => {
    const a = insertSessionRecord(
      run(12, { interruptions: { count: 2, totalAwaySeconds: 30, longestAwaySeconds: 20 } }),
      db,
    )
    insertSessionRecord(
      run(13, { interruptions: { count: 3, totalAwaySeconds: 30, longestAwaySeconds: 20 } }),
      db,
    )
    const gone = insertSessionRecord(
      run(14, { interruptions: { count: 5, totalAwaySeconds: 30, longestAwaySeconds: 20 } }),
      db,
    )
    insertSessionRecord(
      run(15, {
        localDate: '2026-03-11',
        interruptions: { count: 7, totalAwaySeconds: 30, longestAwaySeconds: 20 },
      }),
      db,
    )
    expect(a).not.toBeNull()
    const before = interruptionsOn('2026-03-10', null, db)
    deleteSessionRecord(gone!.id, null, db)
    expect(interruptionsOn('2026-03-10', null, db)).toBe(before - 5)
    expect(interruptionsOn('2026-03-12', null, db)).toBe(0)
  })
})
