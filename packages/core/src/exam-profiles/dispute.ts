/**
 * Question flags, disputes, regrades and appeals on a sitting (spec 24/14 ARE-166 to ARE-173,
 * 24.38 ARE-330, 24.60 ARE-468 to ARE-473, 24.74 ARE-552 to ARE-557, 24.85 ARE-618 to ARE-623).
 *
 * The rule this module exists for: a score a person has already seen is never edited. A flag records
 * what the learner thought while sitting, a dispute records a claim about one question, a decision
 * records who decided, what changed and why, and a decision that changes credit asks for a NEW result
 * version (`regrade`), never an update of the old one. The original answer, the original credit and
 * the original score stay readable for as long as the attempt exists (ARE-170 rule 2, ARE-619).
 *
 * Two more invariants the state machine keeps:
 * - a decided dispute is never silently re-decided. `decide` from `decided` is refused with
 *   `already_decided`; the only way to a second look is an appeal, which the learner opens
 *   explicitly and which keeps the first decision in the record (ARE-552, ARE-622 rule 4).
 * - a second review is decided by someone other than the first decider (`same_decider`), because a
 *   second reviewer who is the first reviewer is not a second review (ARE-554).
 *
 * Pure: no clock (callers pass `nowMs`), no IO, no storage.
 */

/** What a learner can flag a question as during a sitting (ARE-166 rule 1). */
export type FlagKind = 'unclear' | 'suspected_key' | 'check_later'

/** Every flag kind, in the order the sheet lists them. */
export const FLAG_KINDS: readonly FlagKind[] = ['unclear', 'suspected_key', 'check_later']

export function isFlagKind(value: unknown): value is FlagKind {
  return typeof value === 'string' && (FLAG_KINDS as readonly string[]).includes(value)
}

/**
 * Where a dispute is. `escalated` is a decided dispute under appeal: the first decision stands
 * until a second one is recorded, so a learner who appeals never loses the decision they had.
 */
export type DisputeState = 'open' | 'in_review' | 'decided' | 'withdrawn' | 'escalated'

/** What a decision can be. `partially_upheld` is the case that needs its own credit (ARE-472). */
export type DisputeOutcome = 'upheld' | 'rejected' | 'partially_upheld'

/** Who is acting. A learner may open, withdraw and appeal; a grader may review and decide. */
export type DisputeActorRole = 'learner' | 'grader'

export interface DisputeActor {
  role: DisputeActorRole
  /** The actor id the route authenticated. Never a display name. */
  id: string
}

/** Why a call was refused. Each one is its own code so a screen can say what happened. */
/**
 * The credit bounds a decision may use. Exported so a route can refuse bad input with the same
 * numbers the domain check applies, instead of restating them (#3946).
 */
export const CREDIT_MIN = 0
export const CREDIT_MAX = 1

export type DisputeRefusal =
  | 'sitting_open'
  | 'window_closed'
  | 'reason_required'
  | 'unknown_question'
  | 'duplicate_open'
  | 'not_the_learner'
  | 'not_the_grader'
  | 'illegal_transition'
  | 'already_decided'
  | 'same_decider'
  | 'bad_credit'
  | 'bad_flag_kind'
  | 'actor_required'

/** One question flagged during or after a sitting (ARE-166). Flagging never touches scoring. */
export interface QuestionFlag {
  cardId: number
  kind: FlagKind
  /** The learner's own words; optional, and never required to flag. */
  note: string
  /** Server instant, ms since the epoch. */
  at: number
  /** Who flagged it. A flag on a teacher's exam reaches the teacher without this unless the
   * learner chose to attach their name, so the flag carries the id and the route decides. */
  by: string
}

/** One decision on a dispute. Append-only: a second look adds a row, it does not replace one. */
export interface DisputeDecision {
  outcome: DisputeOutcome
  /** Credit the question earns from now on, 0 to 1 (1 is full credit). */
  credit: number
  /** The credit it earned before the decision, so the change is readable without the old row. */
  creditBefore: number
  /** Why, in the decider's words. Required (ARE-172 rule 1, ARE-470 rule 2). */
  reason: string
  decidedBy: string
  role: DisputeActorRole
  decidedAt: number
  /** The result version the decision was taken against, and the one it wrote. */
  resultVersionBefore: number | null
  resultVersionAfter: number | null
}

export interface Dispute {
  /** Storage id; 0 on a dispute that has not been written yet. */
  id: number
  attemptId: number
  cardId: number
  state: DisputeState
  /** The claim, as the learner wrote it. Never empty: ARE-330 rule 2 wants a reason line. */
  reason: string
  /** Refs the decider can open: a review line, a capture, a file. Opaque strings. */
  evidence: readonly string[]
  openedBy: string
  openedAt: number
  /** The credit the question earned when the dispute was opened. Frozen here so a later regrade
   * cannot move the baseline under the decision. */
  creditBefore: number
  decisions: readonly DisputeDecision[]
  /** Set when this dispute is an appeal of an earlier one. */
  appealOf: number | null
  updatedAt: number
}

/**
 * How long after publication a learner may open a dispute.
 *
 * The two spec entries that set this disagree: ARE-169 rule 1 states a default of 14 days for a
 * teacher's regrade window, ARE-330 rule 1 states 7 days for the score appeal window on a result.
 * This module keeps ONE window and defaults it to 14, the teacher's setting, because the result page
 * shows the deadline from the same setting the teacher edits; a caller that wants 7 passes it.
 */
export const DEFAULT_APPEAL_WINDOW_DAYS = 14

export type AppealWindow = { kind: 'days'; days: number } | { kind: 'none' }

/** One logged extension of a window (ARE-169 rule 4). Extensions are appended, never edited. */
export interface AppealExtension {
  days: number
  by: string
  at: number
}

export interface AppealWindowState {
  state: 'open' | 'closed' | 'no_limit'
  /** When it closes, or null when there is no limit. */
  closesAtMs: number | null
  /** Whole days left, rounded up; null when there is no limit or it is closed. */
  daysLeft: number | null
}

const DAY_MS = 86_400_000

/** The window's state at `nowMs`, extensions included. */
export function appealWindowState(
  publishedAtMs: number,
  window: AppealWindow,
  extensions: readonly AppealExtension[],
  nowMs: number,
): AppealWindowState {
  if (window.kind === 'none') return { state: 'no_limit', closesAtMs: null, daysLeft: null }
  const extra = extensions.reduce((n, e) => n + Math.max(0, Math.trunc(e.days)), 0)
  const closesAtMs = publishedAtMs + (window.days + extra) * DAY_MS
  if (nowMs > closesAtMs) return { state: 'closed', closesAtMs, daysLeft: null }
  return { state: 'open', closesAtMs, daysLeft: Math.ceil((closesAtMs - nowMs) / DAY_MS) }
}

/**
 * Add days to a window. The extension is a LOG ENTRY beside the base window, not a rewrite of it:
 * the window keeps what the teacher set, and every extension is appended, so `appealWindowState`
 * adds them exactly once and the history of who extended what survives (ARE-169 rule 4).
 */
export function extendAppealWindow(
  window: AppealWindow,
  days: number,
  by: string,
  at: number,
): { window: AppealWindow; extension: AppealExtension } {
  return { window, extension: { days: Math.max(0, Math.trunc(days)), by, at } }
}

export interface FlagInput {
  attemptStatus: 'running' | 'submitted' | 'expired'
  /** Every question id the paper asked, so a flag cannot name a question that was not asked. */
  cardIds: readonly number[]
  cardId: number
  kind: unknown
  note?: string
  actor: DisputeActor
  nowMs: number
}

/** A refusal, carrying the numbers its sentence names when it has any (#3946). */
export type DisputeRefusalResult = {
  ok: false
  code: DisputeRefusal
  params?: Record<string, string | number>
}

export type FlagResult = { ok: true; flag: QuestionFlag } | DisputeRefusalResult

/**
 * Flag a question (ARE-166). Allowed while the sitting runs and after it closed: a learner who
 * noticed a wrong key on question 12 can mark it then and open the dispute later. A flag changes no
 * timing, no score and no grade (ARE-166 rule 3).
 */
export function flagQuestion(input: FlagInput): FlagResult {
  if (input.actor.id.trim() === '') return { ok: false, code: 'actor_required' }
  if (!isFlagKind(input.kind)) return { ok: false, code: 'bad_flag_kind' }
  if (!input.cardIds.includes(input.cardId)) return { ok: false, code: 'unknown_question' }
  return {
    ok: true,
    flag: {
      cardId: input.cardId,
      kind: input.kind,
      note: (input.note ?? '').trim().slice(0, 500),
      at: input.nowMs,
      by: input.actor.id,
    },
  }
}

export interface OpenDisputeInput {
  attemptId: number
  attemptStatus: 'running' | 'submitted' | 'expired'
  /** Every question id the paper asked. */
  cardIds: readonly number[]
  cardId: number
  reason: string
  evidence?: readonly string[]
  /** Credit the question earns today, 0 to 1; frozen onto the dispute. */
  creditBefore: number
  /** When the result was published: the window is measured from it (ARE-330 rule 1). */
  publishedAtMs: number
  window?: AppealWindow
  extensions?: readonly AppealExtension[]
  /** Disputes already on this attempt, so a second open on the same question is refused. */
  existing?: readonly Dispute[]
  actor: DisputeActor
  nowMs: number
}

export type OpenDisputeResult = { ok: true; dispute: Dispute } | DisputeRefusalResult

/**
 * Open a dispute on one question of a closed sitting (ARE-167, ARE-330 rule 2).
 *
 * Refused with its own code when: the sitting still runs (`sitting_open`; flag it instead), the
 * window closed (`window_closed`), no reason was given (`reason_required`), the question was not on
 * the paper (`unknown_question`), the same question already has an open or escalated dispute
 * (`duplicate_open`), or the actor is not a learner (`not_the_learner`).
 */
export function openDispute(input: OpenDisputeInput): OpenDisputeResult {
  if (input.actor.role !== 'learner') return { ok: false, code: 'not_the_learner' }
  if (input.actor.id.trim() === '') return { ok: false, code: 'actor_required' }
  if (input.attemptStatus === 'running') return { ok: false, code: 'sitting_open' }
  const window = appealWindowState(
    input.publishedAtMs,
    input.window ?? { kind: 'days', days: DEFAULT_APPEAL_WINDOW_DAYS },
    input.extensions ?? [],
    input.nowMs,
  )
  if (window.state === 'closed') return { ok: false, code: 'window_closed' }
  if (input.reason.trim() === '') return { ok: false, code: 'reason_required' }
  if (!input.cardIds.includes(input.cardId)) return { ok: false, code: 'unknown_question' }
  const live = (input.existing ?? []).find(
    (d) =>
      d.cardId === input.cardId &&
      (d.state === 'open' || d.state === 'in_review' || d.state === 'escalated'),
  )
  if (live) return { ok: false, code: 'duplicate_open' }
  return {
    ok: true,
    dispute: {
      id: 0,
      attemptId: input.attemptId,
      cardId: input.cardId,
      state: 'open',
      reason: input.reason.trim().slice(0, 2000),
      evidence: [...(input.evidence ?? [])].slice(0, 20),
      openedBy: input.actor.id,
      openedAt: input.nowMs,
      creditBefore: clamp01(input.creditBefore),
      decisions: [],
      appealOf: null,
      updatedAt: input.nowMs,
    },
  }
}

export type DisputeAction = 'begin_review' | 'withdraw' | 'decide' | 'escalate'

export interface DecisionInput {
  actor: DisputeActor
  outcome: DisputeOutcome
  reason: string
  /** Credit the question earns after this decision, 0 to 1. */
  credit: number
  nowMs: number
  /** The result version the decision was taken against, when the caller has one. */
  resultVersionBefore?: number | null
}

export type DecideResult =
  | { ok: true; dispute: Dispute; decision: DisputeDecision | null }
  | DisputeRefusalResult

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0)

/**
 * Apply one action to a dispute (ARE-470, ARE-552, ARE-622).
 *
 * `begin_review` (grader), `withdraw` (learner, and only while nobody has decided it),
 * `decide` (grader) and `escalate` (learner, from a decided dispute). Anything else is
 * `illegal_transition`; a second decision on a decided dispute is `already_decided`.
 */
export function applyAction(
  dispute: Dispute,
  action: DisputeAction,
  input: DecisionInput,
): DecideResult {
  if (input.actor.id.trim() === '') return { ok: false, code: 'actor_required' }
  const learner = input.actor.role === 'learner'
  if ((action === 'withdraw' || action === 'escalate') && !learner) {
    return { ok: false, code: 'not_the_learner' }
  }
  if ((action === 'begin_review' || action === 'decide') && learner) {
    return { ok: false, code: 'not_the_grader' }
  }
  switch (action) {
    case 'begin_review': {
      if (dispute.state !== 'open') return { ok: false, code: 'illegal_transition' }
      return {
        ok: true,
        dispute: { ...dispute, state: 'in_review', updatedAt: input.nowMs },
        decision: null,
      }
    }
    case 'withdraw': {
      if (dispute.state !== 'open' && dispute.state !== 'in_review') {
        return { ok: false, code: 'illegal_transition' }
      }
      if (dispute.openedBy !== input.actor.id) return { ok: false, code: 'not_the_learner' }
      return {
        ok: true,
        dispute: { ...dispute, state: 'withdrawn', updatedAt: input.nowMs },
        decision: null,
      }
    }
    case 'escalate': {
      if (dispute.state !== 'decided') return { ok: false, code: 'illegal_transition' }
      if (dispute.openedBy !== input.actor.id) return { ok: false, code: 'not_the_learner' }
      if (input.reason.trim() === '') return { ok: false, code: 'reason_required' }
      return {
        ok: true,
        dispute: { ...dispute, state: 'escalated', updatedAt: input.nowMs },
        decision: null,
      }
    }
    case 'decide': {
      if (dispute.state === 'decided') return { ok: false, code: 'already_decided' }
      if (dispute.state === 'withdrawn') return { ok: false, code: 'illegal_transition' }
      if (
        dispute.state !== 'open' &&
        dispute.state !== 'in_review' &&
        dispute.state !== 'escalated'
      ) {
        return { ok: false, code: 'illegal_transition' }
      }
      if (input.reason.trim() === '') return { ok: false, code: 'reason_required' }
      if (
        !Number.isFinite(input.credit) ||
        input.credit < CREDIT_MIN ||
        input.credit > CREDIT_MAX
      ) {
        return { ok: false, code: 'bad_credit', params: { min: CREDIT_MIN, max: CREDIT_MAX } }
      }
      // A second review is a different person: ARE-554.
      const first = dispute.decisions[0]
      if (dispute.state === 'escalated' && first && first.decidedBy === input.actor.id) {
        return { ok: false, code: 'same_decider' }
      }
      const decision: DisputeDecision = {
        outcome: input.outcome,
        credit: clamp01(input.credit),
        creditBefore: dispute.creditBefore,
        reason: input.reason.trim().slice(0, 2000),
        decidedBy: input.actor.id,
        role: input.actor.role,
        decidedAt: input.nowMs,
        resultVersionBefore: input.resultVersionBefore ?? null,
        resultVersionAfter: null,
      }
      return {
        ok: true,
        dispute: {
          ...dispute,
          state: 'decided',
          decisions: [...dispute.decisions, decision],
          updatedAt: input.nowMs,
        },
        decision,
      }
    }
  }
}

/** The decisions that actually decided something, oldest first. */
export function decidedOutcomes(dispute: Dispute): DisputeDecision[] {
  return dispute.state === 'decided' || dispute.state === 'escalated' ? [...dispute.decisions] : []
}

/** The last decision on a dispute, or null when none was taken. */
export function latestDecision(dispute: Dispute): DisputeDecision | null {
  return dispute.decisions.length === 0 ? null : dispute.decisions[dispute.decisions.length - 1]!
}

export interface ScoreEffect {
  /** True when the decision changed what the question earns, so a result version is owed. */
  regrade: boolean
  /** True when a decision exists at all. A rejection writes no version. */
  decided: boolean
  /** The note the learner reads with the new score (ARE-471). */
  note: string
}

/**
 * What a decision does to the score (ARE-619 rule 1, ARE-622 rule 3). A rejection writes nothing; an
 * upheld or partly upheld decision that moves credit asks for a new result version, and the version
 * it was decided against is named in the decision, so the trail reads `regradedFrom`.
 */
export function scoreEffect(dispute: Dispute): ScoreEffect {
  const decision = latestDecision(dispute)
  if (!decision || dispute.state === 'escalated') {
    return { regrade: false, decided: false, note: '' }
  }
  const changed = Math.abs(decision.credit - decision.creditBefore) > 1e-9
  if (decision.outcome === 'rejected' || !changed) {
    return { regrade: false, decided: true, note: '' }
  }
  return {
    regrade: true,
    decided: true,
    note: `Question ${dispute.cardId}: credit ${decision.creditBefore} to ${decision.credit}. ${decision.reason}`,
  }
}

export interface DisputeSummary {
  total: number
  open: number
  inReview: number
  decided: number
  withdrawn: number
  escalated: number
  /** How many decided disputes moved a question's credit, so the result page can say the score
   * shown is not the first one (ARE-327 rule 2, ARE-486 rule 4). */
  regraded: number
}

export function summarizeDisputes(disputes: readonly Dispute[]): DisputeSummary {
  const summary: DisputeSummary = {
    total: disputes.length,
    open: 0,
    inReview: 0,
    decided: 0,
    withdrawn: 0,
    escalated: 0,
    regraded: 0,
  }
  for (const d of disputes) {
    if (d.state === 'open') summary.open += 1
    else if (d.state === 'in_review') summary.inReview += 1
    else if (d.state === 'decided') summary.decided += 1
    else if (d.state === 'withdrawn') summary.withdrawn += 1
    else summary.escalated += 1
    if (scoreEffect(d).regrade) summary.regraded += 1
  }
  return summary
}

/**
 * Whether a result may still be appealed, for the result page (ARE-330 rule 1 and rule 3). A locked
 * result says it is final and keeps its dispute history readable.
 */
export function resultAppealState(
  publishedAtMs: number,
  window: AppealWindow,
  extensions: readonly AppealExtension[],
  nowMs: number,
): AppealWindowState & { locked: boolean } {
  const state = appealWindowState(publishedAtMs, window, extensions, nowMs)
  return { ...state, locked: state.state === 'closed' }
}
