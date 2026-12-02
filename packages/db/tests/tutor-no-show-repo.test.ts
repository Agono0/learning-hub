/** A learner who misses three sessions is paused from new requests; a cancellation never counts. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let A: typeof import('../src/repos/tutor-attendance')
let Q: typeof import('../src/repos/tutor-requests')
let S: typeof import('../src/repos/tutor-sessions')
let db: import('../src/index').LearningHubDB

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 20, 9, 0)

/** A session that ended `daysAgo` days ago, scheduled the day before it began. */
const past = (id: string, daysAgo: number, learner = 'ann') => {
  const startsAt = NOW - daysAgo * DAY
  S.scheduleSession(
    {
      id,
      tutor: 'tom',
      learner,
      course: 'math',
      topic: null,
      startsAt,
      endsAt: startsAt + 2_700_000,
    },
    startsAt - DAY,
    db,
  )
  return startsAt
}

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tnos-')), 'a.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  const schema = await import('../src/schema')
  for (const t of [
    schema.tutorSessionJoins,
    schema.tutorSessionCancellations,
    schema.tutorRequestCounters,
    schema.tutorWeeklyCaps,
    schema.tutorRequests,
    schema.tutorSessions,
  ]) {
    db.delete(t).run()
  }
  A = await import('../src/repos/tutor-attendance')
  Q = await import('../src/repos/tutor-requests')
  S = await import('../src/repos/tutor-sessions')
})

const join_ = (id: string, who: string, at: number) => A.joinSessionRoom(id, who, at, db)

describe('no-shows and the request pause', () => {
  it('counts only sessions the learner never joined while the tutor did', () => {
    for (const [id, d] of [
      ['a', 20],
      ['b', 10],
      ['c', 3],
    ] as const) {
      const start = past(id, d)
      join_(id, 'tom', start)
    }
    expect(A.ownNoShowTimes('ann', NOW, db)).toHaveLength(3)
    expect(A.ownNoShowTimes('tom', NOW, db)).toHaveLength(0)
  })

  it('does not count a cancelled session as a no-show', () => {
    for (const [id, d] of [
      ['a', 20],
      ['b', 10],
      ['c', 3],
    ] as const)
      past(id, d)
    A.cancelSessionBooking('c', 'ann', NOW - 3 * DAY - 2 * DAY, db)
    for (const id of ['a', 'b']) join_(id, 'tom', NOW)
    expect(A.ownNoShowTimes('ann', NOW, db).length).toBeLessThan(3)
  })

  it('pauses new requests after three, with the end and the count, and lifts later', () => {
    for (const [id, d] of [
      ['a', 20],
      ['b', 10],
      ['c', 3],
    ] as const) {
      const start = past(id, d)
      join_(id, 'tom', start)
    }
    const pause = A.requestPauseFor('ann', NOW, db)
    expect(pause).toMatchObject({ paused: true, count: 3 })
    const res = Q.askForTutor(
      {
        id: 'r1',
        learner: 'ann',
        tutor: 'tom',
        course: 'math',
        rangeStart: NOW + DAY,
        rangeEnd: NOW + DAY + 3_600_000,
        mode: 'single',
      },
      NOW,
      db,
    )
    expect(res).toMatchObject({ ok: false, error: { code: 'paused', count: 3 } })
    expect(A.requestPauseFor('ann', NOW + 20 * DAY, db)).toEqual({ paused: false })
  })
})
