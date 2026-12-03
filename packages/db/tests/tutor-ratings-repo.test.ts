/** Ratings in the database (SOC-403): one score per side, a seven-day window, an aggregate only. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let S: typeof import('../src/repos/tutor-sessions')
let db: import('../src/index').LearningHubDB
let schema: typeof import('../src/schema')

const END = Date.UTC(2026, 11, 1, 16, 0)
const NOW = END + 3_600_000
const WEEK = 7 * 86_400_000

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-trate-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  schema = await import('../src/schema')
  for (const t of [schema.tutorSessions, schema.sessionFollowups, schema.sessionNotes]) {
    db.delete(t).run()
  }
  S = await import('../src/repos/tutor-sessions')
})

const session = (id: string, learner: string, tutor = 'tom', endsAt = END) =>
  db
    .insert(schema.tutorSessions)
    .values({
      id,
      tutor,
      learner,
      course: 'Math',
      startsAt: endsAt - 1_800_000,
      endsAt,
      createdAt: endsAt - 86_400_000,
    })
    .run()

const rate = (id: string, by: string, score: number, now = NOW) =>
  S.rateSession({ id, by, score, now }, db)

describe('writing a rating', () => {
  it('takes a score from each side after the session and refuses it before', () => {
    session('s1', 'lee')
    expect(rate('s1', 'lee', 5, END - 1)).toEqual({
      ok: false,
      error: { code: 'not_after_session' },
    })
    expect(rate('s1', 'lee', 5)).toEqual({ ok: true, ratedAt: NOW })
    expect(rate('s1', 'tom', 4)).toEqual({ ok: true, ratedAt: NOW })
    const row = db.select().from(schema.tutorSessions).all()[0]
    expect(row).toMatchObject({
      learnerRating: 5,
      tutorRating: 4,
      learnerRatedAt: NOW,
      tutorRatedAt: NOW,
    })
  })

  it('refuses a score outside 1 to 5 and anyone outside the session', () => {
    session('s1', 'lee')
    expect(rate('s1', 'lee', 0)).toEqual({ ok: false, error: { code: 'bad_score' } })
    expect(rate('s1', 'lee', 6)).toEqual({ ok: false, error: { code: 'bad_score' } })
    expect(rate('s1', 'zed', 5)).toEqual({ ok: false, error: { code: 'not_party' } })
    expect(rate('missing', 'lee', 5)).toEqual({ ok: false, error: { code: 'not_found' } })
  })

  it('lets a rating be corrected inside seven days and refuses it after', () => {
    session('s1', 'lee')
    rate('s1', 'lee', 3)
    expect(rate('s1', 'lee', 5, END + WEEK)).toEqual({ ok: true, ratedAt: END + WEEK })
    expect(rate('s1', 'lee', 1, END + WEEK + 1)).toEqual({
      ok: false,
      error: { code: 'edit_window_closed' },
    })
    const row = db.select().from(schema.tutorSessions).all()[0]
    expect(row.learnerRating).toBe(5)
  })
})

describe('the aggregate', () => {
  it('shows nothing for a tutor with two ratings, and an average at three', () => {
    session('s1', 'l1')
    session('s2', 'l2')
    rate('s1', 'l1', 5)
    rate('s2', 'l2', 3)
    expect(S.tutorRatingAggregate('tom', db)).toBeNull()

    session('s3', 'l3')
    rate('s3', 'l3', 4)
    expect(S.tutorRatingAggregate('tom', db)).toEqual({ average: 4, count: 3 })
  })

  it('is bounded at two, three and four ratings and never exposes a score', () => {
    session('s0', 'l1')
    session('s1', 'l2')
    rate('s0', 'l1', 5)
    rate('s1', 'l2', 3)
    expect(S.tutorRatingAggregate('tom', db)).toBeNull()

    session('s2', 'l3')
    rate('s2', 'l3', 4)
    expect(S.tutorRatingAggregate('tom', db)).toEqual({ average: 4, count: 3 })

    session('s3', 'l4')
    rate('s3', 'l4', 2)
    expect(S.tutorRatingAggregate('tom', db)).toEqual({ average: 3.5, count: 4 })
    expect(S.tutorRatingAggregate('nobody', db)).toBeNull()
  })

  it('counts each side separately', () => {
    for (const [i, learner] of ['l1', 'l2', 'l3'].entries()) {
      session(`s${i}`, learner)
      rate(`s${i}`, 'tom', 5)
      rate(`s${i}`, learner, 2)
    }
    expect(S.tutorRatingAggregate('tom', db)).toEqual({ average: 2, count: 3 })
    // One tutor rating on this learner is below the minimum, so nothing is shown for them either.
    expect(S.learnerRatingAggregate('l1', db)).toBeNull()
  })
})

describe('no read hands out a rating', () => {
  it('keeps scores off the session list and the session view', () => {
    session('s1', 'lee')
    rate('s1', 'lee', 5)
    const listed = S.listSessionsFor('lee', NOW, db)
    expect(JSON.stringify(listed)).not.toContain('rating')
    const view = S.sessionView('s1', 'lee', NOW, db)
    expect(JSON.stringify(view)).not.toContain('rating')
    expect(view && 'learnerRating' in view).toBe(false)
  })
})
