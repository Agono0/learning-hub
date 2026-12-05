/**
 * The voice tutor's practice record (spec 46.05 MTC-504).
 *
 * The rules under test are the ones that keep a session from ever being mistaken for a review: the rung
 * only moves forward, a reveal closes the session, attempts never go backwards, and the module says in a
 * constant that it does not touch FSRS.
 */
import { describe, expect, it } from 'vitest'
import {
  EMPTY_TUTOR_SESSION,
  TUTOR_MAX_RUNG,
  TUTOR_SESSION_TOUCHES_FSRS,
  clampRung,
  isTutorSessionReviewRelevant,
  nextTutorSessionState,
  tutorSessionReviewNotice,
  tutorTopicKey,
} from '../src/tutor-practice'

const turn = (over: Partial<Parameters<typeof nextTutorSessionState>[1]> = {}) => ({
  rung: 1,
  revealedAnswer: false,
  attemptCount: 0,
  isHintRequest: false,
  ...over,
})

describe('tutor practice session record', () => {
  it('states that it never touches the card review history', () => {
    expect(TUTOR_SESSION_TOUCHES_FSRS).toBe(false)
  })

  it('clamps a rung into the ladder', () => {
    expect(clampRung(0)).toBe(1)
    expect(clampRung(-3)).toBe(1)
    expect(clampRung(2)).toBe(2)
    expect(clampRung(9)).toBe(TUTOR_MAX_RUNG)
    expect(clampRung(Number.NaN)).toBe(1)
  })

  it('normalizes a topic without rewriting it for display', () => {
    expect(tutorTopicKey('  Photosynthesis   light reactions ')).toBe(
      'photosynthesis light reactions',
    )
    // Arabic diacritics and tatweel are presentation, so the same word keys the same.
    expect(tutorTopicKey('التَّنَفُّس')).toBe(tutorTopicKey('التنفس'))
    expect(tutorTopicKey('الـــتنفس')).toBe(tutorTopicKey('التنفس'))
    expect(tutorTopicKey('Café')).toBe('café')
  })

  it('counts turns and only ever moves the rung forward', () => {
    const first = nextTutorSessionState(null, turn({ rung: 2, attemptCount: 1 }), 'T1')
    expect(first).toEqual({
      finalRung: 2,
      revealedAnswer: false,
      attemptCount: 1,
      turnCount: 1,
      completedAt: null,
    })
    const back = nextTutorSessionState(first, turn({ rung: 1, attemptCount: 1 }), 'T2')
    expect(back.finalRung).toBe(2)
    expect(back.turnCount).toBe(2)
    expect(back.completedAt).toBeNull()
  })

  it('never un-counts an attempt the server already saw', () => {
    const seen = nextTutorSessionState(null, turn({ attemptCount: 3 }), 'T1')
    const reset = nextTutorSessionState(seen, turn({ attemptCount: 0 }), 'T2')
    expect(reset.attemptCount).toBe(3)
  })

  it('closes the session when the ladder reveals the answer, and only then', () => {
    const asking = nextTutorSessionState(null, turn({ rung: 3, attemptCount: 2 }), 'T1')
    expect(isTutorSessionReviewRelevant(asking)).toBe(false)
    expect(tutorSessionReviewNotice(asking)).toBeNull()

    const revealed = nextTutorSessionState(
      asking,
      turn({ rung: 4, revealedAnswer: true, attemptCount: 3 }),
      'T2',
    )
    expect(revealed.revealedAnswer).toBe(true)
    expect(revealed.completedAt).toBe('T2')
    expect(isTutorSessionReviewRelevant(revealed)).toBe(true)
    expect(tutorSessionReviewNotice(revealed)).toEqual({ kind: 'revealed', rung: 4, turnCount: 2 })
  })

  it('ignores a reveal claim below the top rung', () => {
    const odd = nextTutorSessionState(null, turn({ rung: 2, revealedAnswer: true }), 'T1')
    expect(odd.revealedAnswer).toBe(false)
    expect(odd.completedAt).toBeNull()
  })

  it('keeps the first reveal time when later turns arrive', () => {
    const revealed = nextTutorSessionState(
      nextTutorSessionState(null, turn({ rung: 4, revealedAnswer: true }), 'T1'),
      turn({ rung: 4, revealedAnswer: true }),
      'T2',
    )
    expect(revealed.completedAt).toBe('T1')
    expect(revealed.turnCount).toBe(2)
  })

  it('starts from a known empty state', () => {
    expect(EMPTY_TUTOR_SESSION).toEqual({
      finalRung: 1,
      revealedAnswer: false,
      attemptCount: 0,
      turnCount: 0,
      completedAt: null,
    })
  })
})
