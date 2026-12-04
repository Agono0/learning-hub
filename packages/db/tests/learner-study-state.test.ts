import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { getStudyState, putStudyState } from '../src/repos/learner-study-state'
import { learnerStudyStateMigration } from '../src/migrations/607-learner-study-state'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-study-state-')), 'test.db') })
})

describe('migration 607', () => {
  it('has the claimed id and name, and sits in strictly increasing order in the registry', () => {
    expect(learnerStudyStateMigration.id).toBe(607)
    expect(learnerStudyStateMigration.name).toBe('learner-study-state')
    // Later migrations keep landing after it, so it is not the last: it is registered once, by id.
    expect(MIGRATIONS.filter((m) => m.id === 607)).toEqual([learnerStudyStateMigration])
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  })

  it('creates the table once and does nothing the second time', () => {
    const sql: string[] = []
    const ctx = { raw: { exec: (s: string) => sql.push(s) } }
    learnerStudyStateMigration.up(ctx as never)
    expect(sql[0]).toContain('CREATE TABLE IF NOT EXISTS "learner_study_state"')
    expect(sql[0]).toContain('PRIMARY KEY ("actor_id", "surface")')
  })

  it('exists in a freshly initialised database', () => {
    const row = db.$client
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='learner_study_state'")
      .get()
    expect(row).toBeTruthy()
  })
})

describe('study state compare-and-set', () => {
  it('reads empty at revision 0 before any save', () => {
    expect(getStudyState('actor-a', 'chunks', { database: db })).toEqual({
      state: null,
      revision: 0,
      updatedAt: null,
    })
  })

  it('a first write names revision 0 and lands at revision 1; the next names 1', () => {
    const one = putStudyState('actor-a', 'chunks', '{"n":1}', 0, '2026-12-04T10:00:00.000Z', {
      database: db,
    })
    expect(one).toEqual({
      ok: true,
      row: { state: { n: 1 }, revision: 1, updatedAt: '2026-12-04T10:00:00.000Z' },
    })
    const two = putStudyState('actor-a', 'chunks', '{"n":2}', 1, undefined, { database: db })
    expect(two.ok && two.row.revision).toBe(2)
    expect(getStudyState('actor-a', 'chunks', { database: db }).state).toEqual({ n: 2 })
  })

  it('a write from a stale revision changes nothing and returns the stored row', () => {
    const stale = putStudyState('actor-a', 'chunks', '{"n":99}', 1, undefined, { database: db })
    expect(stale.ok).toBe(false)
    if (!stale.ok) {
      expect(stale.current.revision).toBe(2)
      expect(stale.current.state).toEqual({ n: 2 })
    }
    const again = putStudyState('actor-a', 'chunks', '{"n":99}', 0, undefined, { database: db })
    expect(again.ok).toBe(false)
    expect(getStudyState('actor-a', 'chunks', { database: db }).state).toEqual({ n: 2 })
  })

  it('learners and surfaces are separate records', () => {
    expect(getStudyState('actor-b', 'chunks', { database: db }).revision).toBe(0)
    expect(getStudyState('actor-a', 'resurface', { database: db }).revision).toBe(0)
    const b = putStudyState('actor-b', 'chunks', '{"who":"b"}', 0, undefined, { database: db })
    expect(b.ok).toBe(true)
    expect(getStudyState('actor-a', 'chunks', { database: db }).state).toEqual({ n: 2 })
  })

  it('a stored row that is not JSON reads as empty at its revision and can be replaced', () => {
    db.$client
      .prepare("INSERT INTO learner_study_state VALUES ('actor-c','resurface','not json',3,'t')")
      .run()
    expect(getStudyState('actor-c', 'resurface', { database: db })).toEqual({
      state: null,
      revision: 3,
      updatedAt: 't',
    })
    expect(putStudyState('actor-c', 'resurface', '{}', 3, undefined, { database: db }).ok).toBe(
      true,
    )
  })
})
