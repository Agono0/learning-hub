/** Migration 271 and the self-regulated learning session repository (spec 46.01 MTC-107). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, setDb, srlSessionsRepo as repo, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const t0 = new Date('2026-12-01T10:00:00Z')
const t1 = new Date('2026-12-01T11:00:00Z')
const t2 = new Date('2026-12-01T12:00:00Z')

const plan = (over: Record<string, unknown> = {}) => ({
  challengeId: 'distributed_systems_consensus',
  goalOrientation: 'mastery_approach',
  goalStatement: 'Finish the problem set with a written plan.',
  copes: {
    conditions: 'Silent room, 45 minutes blocked.',
    operations: 'Specify each invariant before proving it.',
    products: 'A TLA+ module per invariant.',
    evaluations: 'Re-read the proof for a missing case.',
    standards: 'Every invariant has a written proof.',
  },
  checkpointIds: ['cp-1', 'cp-2'],
  ...over,
})

const metrics = {
  cyclicalMaturityIndex: 0.78,
  maturityTier: 'strategic_regulator',
  forethoughtScore: 0.8,
  volitionalScore: 0.8,
  attributionScore: 0.7,
}

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'srl-')), 'db.sqlite') })
  setDb(db)
})

describe('272 srl sessions', () => {
  it('registers the migration once, in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 272)).toHaveLength(1)
  })

  it('opens a session with the plan the learner set', () => {
    const s = repo.startSession('owner-a', plan(), { db, now: t0 })
    expect(s.status).toBe('active')
    expect(s.startedAt).toBe(t0.toISOString())
    expect(s.completedAt).toBeNull()
    const stored = repo.getSession('owner-a', s.id, { db })
    expect(stored && repo.readPlan(stored).checkpointIds).toEqual(['cp-1', 'cp-2'])
    expect(stored && repo.readPlan(stored).copes.operations).toBe(
      'Specify each invariant before proving it.',
    )
  })

  it('lists newest first and never another owner', () => {
    const first = repo.startSession('owner-a', plan(), { db, now: t0 })
    const second = repo.startSession('owner-a', plan(), { db, now: t1 })
    repo.startSession('owner-b', plan(), { db, now: t2 })
    expect(repo.listSessions('owner-a', 10, { db }).map((r) => r.id)).toEqual([second.id, first.id])
    expect(repo.getSession('owner-a', second.id, { db })?.id).toBe(second.id)
    expect(repo.getSession('owner-b', second.id, { db })).toBeUndefined()
  })

  it('stores the metrics on completion and reads them back', () => {
    const s = repo.startSession('owner-a', plan(), { db, now: t0 })
    const done = repo.completeSession('owner-a', s.id, metrics, { db, now: t1 })
    expect(done.ok).toBe(true)
    if (!done.ok) return
    expect(done.alreadyCompleted).toBe(false)
    expect(done.session.status).toBe('completed')
    expect(done.session.completedAt).toBe(t1.toISOString())
    const read = repo.readMetrics(done.session)
    expect(read?.cyclicalMaturityIndex).toBe(0.78)
    expect(read?.maturityTier).toBe('strategic_regulator')
  })

  it('does not rewrite an index that was already stored', () => {
    const s = repo.startSession('owner-a', plan(), { db, now: t0 })
    repo.completeSession('owner-a', s.id, metrics, { db, now: t1 })
    const again = repo.completeSession(
      'owner-a',
      s.id,
      { ...metrics, cyclicalMaturityIndex: 0.1 },
      { db, now: t2 },
    )
    expect(again.ok).toBe(true)
    if (!again.ok) return
    expect(again.alreadyCompleted).toBe(true)
    expect(repo.readMetrics(again.session)?.cyclicalMaturityIndex).toBe(0.78)
  })

  it('reports a missing or foreign session as not found', () => {
    const s = repo.startSession('owner-a', plan(), { db, now: t0 })
    expect(repo.completeSession('owner-a', 'srls_missing', metrics, { db })).toEqual({
      ok: false,
      reason: 'not_found',
    })
    expect(repo.completeSession('owner-b', s.id, metrics, { db })).toEqual({
      ok: false,
      reason: 'not_found',
    })
  })
})
