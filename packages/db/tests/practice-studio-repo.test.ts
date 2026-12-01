/** Migrations 337 and 338 and the practice studio repository. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { practiceControlsSchema } from '@learning-hub/core/practice-studio'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, practiceStudioRepo as repo, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const t0 = new Date('2026-12-01T10:00:00Z')
const t1 = new Date('2026-12-01T11:00:00Z')
const controls = (over: Record<string, unknown> = {}) => practiceControlsSchema.parse(over)
const answer = (score: number, itemKey = 'q') => ({
  itemKey,
  score,
  hintsUsed: 0,
  latencyMs: 30_000,
})

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'ps-')), 'db.sqlite') })
  setDb(db)
})

describe('337 and 338 practice studio', () => {
  it('registers both migrations once, in order, inside the A12 block', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    for (const id of [337, 338]) expect(MIGRATIONS.filter((m) => m.id === id)).toHaveLength(1)
  })

  it('starts a session with the controls stored as asked', () => {
    const s = repo.startSession(
      'owner-a',
      { studio: 'free-recall', topic: 'Krebs cycle', controls: controls({ scaffoldStage: 1 }) },
      { db, now: t0 },
    )
    expect(s.status).toBe('active')
    expect(s.startedAt).toBe(t0.toISOString())
    expect(repo.getSession('owner-a', s.id, { db })?.controls.scaffoldStage).toBe(1)
  })

  it('records attempts in order and stops at the item count', () => {
    const s = repo.startSession(
      'owner-a',
      { studio: 'pretest', topic: 't', controls: controls({ itemCount: 2 }) },
      { db },
    )
    const a = repo.recordAttempt('owner-a', s.id, answer(1), { db })
    const b = repo.recordAttempt('owner-a', s.id, answer(0.5), { db })
    const c = repo.recordAttempt('owner-a', s.id, answer(0.5), { db })
    expect(a).toMatchObject({ ok: true, remaining: 1 })
    expect(b).toMatchObject({ ok: true, remaining: 0 })
    expect(c).toEqual({ ok: false, reason: 'session_full' })
    expect(repo.getSession('owner-a', s.id, { db })?.attempts.map((x) => x.seq)).toEqual([1, 2])
  })

  it('treats another owner as not found for every operation', () => {
    const s = repo.startSession(
      'owner-a',
      { studio: 'interference', topic: 't', controls: controls() },
      { db },
    )
    expect(repo.getSession('owner-b', s.id, { db })).toBeUndefined()
    expect(repo.recordAttempt('owner-b', s.id, answer(1), { db })).toEqual({
      ok: false,
      reason: 'not_found',
    })
    expect(repo.completeSession('owner-b', s.id, { db })).toEqual({
      ok: false,
      reason: 'not_found',
    })
    expect(repo.listSessions('owner-b', { db })).toEqual([])
    expect(repo.getSession('owner-a', s.id, { db })?.session.status).toBe('active')
  })

  it('completes once, stores the evaluation, and refuses later attempts', () => {
    const s = repo.startSession(
      'owner-a',
      { studio: 'free-recall', topic: 't', controls: controls() },
      { db },
    )
    for (const score of [1, 1, 0.9, 1]) repo.recordAttempt('owner-a', s.id, answer(score), { db })
    const done = repo.completeSession('owner-a', s.id, { db, now: t1 })
    expect(done.ok && done.alreadyCompleted).toBe(false)
    expect(done.ok && done.view.evaluation?.move).toBe('fade')
    expect(done.ok && done.view.session.completedAt).toBe(t1.toISOString())
    const again = repo.completeSession('owner-a', s.id, {
      db,
      now: new Date('2026-12-02T00:00:00Z'),
    })
    expect(again.ok && again.alreadyCompleted).toBe(true)
    expect(again.ok && again.view.session.completedAt).toBe(t1.toISOString())
    expect(repo.recordAttempt('owner-a', s.id, answer(1), { db })).toEqual({
      ok: false,
      reason: 'completed',
    })
  })

  it('lists newest first, filters by studio and caps the limit', () => {
    repo.startSession(
      'owner-a',
      { studio: 'free-recall', topic: 'old', controls: controls() },
      { db, now: t0 },
    )
    repo.startSession(
      'owner-a',
      { studio: 'pretest', topic: 'new', controls: controls() },
      { db, now: t1 },
    )
    expect(repo.listSessions('owner-a', { db }).map((r) => r.topic)).toEqual(['new', 'old'])
    expect(repo.listSessions('owner-a', { db, studio: 'free-recall' }).map((r) => r.topic)).toEqual(
      ['old'],
    )
    expect(repo.listSessions('owner-a', { db, limit: 1 })).toHaveLength(1)
  })

  it('falls back to default controls when the stored json is unreadable', () => {
    const s = repo.startSession(
      'owner-a',
      { studio: 'pretest', topic: 't', controls: controls() },
      { db },
    )
    db.$client
      .prepare('UPDATE practice_studio_sessions SET controls_json = ? WHERE id = ?')
      .run('{not json', s.id)
    expect(repo.getSession('owner-a', s.id, { db })?.controls.loadBudget).toBe(4)
  })
})
