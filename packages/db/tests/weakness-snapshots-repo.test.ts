/** Migration 334 and the weakness snapshot repository (spec 46.06 MTC-605). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, setDb, weaknessSnapshotsRepo as repo, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const day1 = new Date('2026-12-01T10:00:00Z')
const day1Later = new Date('2026-12-01T20:00:00Z')
const day2 = new Date('2026-12-02T09:00:00Z')
const counts = (over: Partial<repo.WeaknessCounts> = {}): repo.WeaknessCounts => ({
  totalCards: 200,
  leechCount: 6,
  overconfidentCards: 4,
  leechThreshold: 8,
  ...over,
})

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'wks-')), 'db.sqlite') })
  setDb(db)
})

describe('334 weakness snapshots', () => {
  it('registers the migration once, in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 334)).toHaveLength(1)
  })

  it('stores the counts under the UTC day', () => {
    const s = repo.recordSnapshot('owner-a', counts(), { db, now: day1 })
    expect(s.day).toBe('2026-12-01')
    expect(s.takenAt).toBe(day1.toISOString())
    expect(s.leechCount).toBe(6)
  })

  it('replaces a second snapshot of the same day instead of stacking', () => {
    repo.recordSnapshot('owner-a', counts({ leechCount: 6 }), { db, now: day1 })
    repo.recordSnapshot('owner-a', counts({ leechCount: 5 }), { db, now: day1Later })
    const rows = repo.listSnapshots('owner-a', 10, { db })
    expect(rows).toHaveLength(1)
    expect(rows[0]?.leechCount).toBe(5)
    expect(rows[0]?.takenAt).toBe(day1Later.toISOString())
  })

  it('lists newest first and never another owner', () => {
    repo.recordSnapshot('owner-a', counts(), { db, now: day1 })
    repo.recordSnapshot('owner-a', counts({ leechCount: 3 }), { db, now: day2 })
    repo.recordSnapshot('owner-b', counts({ leechCount: 99 }), { db, now: day2 })
    expect(repo.listSnapshots('owner-a', 10, { db }).map((r) => r.day)).toEqual([
      '2026-12-02',
      '2026-12-01',
    ])
    expect(repo.getSnapshot('owner-a', '2026-12-02', { db })?.leechCount).toBe(3)
    expect(repo.getSnapshot('owner-b', '2026-12-01', { db })).toBeUndefined()
  })

  it('clamps negative and fractional counts and caps the list', () => {
    const s = repo.recordSnapshot('owner-a', counts({ leechCount: -4, totalCards: 10.9 }), {
      db,
      now: day1,
    })
    expect(s.leechCount).toBe(0)
    expect(s.totalCards).toBe(10)
    expect(repo.listSnapshots('owner-a', 100000, { db }).length).toBeLessThanOrEqual(repo.MAX_LIST)
  })

  // #8234: a count with no scope in it cannot be read back, so the row says which workspace the card
  // counts measured. null is the install's own curriculum, which is what every older row meant.
  it('records the workspace the card counts were taken over', () => {
    const s = repo.recordSnapshot('owner-a', counts({ workspaceId: 'ws-1' }), { db, now: day1 })
    expect(s.workspaceId).toBe('ws-1')
    expect(repo.getSnapshot('owner-a', '2026-12-01', { db })?.workspaceId).toBe('ws-1')
    const later = repo.recordSnapshot('owner-a', counts({ workspaceId: null }), { db, now: day1Later })
    expect(later.workspaceId).toBeNull()
    expect(repo.listSnapshots('owner-a', 10, { db })).toHaveLength(1)
  })
})
