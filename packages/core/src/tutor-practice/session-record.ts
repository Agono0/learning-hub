/**
 * The voice tutor's practice session record (spec 46.05 MTC-504).
 *
 * A voice tutor session is practice, never a review: it does not grade a card, does not write a revlog row
 * and does not move the card's FSRS state. Nothing in this module can change that, and
 * {@link TUTOR_SESSION_TOUCHES_FSRS} states it as a constant so a future edit that tries to grade has to
 * change it and break the route test that reads it.
 *
 * What the record is for is the NEXT review. A card that was walked to the answer in tutoring should not
 * look to the learner like a card they simply have not seen, so the session row keeps the rung it ended on
 * and whether the answer was revealed.
 *
 * Naming: `tutor_sessions` is lane L9's human tutoring bookings (migration 143, SOC-1104), so this record
 * is `tutor_practice_sessions` and every symbol here says practice. The two are unrelated: one is a
 * scheduled meeting between two people, the other is one learner talking to the Socratic ladder.
 *
 * Pure: no clock, no ids, no IO. The caller passes `at`.
 */

/** The ladder's top rung (MTC-501). */
export const TUTOR_MAX_RUNG = 4

/** Stated invariant: a tutor session never touches the card's review history (MTC-504 rule 1). */
export const TUTOR_SESSION_TOUCHES_FSRS = false

/** One turn as the ladder reported it. */
export interface TutorSessionTurn {
  /** The rung `evaluateSocraticTurn` returned for this turn. */
  rung: number
  /** Whether that turn revealed the target answer. */
  revealedAnswer: boolean
  /** Retrieval attempts the client counted, hint-only turns excluded (MTC-504 target 2). */
  attemptCount: number
  /** Whether this turn was a hint request rather than an answer. */
  isHintRequest: boolean
}

/** What the record stores about a session so far. */
export interface TutorSessionState {
  finalRung: number
  revealedAnswer: boolean
  attemptCount: number
  turnCount: number
  /** ISO time the answer was revealed; null while the session is still asking. */
  completedAt: string | null
}

/** A session before its first turn. */
export const EMPTY_TUTOR_SESSION: TutorSessionState = {
  finalRung: 1,
  revealedAnswer: false,
  attemptCount: 0,
  turnCount: 0,
  completedAt: null,
}

/** Clamp a rung into the ladder, so a bad client value can never store rung 9. */
export function clampRung(rung: number): number {
  if (!Number.isFinite(rung)) return 1
  const n = Math.trunc(rung)
  if (n < 1) return 1
  return n > TUTOR_MAX_RUNG ? TUTOR_MAX_RUNG : n
}

/**
 * Arabic diacritics, tatweel and the Quranic annotation marks. They are presentation: the same word typed
 * with and without them is the same topic.
 */
const TOPIC_NOISE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g

/**
 * The key a session is grouped by when there is no card: the topic with its presentation noise removed
 * (case, runs of whitespace, Arabic diacritics and tatweel), so "Photosynthesis  light reactions" and
 * "photosynthesis light reactions" are the same practice thread. It never rewrites the stored topic, which
 * keeps the learner's own words for display.
 */
export function tutorTopicKey(topic: string): string {
  return topic.normalize('NFC').replace(TOPIC_NOISE, '').trim().replace(/\s+/g, ' ').toLowerCase()
}

/**
 * Fold one turn into the session. The rung only ever moves forward, a revealed answer closes the session at
 * the time it was revealed, and the attempt count is the highest the client has reported, so a client that
 * resets its own counter cannot un-count an attempt the server already saw.
 */
export function nextTutorSessionState(
  prev: TutorSessionState | null,
  turn: TutorSessionTurn,
  at: string,
): TutorSessionState {
  const base = prev ?? EMPTY_TUTOR_SESSION
  const finalRung = Math.max(base.finalRung, clampRung(turn.rung))
  const revealedAnswer = base.revealedAnswer || (turn.revealedAnswer && finalRung >= TUTOR_MAX_RUNG)
  return {
    finalRung,
    revealedAnswer,
    attemptCount: Math.max(base.attemptCount, Math.max(0, Math.trunc(turn.attemptCount))),
    turnCount: base.turnCount + 1,
    completedAt: base.completedAt ?? (revealedAnswer ? at : null),
  }
}

/**
 * Whether the next review should be told about this session. Only a session that revealed the answer
 * counts: a nudge or a hint leaves the card exactly as unknown as it was.
 */
export function isTutorSessionReviewRelevant(state: TutorSessionState): boolean {
  return state.revealedAnswer
}

/**
 * The notice a review screen can show for a session, in a shape both locales can build on: the caller
 * translates it. Kept here so the wording rule (a revealed answer is the only thing worth mentioning) lives
 * next to the rule that decides it.
 */
export function tutorSessionReviewNotice(
  state: TutorSessionState,
): { kind: 'revealed'; rung: number; turnCount: number } | null {
  if (!isTutorSessionReviewRelevant(state)) return null
  return { kind: 'revealed', rung: state.finalRung, turnCount: state.turnCount }
}
