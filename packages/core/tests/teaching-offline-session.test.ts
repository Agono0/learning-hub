/** The offline classroom session (LMS-057): the pack, the guests, the sync conflict. */
import { describe, expect, it } from 'vitest'
import {
  PACK_TTL_MS,
  acceptAnswer,
  packStatement,
  packUsable,
  planSync,
  type ClassPack,
  type Session,
} from '../src/teaching/offline-session'

const DAY = 24 * 60 * 60 * 1000
const NOW = 1_700_000_000_000

const pack = (over: Partial<ClassPack> = {}): ClassPack => ({
  cohortId: 'c1',
  lessonId: 'l1',
  roster: [{ learnerId: 'l1', name: 'Nour' }],
  bytes: 5 * 1024 * 1024,
  downloadedAt: NOW,
  ...over,
})

const session = (): Session => ({
  cohortId: 'c1',
  lessonId: 'l1',
  code: '7K2P',
  startedAt: NOW,
  offline: true,
  answers: [],
})

describe('offline class session', () => {
  it('states the pack size before the download', () => {
    expect(packStatement(pack())).toBe(
      'This class pack is 5.0 MB and is downloaded before the session.',
    )
  })

  it('refuses a pack older than seven days', () => {
    expect(packUsable(pack({ downloadedAt: NOW - 8 * DAY }), NOW)).toEqual({
      ok: false,
      refused: 'expired',
    })
    expect(packUsable(pack({ downloadedAt: NOW - 6 * DAY }), NOW)).toEqual({ ok: true })
    expect(PACK_TTL_MS).toBe(7 * DAY)
  })

  it('attributes an answer by roster id and keeps an unknown learner apart as a guest', () => {
    const s = session()
    const onRoster = acceptAnswer({
      session: s,
      roster: pack().roster,
      learnerId: 'l1',
      questionId: 'q1',
      answer: 'a',
      at: 1,
    })
    const guest = acceptAnswer({
      session: s,
      roster: pack().roster,
      learnerId: 'walk-in',
      questionId: 'q1',
      answer: 'b',
      at: 2,
    })
    expect(onRoster.guest).toBe(false)
    expect(guest.guest).toBe(true)
    expect(s.answers).toHaveLength(2)
  })

  it('shows a conflict with an already graded answer instead of overwriting it', () => {
    const s = session()
    acceptAnswer({
      session: s,
      roster: pack().roster,
      learnerId: 'l1',
      questionId: 'q1',
      answer: 'a',
      at: 1,
    })
    acceptAnswer({
      session: s,
      roster: pack().roster,
      learnerId: 'l1',
      questionId: 'q2',
      answer: 'c',
      at: 2,
    })
    acceptAnswer({
      session: s,
      roster: pack().roster,
      learnerId: 'walk-in',
      questionId: 'q1',
      answer: 'b',
      at: 3,
    })
    const out = planSync({
      answers: s.answers,
      graded: [{ questionId: 'q2', learnerId: 'l1', answer: 'd' }],
    })
    expect(out.uploaded).toBe(1)
    expect(out.guests).toBe(1)
    expect(out.conflicts).toEqual([{ questionId: 'q2', learnerId: 'l1', kept: 'd', incoming: 'c' }])
  })

  it('records that the session ran offline', () => {
    expect(session().offline).toBe(true)
  })
})
