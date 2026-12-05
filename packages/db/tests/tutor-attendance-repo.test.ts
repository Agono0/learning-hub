/** Tutoring attendance, cancellation, counters, the open-request cap and the weekly cap. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let A: typeof import('../src/repos/tutor-attendance')
let Q: typeof import('../src/repos/tutor-requests')
let S: typeof import('../src/repos/tutor-sessions')
let db: import('../src/index').LearningHubDB

const NOW = Date.UTC(2026, 11, 2, 9, 0)
const START = NOW + 3 * 86_400_000
const END = START + 45 * 60_000

const ask = (id: string, tutor: string, extra: Record<string, unknown> = {}) => ({
  id,
  learner: 'ann',
  tutor,
  course: 'math',
  topic: null,
  rangeStart: START,
  rangeEnd: END,
  mode: 'single' as const,
  ...extra,
})

const session = (id: string, tutor = 'tom', learner = 'ann', startsAt = START) =>
  S.scheduleSession(
    { id, tutor, learner, course: 'math', topic: null, startsAt, endsAt: startsAt + 2_700_000 },
    NOW,
    db,
  )

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tatt-')), 'a.db')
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

describe('joining the room', () => {
  it('records a join inside the window and keeps the first time on a second join', () => {
    session('s1')
    expect(A.joinSessionRoom('s1', 'tom', START - 60_000, db)).toEqual({ ok: true, late: false })
    expect(A.joinSessionRoom('s1', 'tom', START + 600_000, db)).toEqual({ ok: true, late: true })
    expect(A.attendanceView('s1', 'tom', START + 700_000, db)?.mine).toBe('joined')
  })

  it('refuses a stranger, an early join and a closed room with the window', () => {
    session('s1')
    expect(A.joinSessionRoom('s1', 'zed', START, db)).toEqual({
      ok: false,
      error: { code: 'not_party' },
    })
    const early = A.joinSessionRoom('s1', 'ann', START - 11 * 60_000, db)
    expect(early).toMatchObject({ ok: false, error: { code: 'too_early' } })
    const closed = A.joinSessionRoom('s1', 'ann', END + 16 * 60_000, db)
    expect(closed).toMatchObject({ ok: false, error: { code: 'closed' } })
    expect(A.joinSessionRoom('nope', 'ann', START, db)).toEqual({
      ok: false,
      error: { code: 'not_found' },
    })
  })

  it('records a learner no-show once the room closes with only the tutor in it', () => {
    session('s1')
    A.joinSessionRoom('s1', 'tom', START, db)
    const after = END + 16 * 60_000
    expect(A.attendanceView('s1', 'tom', after, db)).toMatchObject({
      mine: 'joined',
      theirs: 'absent',
      outcome: 'learner_no_show',
    })
    expect(A.attendanceView('s1', 'zed', after, db)).toBeNull()
  })
})

describe('cancelling', () => {
  it('records on time or late and refuses a second cancel and a join afterwards', () => {
    session('s1')
    expect(A.cancelSessionBooking('s1', 'ann', START - 3_600_000, db)).toEqual({
      ok: true,
      kind: 'late',
    })
    expect(A.cancelSessionBooking('s1', 'tom', START - 7_200_000, db)).toEqual({
      ok: false,
      error: { code: 'already_cancelled' },
    })
    expect(A.joinSessionRoom('s1', 'tom', START, db)).toEqual({
      ok: false,
      error: { code: 'cancelled' },
    })
    expect(A.attendanceView('s1', 'tom', START, db)?.outcome).toBe('cancelled')
  })

  it('is on time with a day of notice and refused after the start', () => {
    session('s1')
    session('s2')
    expect(A.cancelSessionBooking('s1', 'tom', START - 86_400_000, db)).toEqual({
      ok: true,
      kind: 'on_time',
    })
    expect(A.cancelSessionBooking('s2', 'tom', START + 1, db)).toEqual({
      ok: false,
      error: { code: 'already_started' },
    })
  })
})

describe('the open-request cap', () => {
  it('refuses a fourth open request and frees a slot when one is answered', () => {
    for (const id of ['r1', 'r2', 'r3'])
      expect(Q.askForTutor(ask(id, `t_${id}`), NOW, db).ok).toBe(true)
    expect(Q.askForTutor(ask('r4', 'tom'), NOW, db)).toEqual({
      ok: false,
      error: { code: 'too_many_open' },
    })
    Q.answerRequest('r1', 't_r1', 'decline', 'busy', NOW, db)
    expect(Q.askForTutor(ask('r4', 'tom'), NOW, db).ok).toBe(true)
  })

  it('does not count an expired request', () => {
    for (const id of ['r1', 'r2', 'r3']) Q.askForTutor(ask(id, `t_${id}`), NOW, db)
    const later = NOW + 73 * 3_600_000
    expect(A.openRequestCount('ann', later, db)).toBe(0)
  })
})

describe('counter-proposals', () => {
  const T2 = START + 86_400_000
  const counter = (id: string, alias: string, at = T2, minutes = 45) =>
    A.counterRequest({ id, requestId: 'r1', alias, startsAt: at, minutes }, NOW, db)

  it('lets the tutor counter and the learner accept, which accepts the request', () => {
    Q.askForTutor(ask('r1', 'tom'), NOW, db)
    expect(counter('c1', 'tom')).toMatchObject({ ok: true, requestEnded: false })
    expect(A.acceptCounter('r1', 'tom', NOW, db)).toEqual({
      ok: false,
      error: { code: 'own_counter' },
    })
    expect(A.acceptCounter('r1', 'ann', NOW, db)).toMatchObject({ ok: true })
    expect(Q.requestsFor('ann', NOW, db).mine[0]?.state).toBe('accepted')
  })

  it('ends the request on two counters in a row and reads it as expired, not declined', () => {
    Q.askForTutor(ask('r1', 'tom'), NOW, db)
    expect(counter('c1', 'tom')).toMatchObject({ ok: true })
    expect(counter('c2', 'tom')).toEqual({ ok: false, error: { code: 'same_side' } })
    expect(counter('c2', 'ann')).toMatchObject({ ok: true, requestEnded: true })
    const mine = Q.requestsFor('ann', NOW, db).mine[0]!
    expect(mine.state).toBe('expired')
    expect(mine.declineReason).toBeNull()
    expect(counter('c3', 'tom')).toEqual({ ok: false, error: { code: 'not_pending' } })
  })

  it('refuses a stranger and a request that does not exist', () => {
    Q.askForTutor(ask('r1', 'tom'), NOW, db)
    expect(counter('c1', 'zed')).toEqual({ ok: false, error: { code: 'not_party' } })
    expect(
      A.counterRequest(
        { id: 'c9', requestId: 'nope', alias: 'tom', startsAt: T2, minutes: 45 },
        NOW,
        db,
      ),
    ).toEqual({ ok: false, error: { code: 'not_found' } })
  })
})

describe('the weekly cap', () => {
  it('validates the cap, shows slots left and refuses an accept past it', () => {
    expect(A.setWeeklyCap('tom', 0, NOW, db)).toEqual({ ok: false, error: { code: 'bad_cap' } })
    expect(A.setWeeklyCap('tom', 1, NOW, db)).toEqual({ ok: true, cap: 1 })
    expect(A.capAvailability('tom', START, db)).toEqual({ cap: 1, slotsLeft: 1 })
    Q.askForTutor(ask('r1', 'tom'), NOW, db)
    expect(Q.answerRequest('r1', 'tom', 'accept', null, NOW, db).ok).toBe(true)
    session('s1')
    expect(A.capAvailability('tom', START, db)).toEqual({ cap: 1, slotsLeft: 0 })
    Q.askForTutor(ask('r2', 'tom'), NOW, db)
    expect(Q.answerRequest('r2', 'tom', 'accept', null, NOW, db)).toEqual({
      ok: false,
      error: { code: 'cap_reached' },
    })
  })

  it('does not count a cancelled session and clears with null', () => {
    A.setWeeklyCap('tom', 1, NOW, db)
    session('s1')
    A.cancelSessionBooking('s1', 'tom', NOW, db)
    expect(A.acceptedInWeek('tom', START, db)).toBe(0)
    expect(A.setWeeklyCap('tom', null, NOW, db)).toEqual({ ok: true, cap: null })
    expect(A.getWeeklyCap('tom', db)).toBeNull()
  })
})
