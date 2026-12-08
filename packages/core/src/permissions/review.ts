/**
 * Access reviewed on a schedule (spec 11.104, PRM-1080 to PRM-1089).
 *
 * A review is a snapshot plus a decision. It lists the people in a workspace (or in one folder) with
 * the role they hold and how much they can manage, lets each of them say whether they still need
 * that access, and lets the reviewer record one decision per person. Nothing here changes a grant:
 * the caller applies the decisions that {@link closeReview} returns, through the ordinary role and
 * grant writes, so a review can never be a second, quieter path to a permission.
 *
 * Pure: no database handle, no clock, no environment. Rows arrive already resolved by the repo; the
 * caller passes `nowMs` so "due" and "still open" are decided at read time rather than by a timer
 * inside this file.
 *
 * Three facts this file refuses to invent:
 *
 * - A person who was not answered and not decided is KEPT, and the record says so (PRM-1081 rule 6).
 *   A silent removal would be a mistake nobody could see afterwards.
 * - A person's own answer is evidence, never a decision (PRM-1082 rule 2, PRM-1089 rule 1). Only the
 *   reviewer's decision applies.
 * - The owner's row is read only, because only a transfer changes an owner (PRM-1083, PRM-1089 rule
 *   2). An admin's own row is ordinary, so an admin may decide it (PRM-1083 rule 4).
 */
import { roleRank } from '../access/effective-role'
import type { BuiltinRole } from '../workspace/capabilities'

/** A review repeats on this cadence. Our number, stated in the UI (PRM-1080 rule 6). */
export const REVIEW_SCHEDULE_DAYS = 90

/** How long the record of a review is kept. Our number (PRM-1086 rule 5). */
export const REVIEW_RECORD_RETENTION_DAYS = 730

/** The three decisions, in the order the screen offers them (PRM-1081 rule 1). */
export const REVIEW_DECISIONS = ['keep', 'lower', 'remove'] as const
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number]

/** The three answers a person may give. `no_answer` is a state, not a choice (PRM-1082 rule 2). */
export const REVIEW_ANSWERS = ['still_needed', 'no_longer_needed', 'no_answer'] as const
export type ReviewAnswer = (typeof REVIEW_ANSWERS)[number]

/** Why a review could not start, or a decision could not be recorded. Stable strings. */
export type ReviewError =
  | 'archived'
  | 'member_management_required'
  | 'review_closed'
  | 'unknown_member'
  | 'owner_row_read_only'
  | 'line_required'
  | 'not_a_decision'

/** Audit actions this slice writes. Stable strings, never reused (same rule as capability names). */
export const REVIEW_AUDIT_ACTIONS = {
  started: 'review.started',
  decided: 'review.decided',
  closed: 'review.closed',
  skipped: 'review.skipped',
} as const

/**
 * The seven limit sentences (PRM-1089). Each is its own key so the list survives translation in
 * order, which is the same rule the overview's limits follow.
 */
export const REVIEW_LIMIT_KEYS = [
  'access.review.limit.need',
  'access.review.limit.owner',
  'access.review.limit.admins',
  'access.review.limit.archived',
  'access.review.limit.truth',
  'access.review.limit.vault',
  'access.review.limit.security',
] as const

/** A review covers a whole workspace, or one folder inside it (PRM-1080 rule 4, PRM-1084). */
export type ReviewScope =
  { kind: 'workspace' } | { kind: 'folder'; folderId: string; folderTitle: string }

/** A member as the repo resolved them: role, guest standing, and how much they can manage. */
export interface ReviewMember {
  actorId: string
  displayName: string
  /** The workspace role, or null for a guest who holds only page grants. */
  role: BuiltinRole | null
  /** A guest row, listed with the guest marker rather than hidden (PRM-1084 rule 5). */
  isGuest: boolean
  isOwner: boolean
  /** Items this person can change, counted through the same resolver an item uses. */
  manageableCount: number
}

/** An item and how wide its audience is, so an owner can see a folder that is wider than expected. */
export interface ReviewAudience {
  pageId: string
  title: string
  folderId: string | null
  audienceCount: number
}

/** A person's own answer, with the time it was given, or null when they have not answered. */
export interface ReviewAnswerRecord {
  actorId: string
  answer: ReviewAnswer
  answeredAtMs: number | null
}

/** Who is running the review, and what they are allowed to do (PRM-1088). */
export interface ReviewerContext {
  actorId: string
  isOwner: boolean
  /** True when the reviewer holds the member management capability (PRM-410). */
  canManageMembers: boolean
}

/** One person's line in the review. */
export interface ReviewRow {
  actorId: string
  displayName: string
  role: BuiltinRole | null
  isGuest: boolean
  isOwner: boolean
  manageableCount: number
  /** What the person said about their own access. Evidence, never a decision. */
  answer: ReviewAnswer
  /** True when the person has not answered: kept by default and marked (PRM-1085). */
  silent: boolean
  /** The owner's row carries no decision control (PRM-1083 rule 1). */
  readOnly: boolean
  readOnlyReason: 'owner' | null
  /** The recorded decision. Every row starts at `keep`, which is also what undecided means. */
  decision: ReviewDecision
  /** The line the person will read. Required for `lower` and `remove` (PRM-1081 rule 2). */
  decisionLine: string | null
  /** True when the reviewer is an admin deciding another admin: a recommendation, not an action. */
  recommendation: boolean
  /** True when the decision changes a grant at close. */
  applies: boolean
}

export interface Review {
  scope: ReviewScope
  reviewerActorId: string
  startedAtMs: number
  closedAtMs: number | null
  /** True when the review closed because the workspace was archived (PRM-1087 rule 4). */
  closedByArchive: boolean
  /** The cadence the owner chose for the next review, in days. */
  scheduleDays: number
  rows: readonly ReviewRow[]
  audiences: readonly ReviewAudience[]
  /** How many people have not answered, shown in the header (PRM-1085 rule 1). */
  silentCount: number
}

/** One decision as it is applied at close. */
export interface DecisionApplication {
  actorId: string
  decision: Exclude<ReviewDecision, 'keep'>
  line: string
  /** The role the person held before the review, so the caller can write the change. */
  fromRole: BuiltinRole | null
  /** The role the decision leaves them at, or null when the decision removes them. */
  toRole: BuiltinRole | null
}

/** What a close did: what applied, who stayed because nobody decided, and whether it was skipped. */
export interface ReviewClose {
  review: Review
  applied: readonly DecisionApplication[]
  /** People with no decision, kept, and named in the record (PRM-1081 rule 6, PRM-1085 rule 3). */
  keptUndecided: readonly string[]
  /** Recommendations an admin recorded that the owner still has to apply (PRM-1088 rule 2). */
  recommendations: readonly DecisionApplication[]
  /** True when the close applied nothing because the workspace is archived (PRM-1087 rule 4). */
  skipped: boolean
}

/** The record of a review, as the owner, an admin, or one person reads it (PRM-1086). */
export interface ReviewRecord {
  scope: ReviewScope
  reviewerActorId: string
  startedAtMs: number
  closedAtMs: number | null
  closedByArchive: boolean
  decisions: readonly { actorId: string; decision: ReviewDecision; line: string | null }[]
  answers: readonly ReviewAnswerRecord[]
  keptUndecided: readonly string[]
  /** Absolute epoch ms; the record is kept for two years from the close. */
  retainUntilMs: number
}

/** A row of the export an outside auditor reads: ids, roles and decisions, and no item text. */
export interface ReviewExportRow {
  actorId: string
  role: string
  decision: ReviewDecision
  answer: ReviewAnswer
}

/**
 * Can this person start a review here?
 *
 * Two refusals, both stated rather than silent: an archived workspace cannot start one (PRM-1087
 * rule 1), and starting needs the member management capability (PRM-1088 rule 1).
 */
export function reviewStartCheck(input: {
  workspaceArchived: boolean
  reviewer: ReviewerContext
}):
  | { ok: true }
  | { ok: false; reason: Extract<ReviewError, 'archived' | 'member_management_required'> } {
  if (input.workspaceArchived) return { ok: false, reason: 'archived' }
  if (!input.reviewer.canManageMembers) return { ok: false, reason: 'member_management_required' }
  return { ok: true }
}

/**
 * Build the review: every member with their role and manageable count, each item's audience, and the
 * answer each person has already given. Read only until a decision is recorded (PRM-1080 rule 5).
 *
 * A folder review lists the folder's own audience and the audience of the items inside it, and
 * nothing outside the folder (PRM-1084 rules 1 and 6). The caller narrows the inputs; this function
 * enforces the second half of that rule by dropping any audience row whose folder is not the scope's
 * folder, so a caller cannot widen a folder review by passing the whole workspace.
 */
export function buildReview(input: {
  scope: ReviewScope
  reviewer: ReviewerContext
  startedAtMs: number
  scheduleDays?: number
  members: readonly ReviewMember[]
  audiences: readonly ReviewAudience[]
  answers: readonly ReviewAnswerRecord[]
}): Review {
  const answersByActor = new Map<string, ReviewAnswerRecord>()
  for (const record of input.answers) answersByActor.set(record.actorId, record)

  const rows: ReviewRow[] = input.members.map((member) => {
    const answer = answersByActor.get(member.actorId)
    const answerValue: ReviewAnswer = answer ? answer.answer : 'no_answer'
    return {
      actorId: member.actorId,
      displayName: member.displayName,
      role: member.role,
      isGuest: member.isGuest,
      isOwner: member.isOwner,
      manageableCount: member.manageableCount,
      answer: answerValue,
      silent: answerValue === 'no_answer',
      readOnly: member.isOwner,
      readOnlyReason: member.isOwner ? 'owner' : null,
      decision: 'keep',
      decisionLine: null,
      recommendation: false,
      applies: false,
    }
  })

  const scope = input.scope
  // A folder review is about the folder's own audience and the items inside it. The folder's row
  // names itself as its page and no folder (it is the folder), so filtering on `folderId` alone
  // dropped the one row the review exists to show.
  const audiences =
    scope.kind === 'folder'
      ? input.audiences.filter(
          (row) => row.pageId === scope.folderId || row.folderId === scope.folderId,
        )
      : input.audiences

  return {
    scope: input.scope,
    reviewerActorId: input.reviewer.actorId,
    startedAtMs: input.startedAtMs,
    closedAtMs: null,
    closedByArchive: false,
    scheduleDays: input.scheduleDays ?? REVIEW_SCHEDULE_DAYS,
    rows,
    audiences,
    silentCount: rows.filter((row) => row.silent).length,
  }
}

/**
 * Record one decision.
 *
 * Refusals are explicit because each one protects a person: the owner's row has no decision
 * (PRM-1083), `lower` and `remove` need a line the person will read (PRM-1081 rule 2), and a closed
 * review takes no new decisions (rule 5 allows changes until close, not after).
 *
 * An admin deciding another admin produces a recommendation the owner applies, rather than an action
 * (PRM-1088 rule 2). Two admins cannot lower each other; the owner is the tie break.
 */
export function decide(input: {
  review: Review
  actorId: string
  decision: ReviewDecision
  line?: string | null
  by: ReviewerContext
}): { review: Review } | { error: ReviewError } {
  if (input.review.closedAtMs !== null) return { error: 'review_closed' }
  if (!REVIEW_DECISIONS.includes(input.decision)) return { error: 'not_a_decision' }

  const target = input.review.rows.find((row) => row.actorId === input.actorId)
  if (!target) return { error: 'unknown_member' }
  if (target.readOnly) return { error: 'owner_row_read_only' }

  const line = input.line?.trim() ?? ''
  if (input.decision !== 'keep' && line === '') return { error: 'line_required' }

  const targetIsAdmin = !target.isOwner && target.role === 'admin'
  // Two admins cannot lower each other (PRM-1088 rule 2), and the owner is the tie break. Deciding
  // your own row is not that: an admin's own role is an ordinary row, so the decision applies.
  const recommendation =
    !input.by.isOwner && targetIsAdmin && !target.isGuest && input.by.actorId !== input.actorId

  const rows = input.review.rows.map((row) => {
    if (row.actorId !== input.actorId) return row
    return {
      ...row,
      decision: input.decision,
      decisionLine: input.decision === 'keep' ? null : line,
      recommendation,
      applies: input.decision !== 'keep' && !recommendation,
    }
  })

  return {
    review: {
      ...input.review,
      rows,
      silentCount: rows.filter((row) => row.silent).length,
    },
  }
}

/**
 * Close the review and return what to apply.
 *
 * Decisions apply together, at the end (PRM-1081 rule 4), so nobody is removed halfway through. A
 * person with no decision is kept and named (rules 5 and 6). A workspace archived before the close
 * applies nothing: a role change is a write, and an archived workspace takes no writes (PRM-1087
 * rule 4), so the review closes with the archive and the record says so.
 */
export function closeReview(input: {
  review: Review
  closedAtMs: number
  workspaceArchived: boolean
  loweredRole: (role: BuiltinRole) => BuiltinRole | null
}): ReviewClose {
  const applied: DecisionApplication[] = []
  const recommendations: DecisionApplication[] = []
  const keptUndecided: string[] = []

  for (const row of input.review.rows) {
    if (row.readOnly) continue
    // Rules 5 and 6: a person with no decision is kept and named. The test is the decision, not
    // the answer - someone who answered and was left undecided is still kept, and the record has to
    // name them, or the next review cannot tell who was passed over.
    if (row.decision === 'keep') {
      keptUndecided.push(row.actorId)
      continue
    }
    const line = row.decisionLine ?? ''
    const toRole =
      row.decision === 'remove' ? null : row.role === null ? null : input.loweredRole(row.role)
    const application: DecisionApplication = {
      actorId: row.actorId,
      decision: row.decision,
      line,
      fromRole: row.role,
      toRole,
    }
    if (row.recommendation) recommendations.push(application)
    else applied.push(application)
  }

  const skipped = input.workspaceArchived
  return {
    review: {
      ...input.review,
      closedAtMs: input.closedAtMs,
      closedByArchive: skipped,
    },
    applied: skipped ? [] : applied,
    recommendations: skipped ? [] : recommendations,
    keptUndecided,
    skipped,
  }
}

/**
 * What a folder removal reaches (PRM-1084 rules 2 and 3).
 *
 * A removal in a folder review removes the folder's own grant and the grants on the items inside it,
 * which is what the confirmation names. A grant outside the folder is never touched, and the
 * workspace role is not changed from a folder review at all (rule 4), so it is not returned here.
 */
export function folderRemovalGrants(input: {
  scope: ReviewScope
  actorId: string
  grants: readonly { id: string; pageId: string; principalId: string; scope: 'page' | 'tree' }[]
  pagesInFolder: readonly string[]
}): readonly string[] {
  if (input.scope.kind !== 'folder') return []
  const inside = new Set(input.pagesInFolder)
  inside.add(input.scope.folderId)
  return input.grants
    .filter((grant) => grant.principalId === input.actorId && inside.has(grant.pageId))
    .map((grant) => grant.id)
}

/**
 * The record of a review: scope, reviewer, times, each decision with its line, and each answer
 * (PRM-1086 rule 1). Kept for two years from the close (rule 5).
 */
export function reviewRecord(input: {
  review: Review
  close: ReviewClose
  answers: readonly ReviewAnswerRecord[]
}): ReviewRecord {
  const closedAtMs = input.review.closedAtMs ?? input.close.review.closedAtMs
  return {
    scope: input.review.scope,
    reviewerActorId: input.review.reviewerActorId,
    startedAtMs: input.review.startedAtMs,
    closedAtMs,
    closedByArchive: input.close.skipped,
    decisions: input.review.rows
      .filter((row) => !row.readOnly)
      .map((row) => ({ actorId: row.actorId, decision: row.decision, line: row.decisionLine })),
    answers: input.answers,
    keptUndecided: input.close.keptUndecided,
    retainUntilMs:
      (closedAtMs ?? input.review.startedAtMs) + REVIEW_RECORD_RETENTION_DAYS * 86_400_000,
  }
}

/**
 * The export an outside auditor reads: ids, roles, decisions and answers, and no item text (PRM-1086
 * rule 6). Deliberately a table and not a document, because a review is about grants.
 */
export function reviewExportRows(
  record: ReviewRecord,
  rows: readonly ReviewRow[],
): readonly ReviewExportRow[] {
  const answersByActor = new Map<string, ReviewAnswer>()
  for (const answer of record.answers) answersByActor.set(answer.actorId, answer.answer)
  return rows
    .filter((row) => !row.readOnly)
    .map((row) => ({
      actorId: row.actorId,
      role: row.role ?? 'guest',
      decision: row.decision,
      answer: answersByActor.get(row.actorId) ?? 'no_answer',
    }))
}

/** Can one person read this line? Each person reads their own and nobody else's (PRM-1086 rules 2, 3). */
export function mayReadReviewLine(input: {
  viewerActorId: string
  lineActorId: string
  viewerIsOwner: boolean
  viewerCanManageMembers: boolean
}): boolean {
  if (input.viewerIsOwner || input.viewerCanManageMembers) return true
  return input.viewerActorId === input.lineActorId
}

/** Is the next review due? A due review in an archived workspace is skipped, not run (PRM-1087). */
export function isReviewDue(input: {
  scheduleDays: number
  lastStartedAtMs: number
  nowMs: number
}): boolean {
  return input.nowMs >= nextReviewAtMs(input.lastStartedAtMs, input.scheduleDays)
}

/** When the next review falls due. */
export function nextReviewAtMs(lastStartedAtMs: number, scheduleDays: number): number {
  return lastStartedAtMs + scheduleDays * 86_400_000
}

/**
 * Does a decision actually lower the person? `lower` on the lowest role is a keep in effect, and the
 * screen says so rather than recording a change that changes nothing.
 */
export function decisionChangesRole(input: {
  role: BuiltinRole | null
  decision: ReviewDecision
  loweredRole: (role: BuiltinRole) => BuiltinRole | null
}): boolean {
  if (input.decision === 'keep') return false
  if (input.decision === 'remove') return input.role !== null
  if (input.role === null) return false
  const lowered = input.loweredRole(input.role)
  if (lowered === null) return false
  return roleRank(lowered) < roleRank(input.role)
}
