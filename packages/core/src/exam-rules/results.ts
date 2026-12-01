/**
 * Learning HUB: exam result rules (ARE-034, ARE-053, ARE-055, ARE-059).
 * Regrade after an answer-key fix, delayed release with a server-side
 * authorization check, focus-loss counting without proctoring, and the
 * zero-score edge cases.
 */

export interface ScoredAttempt {
  attemptId: string
  score: number
  maxScore: number
}

export interface PriorVersion {
  score: number
  maxScore: number
  reason: 'answer key corrected'
}

export interface RegradedAttempt extends ScoredAttempt {
  prior: PriorVersion | null
}

export interface RegradeReport {
  attempts: RegradedAttempt[]
  changed: number
  unchanged: number
  /** Reviews already done stand. A regrade never touches study state. */
  touchesStudyState: false
}

/**
 * Applies new scores. A changed attempt keeps its old result as a prior
 * version with the reason. An unchanged attempt gains no prior version.
 */
export function applyRegrade(
  before: readonly ScoredAttempt[],
  after: ReadonlyMap<string, { score: number; maxScore: number }>,
): RegradeReport {
  let changed = 0
  const attempts = before.map((b): RegradedAttempt => {
    const next = after.get(b.attemptId)
    if (!next || (next.score === b.score && next.maxScore === b.maxScore)) {
      return { ...b, prior: null }
    }
    changed += 1
    return {
      attemptId: b.attemptId,
      score: next.score,
      maxScore: next.maxScore,
      prior: { score: b.score, maxScore: b.maxScore, reason: 'answer key corrected' },
    }
  })
  return { attempts, changed, unchanged: attempts.length - changed, touchesStudyState: false }
}

/** The note on the learner's results screen, or null when nothing changed. */
export function regradeNote(a: RegradedAttempt): { oldScore: number; newScore: number } | null {
  return a.prior ? { oldScore: a.prior.score, newScore: a.score } : null
}

export type ReleaseRule =
  { mode: 'immediate' } | { mode: 'at'; releaseAt: number } | { mode: 'manual' }

export interface ReleaseState {
  rule: ReleaseRule
  /** A teacher released the result early. */
  releasedEarlyAt?: number
}

export type ResultView =
  | { visible: true }
  | { visible: false; state: 'results-pending'; rule: ReleaseRule['mode']; releaseAt?: number }

/**
 * Server-side check: the client may not fetch a result, or even review its
 * own answers, while the result is pending.
 */
export function resultAccess(state: ReleaseState, nowMs: number): ResultView {
  const r = state.rule
  if (r.mode === 'immediate') return { visible: true }
  if (state.releasedEarlyAt !== undefined && state.releasedEarlyAt <= nowMs)
    return { visible: true }
  if (r.mode === 'at' && r.releaseAt <= nowMs) return { visible: true }
  return {
    visible: false,
    state: 'results-pending',
    rule: r.mode,
    releaseAt: r.mode === 'at' ? r.releaseAt : undefined,
  }
}

export interface EarlyRelease {
  attemptId: string
  by: string
  at: number
}

/** A teacher may release early. The release is logged. Already released results are not logged twice. */
export function releaseEarly(
  state: ReleaseState,
  attemptId: string,
  teacherId: string,
  nowMs: number,
): { state: ReleaseState; log: EarlyRelease | null } {
  if (resultAccess(state, nowMs).visible) return { state, log: null }
  return {
    state: { ...state, releasedEarlyAt: nowMs },
    log: { attemptId, by: teacherId, at: nowMs },
  }
}

export interface FocusCounter {
  enabled: boolean
  losses: number
}

export function startFocusCounter(enabled: boolean): FocusCounter {
  return { enabled, losses: 0 }
}

/** A tab switch or blur counts only while counting is on. */
export function recordFocusLoss(c: FocusCounter): FocusCounter {
  return c.enabled ? { ...c, losses: c.losses + 1 } : c
}

export type FocusLine = { kind: 'count'; losses: number } | { kind: 'off' }

/** The results screen shows the count, or notes that counting was off. */
export function focusLine(c: FocusCounter): FocusLine {
  return c.enabled ? { kind: 'count', losses: c.losses } : { kind: 'off' }
}

/** The count stays on the learner's own results screen and is never sent anywhere else. */
export function focusCountLeavesDevice(): false {
  return false
}

export type ScoreSummary =
  | { kind: 'no-questions' }
  | { kind: 'unanswered'; percent: 0 }
  | { kind: 'scored'; percent: number }

/** Percent for a result. An empty exam has no percent, and all-blank scores zero. */
export function summarizeScore(score: number, maxScore: number, answered: number): ScoreSummary {
  if (!Number.isFinite(maxScore) || maxScore <= 0) return { kind: 'no-questions' }
  if (answered === 0) return { kind: 'unanswered', percent: 0 }
  const clamped = Math.min(Math.max(score, 0), maxScore)
  return { kind: 'scored', percent: Math.round((clamped / maxScore) * 1000) / 10 }
}
