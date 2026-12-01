/** A tutor stopping and returning: open requests declined, windows cleared, resume needs windows. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let V: typeof import('../src/repos/tutor-availability')
let Q: typeof import('../src/repos/tutor-requests')
let L: typeof import('../src/repos/tutor-lifecycle')
let db: import('../src/index').LearningHubDB
let schema: typeof import('../src/schema')

const NOW = Date.UTC(2026, 11, 20, 9, 0)

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tstop-')), 'a.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  schema = await import('../src/schema')
  for (const t of [
    schema.tutorStops,
    schema.tutorWindows,
    schema.tutorProfiles,
    schema.tutorRequests,
  ]) {
    db.delete(t).run()
  }
  V = await import('../src/repos/tutor-availability')
  Q = await import('../src/repos/tutor-requests')
  L = await import('../src/repos/tutor-lifecycle')
})

const withProfile = (alias = 'tom', paused = false) =>
  V.saveTutorProfile(
    { alias, zone: 'UTC', paused, courses: ['math'], taughtBefore: [], now: NOW },
    db,
  )

const withWindow = (id = 'w1') =>
  V.addTutorWindow({ id, alias: 'tom', weekday: 1, startMin: 540, endMin: 600 }, db)

const ask = (id: string, learner: string) =>
  Q.askForTutor(
    {
      id,
      learner,
      tutor: 'tom',
      course: 'math',
      rangeStart: NOW + 86_400_000,
      rangeEnd: NOW + 90_000_000,
      mode: 'single',
    },
    NOW,
    db,
  )

describe('stopTutoring', () => {
  it('declines the open requests with the reason and clears the windows', () => {
    withProfile()
    withWindow()
    ask('r1', 'ann')
    ask('r2', 'bob')
    const res = L.stopTutoring({ tutor: 'tom', now: NOW }, db)
    expect(res).toEqual({ ok: true, declinedCount: 2, stoppedAt: NOW })
    const rows = db.select().from(schema.tutorRequests).all()
    expect(rows).toHaveLength(2)
    expect(rows.every((r) => r.state === 'declined')).toBe(true)
    expect(rows.every((r) => r.declineReason === 'tutor_stopped')).toBe(true)
    expect(V.getTutorProfile('tom', db)).toMatchObject({ paused: true })
    expect(db.select().from(schema.tutorWindows).all()).toHaveLength(0)
  })

  it('refuses someone who has no tutor profile', () => {
    expect(L.stopTutoring({ tutor: 'nobody', now: NOW }, db)).toEqual({
      ok: false,
      error: { code: 'not_a_tutor' },
    })
  })

  it('records the stop in the history with no resume yet', () => {
    withProfile()
    L.stopTutoring({ tutor: 'tom', now: NOW }, db)
    const history = L.stopHistory('tom', db)
    expect(history).toHaveLength(1)
    expect(history[0]).toMatchObject({ tutor: 'tom', stoppedAt: NOW, declinedCount: 0 })
    expect(history[0]!.resumedAt).toBeNull()
  })
})

describe('resumeTutoring', () => {
  it('refuses a return with no windows set', () => {
    withProfile('tom', true)
    expect(L.resumeTutoring({ tutor: 'tom', now: NOW }, db)).toEqual({
      ok: false,
      error: { code: 'no_windows' },
    })
  })

  it('lists the tutor again once a window exists and stamps the return', () => {
    withProfile('tom')
    L.stopTutoring({ tutor: 'tom', now: NOW }, db)
    withWindow()
    expect(L.resumeTutoring({ tutor: 'tom', now: NOW + 1000 }, db)).toEqual({ ok: true })
    expect(V.getTutorProfile('tom', db)).toMatchObject({ paused: false })
    expect(L.stopHistory('tom', db)[0]!.resumedAt).toBe(NOW + 1000)
  })

  it('refuses someone who has no tutor profile', () => {
    expect(L.resumeTutoring({ tutor: 'nobody', now: NOW }, db)).toEqual({
      ok: false,
      error: { code: 'not_a_tutor' },
    })
  })
})
