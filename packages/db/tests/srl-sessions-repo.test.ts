/** Migration 331 and the srl_sessions repository. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, setDb, srlSessionsRepo as repo, type LearningHubDB } from '../src/index'

let db: LearningHubDB

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'srl-')), 'db.sqlite') })
  setDb(db)
})

const row = (ownerId: string, maturityIndex: number) => ({
  ownerId,
  forethoughtScore: 0.5,
  volitionalScore: 0.5,
  attributionScore: 0.5,
  selfEvaluationScore: 0.5,
  accurateAttribution: true,
  maturityIndex,
  tier: 'emerging_regulator',
  goalAttainment: 0,
})

describe('331 srl sessions', () => {
  it('is registered once and in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 331)).toHaveLength(1)
  })

  it('stores a session and reads it back for its owner only', () => {
    const saved = repo.recordSrlSession(row('owner-a', 0.5), {
      db,
      now: new Date('2026-12-01T10:00:00Z'),
    })
    expect(saved.createdAt).toBe('2026-12-01T10:00:00.000Z')
    expect(saved.accurateAttribution).toBe(true)
    expect(repo.getSrlSession('owner-a', saved.id, { db })?.id).toBe(saved.id)
    expect(repo.getSrlSession('owner-b', saved.id, { db })).toBeUndefined()
    expect(repo.listSrlSessions('owner-b', { db })).toEqual([])
  })

  it('lists newest first and gives the index series oldest first', () => {
    const at = (h: number) => new Date(`2026-12-01T${String(h).padStart(2, '0')}:00:00Z`)
    repo.recordSrlSession(row('o', 0.4), { db, now: at(8) })
    repo.recordSrlSession(row('o', 0.5), { db, now: at(9) })
    repo.recordSrlSession(row('o', 0.7), { db, now: at(10) })
    expect(repo.listSrlSessions('o', { db }).map((r) => r.maturityIndex)).toEqual([0.7, 0.5, 0.4])
    expect(repo.srlIndexSeries('o', { db }).map((p) => p.maturityIndex)).toEqual([0.4, 0.5, 0.7])
    expect(repo.srlIndexSeries('o', { db, limit: 2 }).map((p) => p.maturityIndex)).toEqual([
      0.5, 0.7,
    ])
  })

  it('caps one read at the ceiling', () => {
    expect(repo.listSrlSessions('o', { db, limit: 100_000 })).toEqual([])
    expect(repo.SRL_SESSIONS_MAX_LIST).toBe(200)
  })
})
