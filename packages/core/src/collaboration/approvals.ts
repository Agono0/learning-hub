/**
 * Review and approval workflow (spec 09 COL-038): a page can require one or more
 * reviewers to approve a version before it is published.
 *
 * Rules this module owns:
 *  - a rule names the page, how many approvals it needs, who may approve and
 *    whether the author's own approval counts (default: no);
 *  - an approval binds to one page version hash, so any later edit invalidates
 *    it and the page reads "changed since approval";
 *  - a rejection needs a comment and leaves the review open;
 *  - a reviewer who loses write access drops out of the count and the rule
 *    recomputes against the people who remain;
 *  - an open review blocks publishing only. Editing is never blocked by it.
 */

export type ApprovalDecision = 'approved' | 'rejected'

export interface ReviewRule {
  id: string
  pageId: string
  /** How many approvals the page needs before it may be published. */
  requiredApprovals: number
  /** Everyone who may approve, in the order the owner picked them. */
  reviewerIds: readonly string[]
  /** Whether the author's own approval counts. Defaults to false. */
  selfApproval: boolean
  createdBy: string
  createdAt: number
}

export interface ReviewApproval {
  ruleId: string
  pageId: string
  /** The page version the decision was made on. */
  versionHash: string
  reviewerId: string
  decision: ApprovalDecision
  /** Required on a rejection; optional on an approval. */
  comment: string | null
  createdAt: number
}

export type ApprovalRefusal = 'approvals.not-reviewer' | 'approvals.self' | 'approvals.comment'

/** A page with no rule needs no approval; a rule with no reviewers needs none either. */
export function approvalsRequired(rule: ReviewRule | null): number {
  if (!rule) return 0
  return Math.min(rule.requiredApprovals, rule.reviewerIds.length)
}

/** Only a listed reviewer approves, the author only when the rule allows it. */
export function canDecide(input: {
  rule: ReviewRule
  reviewerId: string
  authorId: string
}): { ok: true } | { ok: false; key: ApprovalRefusal } {
  if (!input.rule.reviewerIds.includes(input.reviewerId))
    return { ok: false, key: 'approvals.not-reviewer' }
  if (input.reviewerId === input.authorId && !input.rule.selfApproval)
    return { ok: false, key: 'approvals.self' }
  return { ok: true }
}

/**
 * Record one decision, or refuse it. A rejection without a comment is refused; a
 * second decision by the same reviewer on the same version replaces the first.
 */
export function decide(input: {
  rule: ReviewRule
  authorId: string
  approval: ReviewApproval
}): { ok: true; approvals: ReviewApproval } | { ok: false; key: ApprovalRefusal } {
  const allowed = canDecide({
    rule: input.rule,
    reviewerId: input.approval.reviewerId,
    authorId: input.authorId,
  })
  if (!allowed.ok) return allowed
  if (input.approval.decision === 'rejected' && !input.approval.comment?.trim())
    return { ok: false, key: 'approvals.comment' }
  return { ok: true, approvals: input.approval }
}

export interface ApprovalStatus {
  /** Approvals on the current version, one per reviewer. */
  approved: string[]
  /** Reviewers who rejected the current version, with their comment. */
  rejected: { reviewerId: string; comment: string | null }[]
  required: number
  /** True when the current version has enough approvals. */
  satisfied: boolean
  /** True when someone approved an older version and the page has moved on. */
  changedSinceApproval: boolean
  /** Publishing waits while a rule is unsatisfied. Editing never waits. */
  blocksPublish: boolean
}

/** The page's approval state at one version hash. */
export function approvalStatus(input: {
  rule: ReviewRule | null
  approvals: readonly ReviewApproval[]
  currentHash: string
}): ApprovalStatus {
  const required = approvalsRequired(input.rule)
  const current = input.rule
    ? input.approvals.filter(
        (approval) =>
          approval.ruleId === input.rule!.id && approval.versionHash === input.currentHash,
      )
    : []
  const approved = [
    ...new Set(current.filter((a) => a.decision === 'approved').map((a) => a.reviewerId)),
  ]
  const rejected = current
    .filter((a) => a.decision === 'rejected')
    .map((a) => ({ reviewerId: a.reviewerId, comment: a.comment }))
  const satisfied = required === 0 ? true : approved.length >= required
  const changedSinceApproval = input.approvals.some(
    (approval) =>
      approval.versionHash !== input.currentHash &&
      (approval.decision === 'approved' || approval.decision === 'rejected'),
  )
  return {
    approved,
    rejected,
    required,
    satisfied,
    changedSinceApproval,
    blocksPublish: required > 0 && !satisfied,
  }
}

/**
 * Drop a reviewer who lost write access. The rule keeps its head count, capped by
 * the reviewers who remain, and the owner is told the rule changed.
 */
export function removeReviewer(input: {
  rule: ReviewRule
  reviewerId: string
}): { rule: ReviewRule; notifyOwner: boolean } | null {
  if (!input.rule.reviewerIds.includes(input.reviewerId)) return null
  const reviewerIds = input.rule.reviewerIds.filter((id) => id !== input.reviewerId)
  return {
    rule: {
      ...input.rule,
      reviewerIds,
      requiredApprovals: Math.min(input.rule.requiredApprovals, Math.max(reviewerIds.length, 1)),
    },
    notifyOwner: true,
  }
}
