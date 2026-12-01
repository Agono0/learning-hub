/** Migrations 325 and 326 and the study sessions repository (PLN-132, PLN-133). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { initDb, setDb, studySessionsRepo as repo, type LearningHubDB } from '../src/index'

let db: LearningHubDB
const plan = (over: Record<string, unknown> = {}) => ({
  blockId: 'blk1' as string | null,
  courseId: 3 as number | null,
  deckId: 9 as number | null,
  minutes: 30,
  workMinutes: 25,
  breaksOffered: true,
  ...over,
})
const at = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 1, h, m))
const nowLate = at(20)

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'ss-')), 'db.sqlite') })
  setDb(db)
})

/** A finished session with known times, written through the public start and end calls. */
function finished(start: Date, end: Date, blockId: string | null = null) {
  const s = repo.startSession(plan({ blockId }), { db, now: start })
  const minutes = Math.round((end.getTime() - start.getTime()) / 60_000)
  return repo.endSession(
    s.id,
    { workMinutes: minutes, cardsDone: 5, intervalCount: 1 },
    { db, now: end },
  )!
}

describe('325 and 326 study sessions', () => {
  it('registers both migrations once, in order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    for (const id of [325, 326]) expect(MIGRATIONS.filter((m) => m.id === id)).toHaveLength(1)
  })

  it('records the block id and finds the open session for the block', () => {
    const s = repo.startSession(plan(), { db, now: at(8) })
    expect(s.blockId).toBe('blk1')
    expect(repo.findOpenForBlock('blk1', { db })?.id).toBe(s.id)
    repo.endSession(s.id, { workMinutes: 25, cardsDone: 10, intervalCount: 1 }, { db, now: at(9) })
    expect(repo.findOpenForBlock('blk1', { db })).toBeUndefined()
  })

  it('ending twice keeps the first result', () => {
    const s = repo.startSession(plan(), { db, now: at(8) })
    repo.endSession(s.id, { workMinutes: 25, cardsDone: 1, intervalCount: 1 }, { db, now: at(9) })
    const again = repo.endSession(
      s.id,
      { workMinutes: 99, cardsDone: 9, intervalCount: 9 },
      { db, now: at(10) },
    )
    expect(again?.minutes).toBe(25)
  })

  it('a correction writes an audit row with before and after values', () => {
    const s = finished(at(8), at(10))
    const r = repo.correctSession(
      s.id,
      { endedAt: at(8, 45).toISOString(), reason: 'forgot-timer', note: 'left it running' },
      { allowParallel: false },
      { db, now: nowLate },
    )
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.session.minutes).toBe(45)
    expect(r.session.corrected).toBe(true)
    const [edit] = repo.listEdits(s.id, { db })
    expect(JSON.parse(edit!.beforeJson)).toMatchObject({ minutes: 120, deleted: false })
    expect(JSON.parse(edit!.afterJson)).toMatchObject({ minutes: 45, deleted: false })
    expect(edit!.reason).toBe('forgot-timer')
  })

  it('refuses an overlap naming the other session, unless parallel work is on', () => {
    const a = finished(at(8), at(9))
    const b = finished(at(9, 30), at(10, 30))
    const input = { endedAt: at(10).toISOString(), reason: 'other' as const }
    const refused = repo.correctSession(a.id, input, { allowParallel: false }, { db, now: nowLate })
    expect(refused).toEqual({
      ok: false,
      reason: 'invalid',
      error: { code: 'overlap', with: [b.id] },
    })
    expect(repo.listEdits(a.id, { db })).toHaveLength(0)
    expect(repo.correctSession(a.id, input, { allowParallel: true }, { db, now: nowLate }).ok).toBe(
      true,
    )
  })

  it('deleting removes the minutes from the next read and keeps an audit row', () => {
    const s = finished(at(8), at(9))
    const range = { fromIso: at(0).toISOString(), toIso: at(23).toISOString() }
    expect(repo.listSessions(range, { db }).reduce((n, r) => n + r.minutes, 0)).toBe(60)
    const r = repo.correctSession(
      s.id,
      { delete: true, reason: 'wrong-session' },
      { allowParallel: false },
      { db, now: nowLate },
    )
    expect(r.ok).toBe(true)
    expect(repo.listSessions(range, { db })).toHaveLength(0)
    expect(repo.getSession(s.id, { db })).toBeUndefined()
    expect(JSON.parse(repo.listEdits(s.id, { db })[0]!.afterJson).deleted).toBe(true)
  })

  it('an unknown or deleted session is not found', () => {
    expect(
      repo.correctSession(
        'nope',
        { delete: true, reason: 'other' },
        { allowParallel: false },
        { db },
      ),
    ).toEqual({
      ok: false,
      reason: 'not_found',
    })
  })

  it('a correction never touches card scheduling', () => {
    const before = db.$client.prepare('SELECT count(*) AS n FROM revlog').get() as { n: number }
    const s = finished(at(8), at(9))
    repo.correctSession(
      s.id,
      { delete: true, reason: 'other' },
      { allowParallel: false },
      { db, now: nowLate },
    )
    const after = db.$client.prepare('SELECT count(*) AS n FROM revlog').get() as { n: number }
    expect(after.n).toBe(before.n)
  })
})
