/**
 * Erasure of a member's identity from one workspace (MDR-002, spec 15.17):
 * the person's name, address and profile go, their attribution is replaced by
 * a stated placeholder, their membership ends, and the content they wrote
 * stays with the workspace.
 *
 * Invariants:
 * - Content stays (rule 2): a departing member cannot delete a page other
 *   members rely on, and the request screen says so before the request.
 * - The review-history choice is stated, never silent (rule 3). A request
 *   without it is refused rather than decided for the person.
 * - Audit entries keep their action and lose the name (rule 4), because an
 *   audit log with holes is worse than one with a placeholder.
 * - A sole owner is refused with the ownership reason (rule 8), because
 *   ownership has to move first (ADX-004).
 * - The placeholder is a translation key, not an English word: the screen is
 *   translated and mirrors (the file's Arabic and RTL note).
 */

/** Translation key the screen renders in the reader's language. */
export const ERASURE_PLACEHOLDER_KEY = 'privacy.erasure.placeholder'

/** Rule 3: what happens to review history, chosen on the request screen. */
export type ReviewHistoryChoice = 'delete' | 'keep-with-placeholder'

/** One erasure request as the screen submits it. */
export interface ErasureRequest {
  readonly workspaceId: string
  readonly principalId: string
  /** Rule 8: an owner who is the workspace's only owner cannot be erased. */
  readonly isSoleOwner: boolean
  /** Rule 3: undefined when the screen did not ask. */
  readonly reviewHistory?: ReviewHistoryChoice
}

/** Why an erasure was refused. */
export type ErasureRefusalReason = 'sole-owner' | 'review-history-not-stated'

/** The steps a completed erasure performs, in order. */
export type ErasureStep =
  | 'remove-identity'
  | 'replace-attribution'
  | 'end-membership'
  | 'rewrite-audit-actor'
  | 'notify-owner'

/** What an allowed erasure will do. */
export interface ErasurePlan {
  readonly workspaceId: string
  readonly principalId: string
  readonly placeholderKey: string
  readonly reviewHistory: ReviewHistoryChoice
  /** Rule 5: what the workspace must keep, in the screen's plain words. */
  readonly scopeStatementKeys: readonly string[]
  readonly steps: readonly ErasureStep[]
}

export type ErasureDecision =
  | { readonly allowed: true; readonly plan: ErasurePlan }
  | { readonly allowed: false; readonly reason: ErasureRefusalReason }

/** A stored row that erasure may touch. */
export interface ErasureRow {
  readonly id: string
  readonly kind: 'content' | 'review' | 'audit'
  readonly principalId: string
  /** Audit rows keep this (rule 4). */
  readonly action?: string
  /** Content rows keep this (rule 2). */
  readonly body?: string
}

/** One row after erasure. `actorName` is the placeholder key when it was theirs. */
export interface ErasedRow {
  readonly id: string
  readonly kind: ErasureRow['kind']
  /** Cleared for the erased person, whose identity is gone (rule 1). */
  readonly principalId: string | null
  readonly actorName: string | null
  readonly action?: string
  readonly body?: string
}

/** The result of applying a plan to the stored rows. */
export interface ErasureResult {
  readonly rows: readonly ErasedRow[]
  readonly placeholderKey: string
  readonly deletedReviews: number
  readonly keptContent: number
  readonly keptAuditActions: number
}

/**
 * Rules 3, 5, 7 and 8: decide whether the erasure may proceed and what it does.
 *
 * @param request the request as the screen submits it
 */
export function planErasure(request: ErasureRequest): ErasureDecision {
  if (request.isSoleOwner) return { allowed: false, reason: 'sole-owner' }
  if (request.reviewHistory === undefined) {
    return { allowed: false, reason: 'review-history-not-stated' }
  }
  return {
    allowed: true,
    plan: {
      workspaceId: request.workspaceId,
      principalId: request.principalId,
      placeholderKey: ERASURE_PLACEHOLDER_KEY,
      reviewHistory: request.reviewHistory,
      scopeStatementKeys: [
        'privacy.erasure.scope.content-stays',
        'privacy.erasure.scope.records-kept',
        'privacy.erasure.scope.irreversible',
      ],
      steps: [
        'remove-identity',
        'replace-attribution',
        'end-membership',
        'rewrite-audit-actor',
        'notify-owner',
      ],
    },
  }
}

/**
 * Rules 2, 3 and 4: apply a plan to the stored rows. Content keeps its body,
 * audit rows keep their action, review rows follow the stated choice, and the
 * person's name is replaced everywhere it was theirs.
 *
 * @param rows every row in the workspace
 * @param plan the plan returned by {@link planErasure}
 */
export function applyErasure(rows: readonly ErasureRow[], plan: ErasurePlan): ErasureResult {
  const out: ErasedRow[] = []
  let deletedReviews = 0
  let keptContent = 0
  let keptAuditActions = 0
  for (const row of rows) {
    const mine = row.principalId === plan.principalId
    if (mine && row.kind === 'review' && plan.reviewHistory === 'delete') {
      deletedReviews += 1
      continue
    }
    if (mine && row.kind === 'content') keptContent += 1
    if (mine && row.kind === 'audit') keptAuditActions += 1
    out.push({
      id: row.id,
      kind: row.kind,
      principalId: mine ? null : row.principalId,
      actorName: mine ? plan.placeholderKey : null,
      action: row.action,
      body: row.body,
    })
  }
  return {
    rows: out,
    placeholderKey: plan.placeholderKey,
    deletedReviews,
    keptContent,
    keptAuditActions,
  }
}
