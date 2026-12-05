/**
 * Review rules and approvals storage (spec 09 COL-038). The rules — who may
 * approve, when a rejection is allowed, what a version hash does to an earlier
 * approval — live in `@learning-hub/core/collaboration/approvals`; this file
 * stores what those rules decide.
 */
import { desc, eq } from 'drizzle-orm'
import {
  approvalStatus,
  decide,
  removeReviewer as removeReviewerRule,
  type ApprovalDecision,
  type ApprovalRefusal,
  type ApprovalStatus,
  type ReviewApproval,
  type ReviewRule,
} from '@learning-hub/core/collaboration/approvals'
import { getDb, type LearningHubDB } from '../client'
import { reviewApprovals, reviewRules } from '../schema'

function toRule(row: typeof reviewRules.$inferSelect): ReviewRule {
  let reviewerIds: string[] = []
  try {
    const parsed: unknown = JSON.parse(row.reviewerIds)
    if (Array.isArray(parsed))
      reviewerIds = parsed.filter((id): id is string => typeof id === 'string')
  } catch {
    reviewerIds = []
  }
  return {
    id: row.id,
    pageId: row.pageId,
    requiredApprovals: row.requiredApprovals,
    reviewerIds,
    selfApproval: row.selfApproval === 1,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
  }
}

function toApproval(row: typeof reviewApprovals.$inferSelect): ReviewApproval {
  return {
    ruleId: row.ruleId,
    pageId: row.pageId,
    versionHash: row.versionHash,
    reviewerId: row.reviewerId,
    decision: row.decision as ApprovalDecision,
    comment: row.comment ?? null,
    createdAt: row.createdAt,
  }
}

/** A page's rule, or null when the page needs no approval. */
export function getReviewRule(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): ReviewRule | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(reviewRules).where(eq(reviewRules.pageId, pageId)).get()
  return row ? toRule(row) : null
}

/** Create or replace a page's rule. */
export function saveReviewRule(
  input: {
    id: string
    pageId: string
    requiredApprovals: number
    reviewerIds: readonly string[]
    selfApproval?: boolean
    createdBy: string
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): ReviewRule {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getReviewRule(input.pageId, { db })
  if (existing) {
    db.update(reviewRules)
      .set({
        requiredApprovals: input.requiredApprovals,
        reviewerIds: JSON.stringify([...input.reviewerIds]),
        selfApproval: input.selfApproval ? 1 : 0,
      })
      .where(eq(reviewRules.id, existing.id))
      .run()
    return {
      ...existing,
      requiredApprovals: input.requiredApprovals,
      reviewerIds: [...input.reviewerIds],
      selfApproval: input.selfApproval === true,
    }
  }
  const row = {
    id: input.id,
    pageId: input.pageId,
    requiredApprovals: input.requiredApprovals,
    reviewerIds: JSON.stringify([...input.reviewerIds]),
    selfApproval: input.selfApproval ? 1 : 0,
    createdBy: input.createdBy,
    createdAt: now,
  }
  db.insert(reviewRules).values(row).run()
  return toRule({ ...row })
}

/** Every decision recorded on a page, newest first. */
export function listReviewApprovals(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): ReviewApproval[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(reviewApprovals)
    .where(eq(reviewApprovals.pageId, pageId))
    .orderBy(desc(reviewApprovals.createdAt))
    .all()
    .map(toApproval)
}

export type RecordApprovalOutcome =
  | { ok: true; approval: ReviewApproval; status: ApprovalStatus }
  | { ok: false; key: ApprovalRefusal | 'approvals.no-rule' }

/**
 * Record one decision on the page's current version, or refuse it. The status
 * that comes back is the page's state after the decision, which is what the
 * publish gate and the banner read.
 */
export function recordReviewApproval(
  input: {
    id: string
    pageId: string
    versionHash: string
    reviewerId: string
    authorId: string
    decision: ApprovalDecision
    comment?: string | null
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): RecordApprovalOutcome {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const rule = getReviewRule(input.pageId, { db })
  if (!rule) return { ok: false, key: 'approvals.no-rule' }
  const approval: ReviewApproval = {
    ruleId: rule.id,
    pageId: input.pageId,
    versionHash: input.versionHash,
    reviewerId: input.reviewerId,
    decision: input.decision,
    comment: input.comment ?? null,
    createdAt: now,
  }
  const allowed = decide({ rule, authorId: input.authorId, approval })
  if (!allowed.ok) return allowed
  // One decision per reviewer per version: a second decision replaces the first.
  const prior = db
    .select()
    .from(reviewApprovals)
    .where(eq(reviewApprovals.pageId, input.pageId))
    .all()
    .filter((row) => row.versionHash === input.versionHash && row.reviewerId === input.reviewerId)
  for (const row of prior) {
    db.delete(reviewApprovals).where(eq(reviewApprovals.id, row.id)).run()
  }
  db.insert(reviewApprovals)
    .values({
      id: input.id,
      ruleId: rule.id,
      pageId: input.pageId,
      versionHash: input.versionHash,
      reviewerId: input.reviewerId,
      decision: input.decision,
      comment: input.comment ?? null,
      createdAt: now,
    })
    .run()
  return {
    ok: true,
    approval,
    status: approvalStatus({
      rule,
      approvals: listReviewApprovals(input.pageId, { db }),
      currentHash: input.versionHash,
    }),
  }
}

/** The page's approval state at one version hash. */
export function reviewApprovalStatus(
  input: { pageId: string; currentHash: string },
  opts: { db?: LearningHubDB } = {},
): ApprovalStatus {
  const db = opts.db ?? getDb()
  return approvalStatus({
    rule: getReviewRule(input.pageId, { db }),
    approvals: listReviewApprovals(input.pageId, { db }),
    currentHash: input.currentHash,
  })
}

/** Drop a reviewer who lost write access; the rule recomputes around the rest. */
export function dropReviewer(
  input: { pageId: string; reviewerId: string },
  opts: { db?: LearningHubDB } = {},
): { rule: ReviewRule; notifyOwner: boolean } | null {
  const db = opts.db ?? getDb()
  const rule = getReviewRule(input.pageId, { db })
  if (!rule) return null
  const removed = removeReviewerRule({ rule, reviewerId: input.reviewerId })
  if (!removed) return null
  db.update(reviewRules)
    .set({
      requiredApprovals: removed.rule.requiredApprovals,
      reviewerIds: JSON.stringify([...removed.rule.reviewerIds]),
    })
    .where(eq(reviewRules.id, rule.id))
    .run()
  return removed
}
