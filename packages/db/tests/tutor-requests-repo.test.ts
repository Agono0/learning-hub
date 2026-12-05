/** tutor requests: ask, answer, the two-decline rule and the 72 hour expiry. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/tutor-requests')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const LATER = NOW + 3_600_000
const ask = (id: string, tutor: string, extra: Record<string, unknown> = {}) => ({
  id,
  learner: 'ann',
  tutor,
  course: 'math',
  topic: 'fractions',
  rangeStart: NOW + 3_600_000,
  rangeEnd: NOW + 7_200_000,
  mode: 'single' as const,
  ...extra,
})

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-treq-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  const { tutorRequests } = await import('../src/schema')
  db.delete(tutorRequests).run()
  R = await import('../src/repos/tutor-requests')
})

describe('the seven day ask limit', () => {
  it('refuses the ask past ten in the window and names when it resets', async () => {
    const { tutorRequests } = await import('../src/schema')
    const day = 86_400_000
    for (let i = 0; i < 10; i += 1) {
      const at = NOW - (i + 1) * 3_600_000
      db.insert(tutorRequests)
        .values({
          id: `h${i}`,
          learner: 'ann',
          tutor: `t${i}`,
          course: 'math',
          topic: null,
          rangeStart: at,
          rangeEnd: at + 1_800_000,
          mode: 'single',
          state: 'declined',
          createdAt: at,
        })
        .run()
    }
    const res = R.askForTutor(ask('a1', 'tom'), NOW, db)
    expect(res.ok).toBe(false)
    if (res.ok) throw new Error('expected a refusal')
    expect(res.error.code).toBe('ask_limit')
    if (res.error.code !== 'ask_limit') throw new Error('wrong refusal')
    expect(res.error.limit).toBe(10)
    expect(res.error.count).toBe(10)
    expect(res.error.resetsAt).toBe(NOW - 10 * 3_600_000 + 7 * day)
  })

  it('allows an ask while the learner is under the limit', () => {
    expect(R.askForTutor(ask('a1', 'tom'), NOW, db).ok).toBe(true)
  })
})

describe('tutor requests', () => {
  it('stores an ask as pending with no price or rating field', () => {
    const res = R.askForTutor(ask('a1', 'tom'), NOW, db)
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.request.state).toBe('pending')
      expect(Object.keys(res.request)).not.toContain('price')
      expect(Object.keys(res.request)).not.toContain('rating')
    }
  })

  it('refuses an ask to yourself and a range in the past', () => {
    expect(R.askForTutor(ask('a1', 'ann'), NOW, db)).toEqual({
      ok: false,
      error: { code: 'same_person' },
    })
    expect(
      R.askForTutor(
        ask('a2', 'tom', { rangeStart: NOW - 3_600_000, rangeEnd: NOW - 60_000 }),
        NOW,
        db,
      ),
    ).toEqual({ ok: false, error: { code: 'bad_range' } })
  })

  it('answers only as the tutor, and a decline needs a reason from the list', () => {
    R.askForTutor(ask('a1', 'tom'), NOW, db)
    expect(R.answerRequest('a1', 'ann', 'accept', null, NOW, db)).toEqual({
      ok: false,
      error: { code: 'not_tutor' },
    })
    expect(R.answerRequest('a1', 'tom', 'decline', 'whatever', NOW, db)).toEqual({
      ok: false,
      error: { code: 'bad_reason' },
    })
    const ok = R.answerRequest('a1', 'tom', 'decline', 'busy', NOW, db)
    expect(ok.ok && ok.request.declineReason).toBe('busy')
    expect(R.answerRequest('a1', 'tom', 'accept', null, NOW, db)).toEqual({
      ok: false,
      error: { code: 'already_answered' },
    })
  })

  it('stops asking a tutor who declined this learner twice', () => {
    R.askForTutor(ask('a1', 'tom'), NOW, db)
    R.answerRequest('a1', 'tom', 'decline', 'busy', NOW, db)
    R.askForTutor(ask('a2', 'tom'), NOW, db)
    R.answerRequest('a2', 'tom', 'decline', 'busy', NOW, db)
    expect(R.declinesBetween('tom', 'ann', db)).toBe(2)
    expect(R.askForTutor(ask('a3', 'tom'), NOW, db)).toEqual({
      ok: false,
      error: { code: 'declined_twice' },
    })
  })

  it('reads an unanswered ask as expired, not declined, and refuses to answer it', () => {
    R.askForTutor(ask('a1', 'tom'), NOW, db)
    const after = NOW + 72 * 3_600_000 + 1
    const mine = R.requestsFor('ann', after, db).mine
    expect(mine[0]!.state).toBe('expired')
    expect(mine[0]!.declineReason).toBeNull()
    expect(R.answerRequest('a1', 'tom', 'accept', null, after, db)).toEqual({
      ok: false,
      error: { code: 'expired' },
    })
  })

  it('shows a tutor only the asks still waiting on them', () => {
    R.askForTutor(ask('a1', 'tom'), NOW, db)
    R.askForTutor(ask('a2', 'tom'), NOW, db)
    R.answerRequest('a2', 'tom', 'accept', null, LATER, db)
    expect(R.requestsFor('tom', LATER, db).incoming.map((r) => r.id)).toEqual(['a1'])
    expect(R.requestsFor('ann', LATER, db).mine.map((r) => r.state)).toEqual([
      'accepted',
      'pending',
    ])
  })
})

describe('the decline times behind the nudge', () => {
  it('gives one time per declined ask, and nothing for a pending one', () => {
    R.askForTutor(ask('n1', 'tom'), NOW, db)
    R.answerRequest('n1', 'tom', 'decline', 'busy', NOW + 1000, db)
    R.askForTutor(ask('n2', 'sara'), NOW, db)
    R.answerRequest('n2', 'sara', 'decline', 'busy', NOW + 2000, db)
    R.askForTutor(ask('n3', 'omar'), NOW, db)
    expect(R.learnerDeclineTimes('ann', db).sort((a, b) => a - b)).toEqual([NOW + 1000, NOW + 2000])
  })

  it('keeps one learner out of another learner count', () => {
    R.askForTutor(ask('m1', 'tom', { learner: 'bob' }), NOW, db)
    R.answerRequest('m1', 'tom', 'decline', 'busy', NOW + 500, db)
    expect(R.learnerDeclineTimes('ann', db)).toEqual([])
    expect(R.learnerDeclineTimes('bob', db)).toEqual([NOW + 500])
  })
})
