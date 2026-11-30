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
