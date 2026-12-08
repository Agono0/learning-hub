/**
 * Mastery service — the single canonical path for BKT/Elo skill-mastery
 * updates (AGENTS.md rule 7: "One grading path… never update FSRS/XP/mastery
 * by hand"). Every site that records a graded skill response routes through
 * {@link applySkillResponse}; no other module may write `mastery` or
 * `elo_events`.
 *
 * Invariants (enforced here, documented for reviewers):
 * - Runs inside the caller's transaction — this module never opens its own
 *   (rule 6: async work precedes `withTransaction`).
 * - `elo_events` is append-only (rule 8): one row per response, never updated.
 * - FSRS card state is NEVER touched here: an exam answer is not a card
 *   review, so exam submits pass no card context and skip scheduling entirely.
 * - Both historical callers are preserved bit-for-bit (golden-tested in
 *   apps/web/tests/mastery-golden.test.ts):
 *   • exam submit — learnerAttempts defaults to the current mastery attempts;
 *   • review path  — passes `learnerAttempts: card.reps` explicitly (the FSRS
 *     repetition count drives the K decay on that path).
 *   These two conventions differ today; unifying them is a deliberate,
 *   separately-tested behavior change — never a side effect of refactoring.
 */
import { and, eq, isNull } from 'drizzle-orm'
import { applyReviewToMastery } from '@learning-hub/core/curriculum/pedagogy'
import { eloUpdate } from '@learning-hub/core/elo'
import { inCurriculumWorkspace } from './repos/curriculum-scope'
import { mastery, eloEvents } from './schema'
import type { Transaction } from './transaction'

/**
 * The ONE write path for `mastery` rows (#7072).
 *
 * `mastery.learner_id` and `revlog.actor_id` (migration 774, #6794) name the same identity: the
 * person who sat the review or the exam. They are spelled differently because each row says
 * something different about them - mastery is what a person knows, revlog is who acted - and a reader
 * that joins the two is joining one person, not two.
 */
export interface SkillResponseInput {
  /** Target skill (mastery.skill_id FK). */
  skillId: number
  /** Answer quality ∈ [0, 1] — 1 = fully correct (eloUpdate clamps internally). */
  outcome: number
  /** Correctness used for the BKT update and the attempts/correct tallies. */
  correct: boolean
  /**
   * Learner attempt count fed to the Elo K-decay (`eloUpdate` arg 4).
   * Omit → the current mastery row's attempts (exam-submit semantics).
   * The canonical review path passes the card's FSRS `reps` explicitly.
   */
  learnerAttempts?: number
  /** Wall-clock ms for the elo_events row; defaults to schema now(). */
  atMs?: number
  /**
   * The workspace the mastery row belongs to (#7072, #7073).
   *
   * Omitted, the row keeps the install's own scope: `mastery.workspace_id` stays null, which is what
   * every row written before the column existed carries, and what `inCurriculumWorkspace` reads as
   * the install's curriculum. A caller that knows the workspace has to say so, or the row it grades
   * is invisible to every scoped read of the same table.
   */
  workspaceId?: string | null
  /**
   * Whose mastery this row is (#7072). Omitted or null, the row is the blended one that predates the
   * learner column: one value for the whole install, or for the workspace once it has one. A caller
   * that knows the learner has to say so, or the row it grades belongs to nobody in particular.
   */
  learnerId?: string | null
}

export interface SkillResponseResult {
  skillId: number
  /** BKT posterior after this response (also written to mastery.p_known). */
  pKnownAfter: number
  ratingBefore: number
  ratingAfter: number
  attemptsAfter: number
  correctAfter: number
}

/**
 * Apply one graded skill response to the BKT/Elo mastery model — the ONE
 * write path for `mastery` rows and `elo_events` rows (rule 7).
 */
export function applySkillResponse(
  tx: Transaction,
  input: SkillResponseInput,
): SkillResponseResult {
  // A select on `skill_id` alone finds whichever workspace wrote first and then updates that row
  // (#7072). When the caller names a workspace the row is that workspace's row - the key that makes
  // two rows possible is `mastery_skill_install_uq` / `mastery_skill_scope_uq` (migration 774).
  const scope =
    input.workspaceId === undefined
      ? undefined
      : inCurriculumWorkspace(mastery.workspaceId, input.workspaceId)
  // The learner is part of the key now (#7072): a row that names one is that person's, and a row
  // that names none is the blended value that predates the column. Reading without this filter
  // finds whichever row was written first, which is the defect the column exists to end.
  const owner = input.learnerId ? eq(mastery.learnerId, input.learnerId) : isNull(mastery.learnerId)
  const row = tx
    .select()
    .from(mastery)
    .where(
      scope
        ? and(eq(mastery.skillId, input.skillId), owner, scope)
        : and(eq(mastery.skillId, input.skillId), owner),
    )
    .limit(1)
    .get()

  const before = row ?? { pKnown: 0.1, attempts: 0, correct: 0 }
  const after = applyReviewToMastery(before, input.correct)
  const learnerAttempts = input.learnerAttempts ?? row?.attempts ?? 0
  const eloCalc = eloUpdate(row?.elo ?? 1000, 1000, input.outcome, learnerAttempts, 0)
  const nowIso = input.atMs !== undefined ? new Date(input.atMs).toISOString() : undefined

  const eventValues = {
    skillId: input.skillId,
    ratingBefore: eloCalc.ratingBefore,
    ratingAfter: eloCalc.ratingAfter,
    itemDifficulty: eloCalc.itemDifficultyBefore,
    outcome: input.outcome,
    ...(nowIso !== undefined ? { createdAt: nowIso } : {}),
  }
  tx.insert(eloEvents).values(eventValues).run()

  if (row) {
    tx.update(mastery)
      .set({
        pKnown: after.pKnown,
        attempts: after.attempts,
        correct: after.correct,
        elo: eloCalc.ratingAfter,
        updatedAt: nowIso ?? new Date().toISOString(),
      })
      .where(eq(mastery.id, row.id))
      .run()
  } else {
    tx.insert(mastery)
      .values({
        skillId: input.skillId,
        pKnown: after.pKnown,
        attempts: after.attempts,
        correct: after.correct,
        elo: eloCalc.ratingAfter,
        ...(nowIso !== undefined ? { updatedAt: nowIso } : {}),
        ...(input.workspaceId !== undefined ? { workspaceId: input.workspaceId } : {}),
        ...(input.learnerId ? { learnerId: input.learnerId } : {}),
      })
      .onConflictDoNothing()
      .run()
  }

  return {
    skillId: input.skillId,
    pKnownAfter: after.pKnown,
    ratingBefore: eloCalc.ratingBefore,
    ratingAfter: eloCalc.ratingAfter,
    attemptsAfter: after.attempts,
    correctAfter: after.correct,
  }
}
