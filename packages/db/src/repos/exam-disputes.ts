/**
 * Question flags, disputes and their decisions (spec 24/14 ARE-166..173, 24.38 ARE-330, 24.60, 24.74,
 * 24.85). The rules live in `@learning-hub/core/exam-profiles` (`dispute.ts`); this file stores them.
 *
 * Invariants kept here:
 * - a flag writes one row and touches nothing else: no score, no grade, no timing (ARE-166 rule 3);
 * - a decision appends a row to `exam_dispute_decisions` and never edits the one before it, so a
 *   decided dispute is not re-decidable by a later bulk action (ARE-170 rule 2, ARE-622 rule 4);
 * - a decision that moves a question's credit writes a NEW result version beside the old one and
 *   leaves `exam_result_versions` history readable (ARE-619 rule 1). The version's score is the
 *   paper score the result page shows, and the old version is never updated;
 * - the workspace a request acts in is checked before anything is read or written, so a key pinned to
 *   one workspace cannot flag or dispute another's sitting (same shape as `exam-profiles.ts`).
 */
import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import {
  applyAction,
  gradePaper,
  flagQuestion,
  openDispute as openDisputeRule,
  scorePaper,
  scoreEffect,
  type Dispute,
  type DisputeActor,
  type DisputeAction,
  type DisputeDecision,
  type DisputeRefusal,
  type DisputeState,
  type FlagKind,
  type FlagResult,
  type PaperScore,
  type QuestionFlag,
} from '@learning-hub/core/exam-profiles'
import { getDb, type LearningHubDB } from '../client'
import {
  examAttempts,
  examAttemptLog,
  examDisputeDecisions,
  examDisputes,
  examQuestionFlags,
  examResultVersions,
  examScoreOverrides,
  type ExamAttemptRow,
  type ExamDisputeRow,
} from '../schema'
import { withTransaction } from '../transaction'
import { installScopeMatches } from './install-scope'

export interface ExamDisputeOptions {
  db?: LearningHubDB
  now?: Date
  workspaceId?: string | null
}

const nowIso = (opts: ExamDisputeOptions) => (opts.now ?? new Date()).toISOString()

function dbOf(opts: ExamDisputeOptions): LearningHubDB {
  return opts.db ?? getDb()
}

/** The sitting, only when it belongs to the workspace the request acts in. */
export function attemptInWorkspace(
  attemptId: number,
  workspaceId: string | null,
  opts: ExamDisputeOptions = {},
): ExamAttemptRow | null {
  const row = dbOf(opts).select().from(examAttempts).where(eq(examAttempts.id, attemptId)).get()
  if (!row || row.workspaceId !== workspaceId) return null
  return row
}

/** Every question id the paper asked, which is what a flag or a dispute may name. */
export function paperCardIds(attempt: ExamAttemptRow): number[] {
  return attempt.paper.sections.flatMap((s) => s.questions.map((q) => q.cardId))
}

/** What a question earns today, 0 or 1, from the sitting's own grading rule. */
function creditOf(attempt: ExamAttemptRow, cardId: number): number {
  const graded = gradePaper(attempt.configSnapshot, attempt.paper, attempt.answers, {
    endsAtMs: new Date(attempt.endsAt).getTime(),
    deckPolicy: attempt.diacriticsPolicy ?? 'ignore-diacritics',
  })
  return graded.lines.find((l) => l.cardId === cardId)?.correct ? 1 : 0
}

function toFlag(row: typeof examQuestionFlags.$inferSelect): QuestionFlag {
  return {
    cardId: row.cardId,
    kind: row.kind as FlagKind,
    note: row.note,
    at: new Date(row.createdAt).getTime(),
    by: row.createdBy,
  }
}

function toDecision(row: typeof examDisputeDecisions.$inferSelect): DisputeDecision {
  return {
    outcome: row.outcome as DisputeDecision['outcome'],
    credit: row.credit,
    creditBefore: row.creditBefore,
    reason: row.reason,
    decidedBy: row.decidedBy,
    role: row.role as DisputeDecision['role'],
    decidedAt: new Date(row.decidedAt).getTime(),
    resultVersionBefore: row.resultVersionBefore ?? null,
    resultVersionAfter: row.resultVersionAfter ?? null,
  }
}

function toDispute(row: ExamDisputeRow, decisions: DisputeDecision[]): Dispute {
  return {
    id: row.id,
    attemptId: row.attemptId,
    cardId: row.cardId,
    state: row.state as DisputeState,
    reason: row.reason,
    evidence: row.evidence ?? [],
    openedBy: row.openedBy,
    openedAt: new Date(row.openedAt).getTime(),
    creditBefore: row.creditBefore,
    decisions,
    appealOf: row.appealOf ?? null,
    updatedAt: new Date(row.updatedAt).getTime(),
  }
}

function decisionsOf(disputeId: number, db: LearningHubDB): DisputeDecision[] {
  return db
    .select()
    .from(examDisputeDecisions)
    .where(eq(examDisputeDecisions.disputeId, disputeId))
    .orderBy(asc(examDisputeDecisions.id))
    .all()
    .map(toDecision)
}

/** Every flag on a sitting, oldest first. Flags are read by the review screen and by a teacher's list. */
export function listQuestionFlags(
  attemptId: number,
  opts: ExamDisputeOptions = {},
): QuestionFlag[] {
  const db = dbOf(opts)
  // Parent attempt ownership is enforced by the route; this child predicate makes the read agree
  // with the column when a child row is stale or inserted out of band.
  return db
    .select()
    .from(examQuestionFlags)
    .where(
      opts.workspaceId
        ? and(
            eq(examQuestionFlags.attemptId, attemptId),
            installScopeMatches(examQuestionFlags.workspaceId, opts.workspaceId),
          )
        : eq(examQuestionFlags.attemptId, attemptId),
    )
    .orderBy(asc(examQuestionFlags.id))
    .all()
    .map(toFlag)
}

export type FlagWriteResult = { ok: true; flag: QuestionFlag } | { ok: false; code: DisputeRefusal }

/**
 * Flag one question of a sitting (ARE-166). Allowed while the sitting runs and after it closed, so a
 * learner can mark a question then and open the dispute when the result is out.
 */
export function recordQuestionFlag(
  attemptId: number,
  input: { cardId: number; kind: unknown; note?: string; actor: DisputeActor },
  workspaceId: string | null,
  opts: ExamDisputeOptions = {},
): FlagWriteResult {
  const db = dbOf(opts)
  const attempt = attemptInWorkspace(attemptId, workspaceId, opts)
  if (!attempt) return { ok: false, code: 'unknown_question' }
  const checked: FlagResult = flagQuestion({
    attemptStatus: attempt.status,
    cardIds: paperCardIds(attempt),
    cardId: input.cardId,
    kind: input.kind,
    note: input.note,
    actor: input.actor,
    nowMs: (opts.now ?? new Date()).getTime(),
  })
  if (!checked.ok) return checked
  db.insert(examQuestionFlags)
    .values({
      attemptId,
      workspaceId,
      cardId: checked.flag.cardId,
      kind: checked.flag.kind,
      note: checked.flag.note,
      createdAt: nowIso(opts),
      createdBy: checked.flag.by,
    })
    .run()
  return checked
}

/** Every dispute on a sitting, newest first. */
export function listAttemptDisputes(attemptId: number, opts: ExamDisputeOptions = {}): Dispute[] {
  const db = dbOf(opts)
  // Parent attempt ownership is enforced by the route; this child predicate makes the read agree
  // with the column when a child row is stale or inserted out of band.
  return db
    .select()
    .from(examDisputes)
    .where(
      opts.workspaceId
        ? and(eq(examDisputes.attemptId, attemptId), installScopeMatches(examDisputes.workspaceId, opts.workspaceId))
        : eq(examDisputes.attemptId, attemptId),
    )
    .orderBy(asc(examDisputes.id))
    .all()
    .map((row) => toDispute(row, decisionsOf(row.id, db)))
}

/** Disputes waiting on someone in a workspace, oldest first: the grader's queue (ARE-470). */
export function listDisputeQueue(
  workspaceId: string | null,
  opts: ExamDisputeOptions = {},
): Array<{ dispute: Dispute; attemptId: number; cardId: number }> {
  const db = dbOf(opts)
  return db
    .select()
    .from(examDisputes)
    .where(
      and(
        installScopeMatches(examDisputes.workspaceId, workspaceId),
        inArray(examDisputes.state, ['open', 'in_review', 'escalated']),
      ),
    )
    .orderBy(desc(examDisputes.openedAt))
    .all()
    .map((row) => ({
      dispute: toDispute(row, decisionsOf(row.id, db)),
      attemptId: row.attemptId,
      cardId: row.cardId,
    }))
}

/** One dispute, only when it belongs to the workspace the request acts in. */
export function getDispute(
  id: number,
  workspaceId: string | null,
  opts: ExamDisputeOptions = {},
): Dispute | null {
  const db = dbOf(opts)
  const row = db.select().from(examDisputes).where(eq(examDisputes.id, id)).get()
  if (!row || row.workspaceId !== workspaceId) return null
  return toDispute(row, decisionsOf(row.id, db))
}

export type OpenDisputeWriteResult =
  { ok: true; dispute: Dispute } | { ok: false; code: DisputeRefusal }

/**
 * Open a dispute on one question (ARE-167, ARE-330). The window is measured from the moment the
 * result became readable: the submit instant, or the end instant of a sitting that ran out.
 */
export function openDisputeOnAttempt(
  attemptId: number,
  input: { cardId: number; reason: string; evidence?: readonly string[]; actor: DisputeActor },
  workspaceId: string | null,
  opts: ExamDisputeOptions = {},
): OpenDisputeWriteResult {
  const db = dbOf(opts)
  const attempt = attemptInWorkspace(attemptId, workspaceId, opts)
  if (!attempt) return { ok: false, code: 'unknown_question' }
  const existing = listAttemptDisputes(attemptId, { ...opts, workspaceId })
  const publishedAtMs = new Date(attempt.submittedAt ?? attempt.endsAt).getTime()
  const result = openDisputeRule({
    attemptId,
    attemptStatus: attempt.status,
    cardIds: paperCardIds(attempt),
    cardId: input.cardId,
    reason: input.reason,
    ...(input.evidence ? { evidence: input.evidence } : {}),
    creditBefore: creditOf(attempt, input.cardId),
    publishedAtMs,
    existing,
    actor: input.actor,
    nowMs: (opts.now ?? new Date()).getTime(),
  })
  if (!result.ok) return result
  const at = nowIso(opts)
  const inserted = db
    .insert(examDisputes)
    .values({
      attemptId,
      workspaceId,
      cardId: result.dispute.cardId,
      state: result.dispute.state,
      reason: result.dispute.reason,
      evidence: [...result.dispute.evidence],
      creditBefore: result.dispute.creditBefore,
      openedBy: result.dispute.openedBy,
      openedAt: at,
      createdAt: at,
      updatedAt: at,
    })
    .returning({ id: examDisputes.id })
    .get()
  appendLog(
    db,
    attemptId,
    'disputed',
    `question ${result.dispute.cardId}: ${result.dispute.reason}`,
    at,
  )
  return { ok: true, dispute: { ...result.dispute, id: inserted?.id ?? 0 } }
}

export type DisputeActionInput = {
  actor: DisputeActor
  outcome: DisputeDecision['outcome']
  reason: string
  credit: number
}

export type DisputeActionResult =
  | { ok: true; dispute: Dispute; decision: DisputeDecision | null; resultVersion: number | null }
  | { ok: false; code: DisputeRefusal }

/**
 * Move a dispute through the state machine and store what happened (ARE-470, ARE-552, ARE-619).
 *
 * A decision that moves the question's credit writes the next result version and revokes any
 * certificate issued from the old score; a rejection writes nothing but the decision row.
 */
export function actOnDispute(
  disputeId: number,
  action: DisputeAction,
  input: DisputeActionInput,
  workspaceId: string | null,
  opts: ExamDisputeOptions = {},
): DisputeActionResult {
  const db = dbOf(opts)
  const current = getDispute(disputeId, workspaceId, opts)
  if (!current) return { ok: false, code: 'illegal_transition' }
  const attempt = attemptInWorkspace(current.attemptId, workspaceId, opts)
  if (!attempt) return { ok: false, code: 'illegal_transition' }
  const at = nowIso(opts)
  const currentVersion = latestVersion(attempt.id, db)
  const applied = applyAction(current, action, {
    actor: input.actor,
    outcome: input.outcome,
    reason: input.reason,
    credit: input.credit,
    nowMs: (opts.now ?? new Date()).getTime(),
    resultVersionBefore: currentVersion,
  })
  if (!applied.ok) return applied
  const next = applied.dispute
  let resultVersion: number | null = null
  withTransaction((tx) => {
    tx.update(examDisputes)
      .set({ state: next.state, updatedAt: at })
      .where(eq(examDisputes.id, disputeId))
      .run()
    if (applied.decision) {
      const effect = scoreEffect(next)
      if (effect.regrade) {
        resultVersion = regrade(tx as unknown as LearningHubDB, attempt, current, next, at)
      }
      const decision = applied.decision
      tx.insert(examDisputeDecisions)
        .values({
          disputeId,
          outcome: decision.outcome,
          credit: decision.credit,
          creditBefore: decision.creditBefore,
          reason: decision.reason,
          decidedBy: decision.decidedBy,
          role: decision.role,
          decidedAt: at,
          resultVersionBefore: decision.resultVersionBefore ?? null,
          resultVersionAfter: resultVersion,
        })
        .run()
      appendLog(
        tx as unknown as LearningHubDB,
        attempt.id,
        effect.regrade ? 'regraded' : 'dispute_decided',
        `question ${current.cardId}: ${decision.outcome}${effect.note ? ` - ${effect.note}` : ''}`,
        at,
      )
    } else {
      appendLog(
        tx as unknown as LearningHubDB,
        attempt.id,
        `dispute_${action}`,
        `question ${current.cardId}`,
        at,
      )
    }
  }, db)
  // Read back what was written: the decision row carries the version the regrade produced, which the
  // in-memory decision cannot know before the transaction ran.
  const saved = getDispute(disputeId, workspaceId, opts)
  const savedDecision =
    saved && saved.decisions.length > 0 ? saved.decisions[saved.decisions.length - 1]! : null
  return {
    ok: true,
    dispute: saved ?? next,
    decision: savedDecision,
    resultVersion,
  }
}

function latestVersion(attemptId: number, db: LearningHubDB): number | null {
  const rows = db
    .select({ version: examResultVersions.version })
    .from(examResultVersions)
    .where(eq(examResultVersions.attemptId, attemptId))
    .orderBy(desc(examResultVersions.version))
    .all()
  return rows[0]?.version ?? null
}

/**
 * Write the next result version with the disputed question's credit replaced (ARE-619).
 *
 * The paper is regraded from the sitting's own snapshot and answers, the disputed question's credit is
 * replaced in thousandths (so a half credit is exact), and the profile's weights, bands and pass rule
 * are applied by `scorePaper` exactly as they were at submit time. The old version stays where it is.
 */
function regrade(
  db: LearningHubDB,
  attempt: ExamAttemptRow,
  dispute: Dispute,
  next: Dispute,
  at: string,
): number {
  const decision = next.decisions[next.decisions.length - 1]!
  const graded = gradePaper(attempt.configSnapshot, attempt.paper, attempt.answers, {
    endsAtMs: new Date(attempt.endsAt).getTime(),
    deckPolicy: attempt.diacriticsPolicy ?? 'ignore-diacritics',
  })
  const byCard = new Map(graded.lines.map((l) => [l.cardId, l]))
  const outcomesBySection = new Map<
    string,
    Array<{ answered: boolean; correctParts: number; totalParts: number }>
  >()
  const questions: Array<{
    stableId: string
    answered: boolean
    correctParts: number
    totalParts: number
  }> = []
  for (const paperSection of attempt.paper.sections) {
    const list: Array<{ answered: boolean; correctParts: number; totalParts: number }> = []
    for (const question of paperSection.questions) {
      const line = byCard.get(question.cardId)
      const disputed = question.cardId === dispute.cardId
      const credit = disputed ? decision.credit : line?.correct ? 1 : 0
      const answered = disputed ? true : (line?.answered ?? false)
      // Thousandths, so half credit is exact and the section's own rule still applies.
      const outcome = { answered, correctParts: Math.round(credit * 1000), totalParts: 1000 }
      list.push(outcome)
      questions.push({ stableId: String(question.cardId), ...outcome })
    }
    outcomesBySection.set(paperSection.id, list)
  }
  const sections = attempt.configSnapshot.sections.map((section) => ({
    id: section.id,
    outcomes: outcomesBySection.get(section.id) ?? [],
  }))
  const score: PaperScore = scorePaper(attempt.configSnapshot, sections)
  const version = (latestVersion(attempt.id, db) ?? 0) + 1
  db.insert(examResultVersions)
    .values({
      attemptId: attempt.id,
      version,
      reason: 'dispute_decision',
      score: JSON.stringify(score),
      questions: JSON.stringify(questions),
      note: decision.reason,
      createdAt: at,
    })
    .run()
  db.insert(examScoreOverrides)
    .values({
      attemptId: attempt.id,
      resultVersion: version,
      stableId: String(dispute.cardId),
      credit: String(decision.credit),
      reason: decision.reason,
      createdAt: at,
    })
    .run()
  db.update(examAttempts)
    .set({
      score,
      passed: score.passed,
      bandNameEn: score.band?.nameEn ?? null,
      bandNameAr: score.band?.nameAr ?? null,
      gradedAt: at,
      updatedAt: at,
    })
    .where(eq(examAttempts.id, attempt.id))
    .run()
  return version
}

function appendLog(
  db: LearningHubDB,
  attemptId: number,
  event: string,
  detail: string,
  at: string,
): void {
  db.insert(examAttemptLog).values({ attemptId, event, detail, at }).run()
}
