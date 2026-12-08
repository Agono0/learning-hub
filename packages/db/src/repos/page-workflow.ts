/**
 * Page status, review requests, freshness and verification (spec 04.35 PGS-460 to PGS-465,
 * migration 204). Workspace-scoped; the actor is always the server-resolved principal.
 *
 * Every change writes a page audit row with ids and keys only (the "page event" of PGS-460 rule 6):
 * `status.changed:<key>`, `review.requested`, `review.voted:<vote>`, `review.canceled`,
 * `page.renewed`, `page.verified` and `page.unverified`. Those rows are not content edits, so the
 * verified check ignores them when it asks who edited the page since (PGS-464 rule 3).
 */
import { and, asc, desc, eq, gt, inArray, isNull, ne } from 'drizzle-orm'
import {
  DEFAULT_STATUSES,
  DEFAULT_STATUS_KEYS,
  MAX_REVIEW_COMMENT,
  approvalsFlagged,
  defaultStatusLabelKey,
  freshnessView,
  isKnownStatus,
  isReviewInterval,
  overdueDays,
  reviewStateFor,
  statusChangeRefused,
  statusForReview,
  validateReviewRequest,
  validateStatusList,
  verifiedState,
  verifiedUntilFrom,
  type FreshnessView,
  type PageReviewState,
  type PageReviewVote,
  type ReviewRequestProblem,
  type StatusColor,
  type StatusProblem,
  type StatusValue,
  type VerifiedState,
} from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../client'
import {
  pageAuditLog,
  pageFreshness,
  pageApprovalRequests,
  pageStatus,
  reviewVotes,
  workspacePages,
  workspaceStatuses,
} from '../schema'
import { appendPageAudit } from './page-audit'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import { withTransaction } from '../transaction'

type Db = LearningHubDB

const NOT_CONTENT = /^(relation|status|review|page)\./

/** Today's calendar day as `YYYY-MM-DD` in the server's local day (the workspace day in this build). */
export function localDay(now: number): string {
  const d = new Date(now)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

function livePage(db: Db, workspaceId: string, id: string) {
  return db
    .select({
      id: workspacePages.id,
      title: workspacePages.title,
      icon: workspacePages.icon,
      createdAt: workspacePages.createdAt,
      updatedAt: workspacePages.updatedAt,
    })
    .from(workspacePages)
    .where(
      and(
        eq(workspacePages.id, id),
        eq(workspacePages.workspaceId, workspaceId),
        isNull(workspacePages.deletedAt),
      ),
    )
    .get()
}

function log(
  db: Db,
  workspaceId: string,
  pageId: string,
  actorId: string,
  detail: string,
  now: number,
) {
  appendPageAudit({ workspaceId, pageId, action: 'edit', actorId, detail, now, db })
}

// ─── Status values (PGS-460) ─────────────────────────────────────────────────────────────────

export interface StatusListItem extends StatusValue {
  /** The catalog key of the default label, used when the workspace has not renamed it. */
  labelKey: string | null
}

/** The workspace's status values: stored rows, or the defaults when it never changed them. */
export function listStatuses(workspaceId: string, db: Db = getDb()): StatusListItem[] {
  const rows = db
    .select()
    .from(workspaceStatuses)
    .where(eq(workspaceStatuses.workspaceId, workspaceId))
    .orderBy(asc(workspaceStatuses.position))
    .all()
  if (rows.length === 0) {
    return DEFAULT_STATUSES.map((d) => ({
      ...d,
      label: '',
      labelKey: defaultStatusLabelKey(d.key),
    }))
  }
  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    color: r.color as StatusColor,
    position: r.position,
    labelKey: (DEFAULT_STATUS_KEYS as readonly string[]).includes(r.key)
      ? defaultStatusLabelKey(r.key)
      : null,
  }))
}

/** Saves the workspace's list after validating it (rules 2 and 3). Keys cannot be removed or renamed. */
export function saveStatuses(
  workspaceId: string,
  values: readonly { key: string; label: string; color: string }[],
  db: Db = getDb(),
): { ok: true } | { ok: false; problem: StatusProblem } {
  const list: StatusValue[] = values.map((v, position) => ({
    key: v.key,
    label: v.label,
    color: v.color as StatusColor,
    position,
  }))
  const problem = validateStatusList(list)
  if (problem) return { ok: false, problem }
  const keep = new Set(list.map((v) => v.key))
  withTransaction((tx) => {
    tx.delete(workspaceStatuses).where(eq(workspaceStatuses.workspaceId, workspaceId)).run()
    tx.insert(workspaceStatuses)
      .values(
        list.map((v) => ({
          workspaceId,
          key: v.key,
          label: v.label.trim(),
          color: v.color,
          position: v.position,
        })),
      )
      .run()
    // A page cannot keep a status that no longer exists.
    const stale = tx
      .select({ pageId: pageStatus.pageId, key: pageStatus.statusKey })
      .from(pageStatus)
      .where(eq(pageStatus.workspaceId, workspaceId))
      .all()
      .filter((r) => !keep.has(r.key))
    if (stale.length > 0)
      tx.delete(pageStatus)
        .where(
          inArray(
            pageStatus.pageId,
            stale.map((s) => s.pageId),
          ),
        )
        .run()
  }, db)
  return { ok: true }
}

export function getPageStatusKey(pageId: string, db: Db = getDb()): string {
  return (
    db
      .select({ key: pageStatus.statusKey })
      .from(pageStatus)
      .where(eq(pageStatus.pageId, pageId))
      .get()?.key ?? 'none'
  )
}

function writeStatus(
  db: Db,
  input: { workspaceId: string; pageId: string; key: string; actorId: string; now: number },
) {
  if (input.key === 'none') {
    db.delete(pageStatus).where(eq(pageStatus.pageId, input.pageId)).run()
  } else {
    assertScopeHeld(db, {
      table: pageStatus,
      tableName: 'page_status',
      key: eq(pageStatus.pageId, input.pageId),
      column: pageStatus.workspaceId,
      expected: input.workspaceId,
    })
    db.insert(pageStatus)
      .values({
        pageId: input.pageId,
        workspaceId: input.workspaceId,
        statusKey: input.key,
        changedBy: input.actorId,
        changedAt: input.now,
      })
      .onConflictDoUpdate({
        target: pageStatus.pageId,
        set: { statusKey: input.key, changedBy: input.actorId, changedAt: input.now },
        setWhere: scopeHeld(pageStatus.workspaceId, input.workspaceId),
      })
      .run()
  }
  log(db, input.workspaceId, input.pageId, input.actorId, `status.changed:${input.key}`, input.now)
}

export type StatusChangeResult =
  { ok: true; key: string } | { ok: false; problem: 'not-found' | 'unknown-status' | 'review-open' }

/** Sets a page's status by hand. Approved by hand is refused while a review is open (PGS-465 rule 4). */
export function setPageStatus(
  input: { workspaceId: string; pageId: string; key: string; actorId: string; now?: number },
  db: Db = getDb(),
): StatusChangeResult {
  if (!livePage(db, input.workspaceId, input.pageId)) return { ok: false, problem: 'not-found' }
  if (!isKnownStatus(listStatuses(input.workspaceId, db), input.key))
    return { ok: false, problem: 'unknown-status' }
  const reviewOpen = openReview(db, input.pageId) !== undefined
  if (statusChangeRefused({ to: input.key, reviewOpen }))
    return { ok: false, problem: 'review-open' }
  writeStatus(db, { ...input, key: input.key, now: input.now ?? Date.now() })
  return { ok: true, key: input.key }
}

// ─── Reviews (PGS-461, PGS-462) ──────────────────────────────────────────────────────────────

function openReview(db: Db, pageId: string) {
  return db
    .select()
    .from(pageApprovalRequests)
    .where(and(eq(pageApprovalRequests.pageId, pageId), eq(pageApprovalRequests.state, 'open')))
    .get()
}

export interface ReviewView {
  id: string
  pageId: string
  requestedBy: string
  dueDate: string | null
  note: string | null
  state: PageReviewState
  requestedAt: number
  closedAt: number | null
  overdueDays: number
  /** The page changed after the request and an approval was cast before the change (rule 6). */
  changedSinceRequest: boolean
  votes: { userId: string; vote: PageReviewVote; comment: string | null; votedAt: number | null }[]
}

function reviewView(
  db: Db,
  row: typeof pageApprovalRequests.$inferSelect,
  pageUpdatedAt: number,
  now: number,
): ReviewView {
  const votes = db
    .select()
    .from(reviewVotes)
    .where(eq(reviewVotes.reviewId, row.id))
    .orderBy(asc(reviewVotes.userId))
    .all()
    .map((v) => ({
      userId: v.userId,
      vote: v.vote as PageReviewVote,
      comment: v.comment,
      votedAt: v.votedAt,
    }))
  return {
    id: row.id,
    pageId: row.pageId,
    requestedBy: row.requestedBy,
    dueDate: row.dueDate,
    note: row.note,
    state: row.state,
    requestedAt: row.requestedAt,
    closedAt: row.closedAt,
    overdueDays: row.state === 'open' ? overdueDays(row.dueDate, localDay(now)) : 0,
    changedSinceRequest: approvalsFlagged({
      votes,
      pageUpdatedAt,
      requestedPageUpdatedAt: row.pageUpdatedAt,
    }),
    votes,
  }
}

export type ReviewRequestResult =
  | { ok: true; review: ReviewView }
  | { ok: false; problem: ReviewRequestProblem | 'not-found' | 'already-open' }

/** Requests a review: 1 to 10 reviewers, an optional due day and note, status moves to in review. */
export function requestPageReview(
  input: {
    workspaceId: string
    pageId: string
    actorId: string
    reviewers: string[]
    dueDate?: string | null
    note?: string | null
    now?: number
  },
  db: Db = getDb(),
): ReviewRequestResult {
  const page = livePage(db, input.workspaceId, input.pageId)
  if (!page) return { ok: false, problem: 'not-found' }
  const reviewers = input.reviewers.map((r) => r.trim())
  const problem = validateReviewRequest({
    reviewers,
    dueDate: input.dueDate,
    note: input.note,
  })
  if (problem) return { ok: false, problem }
  if (openReview(db, input.pageId)) return { ok: false, problem: 'already-open' }
  const now = input.now ?? Date.now()
  const id = `rev-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  withTransaction((tx) => {
    tx.insert(pageApprovalRequests)
      .values({
        id,
        workspaceId: input.workspaceId,
        pageId: input.pageId,
        requestedBy: input.actorId,
        dueDate: input.dueDate ?? null,
        note: input.note?.trim() ? input.note.trim() : null,
        state: 'open',
        pageUpdatedAt: page.updatedAt,
        requestedAt: now,
      })
      .run()
    tx.insert(reviewVotes)
      .values(reviewers.map((userId) => ({ reviewId: id, userId, vote: 'pending' as const })))
      .run()
    log(
      tx as unknown as Db,
      input.workspaceId,
      input.pageId,
      input.actorId,
      'review.requested',
      now,
    )
    writeStatus(tx as unknown as Db, {
      workspaceId: input.workspaceId,
      pageId: input.pageId,
      key: 'in-review',
      actorId: input.actorId,
      now,
    })
  }, db)
  const row = db.select().from(pageApprovalRequests).where(eq(pageApprovalRequests.id, id)).get()!
  return { ok: true, review: reviewView(db, row, page.updatedAt, now) }
}

export type VoteResult =
  | { ok: true; review: ReviewView }
  | { ok: false; problem: 'not-found' | 'not-reviewer' | 'closed' | 'comment-too-long' }

/** One reviewer approves or asks for changes (rules 3 to 5). All approvals approve, one request wins. */
export function voteReview(
  input: {
    workspaceId: string
    /** The page the route was asked about. A review of another page is `not-found`, the same
     *  answer an absent review gives, so the path id and the row it writes are the same page. */
    pageId: string
    reviewId: string
    userId: string
    vote: 'approve' | 'changes'
    comment?: string | null
    now?: number
  },
  db: Db = getDb(),
): VoteResult {
  const review = db
    .select()
    .from(pageApprovalRequests)
    .where(
      and(
        eq(pageApprovalRequests.id, input.reviewId),
        eq(pageApprovalRequests.workspaceId, input.workspaceId),
        eq(pageApprovalRequests.pageId, input.pageId),
      ),
    )
    .get()
  if (!review) return { ok: false, problem: 'not-found' }
  if (review.state !== 'open') return { ok: false, problem: 'closed' }
  if ((input.comment ?? '').length > MAX_REVIEW_COMMENT)
    return { ok: false, problem: 'comment-too-long' }
  const mine = db
    .select()
    .from(reviewVotes)
    .where(and(eq(reviewVotes.reviewId, review.id), eq(reviewVotes.userId, input.userId)))
    .get()
  if (!mine) return { ok: false, problem: 'not-reviewer' }
  const now = input.now ?? Date.now()
  withTransaction((tx) => {
    tx.update(reviewVotes)
      .set({
        vote: input.vote,
        comment: input.comment?.trim() ? input.comment.trim() : null,
        votedAt: now,
      })
      .where(and(eq(reviewVotes.reviewId, review.id), eq(reviewVotes.userId, input.userId)))
      .run()
    const votes = tx
      .select({ vote: reviewVotes.vote })
      .from(reviewVotes)
      .where(eq(reviewVotes.reviewId, review.id))
      .all()
    const state = reviewStateFor(votes)
    if (state !== 'open')
      tx.update(pageApprovalRequests)
        .set({ state, closedAt: now })
        .where(eq(pageApprovalRequests.id, review.id))
        .run()
    log(
      tx as unknown as Db,
      review.workspaceId,
      review.pageId,
      input.userId,
      `review.voted:${input.vote}`,
      now,
    )
    const status = statusForReview(state)
    if (status === 'approved')
      writeStatus(tx as unknown as Db, {
        workspaceId: review.workspaceId,
        pageId: review.pageId,
        key: 'approved',
        actorId: input.userId,
        now,
      })
  }, db)
  const row = db
    .select()
    .from(pageApprovalRequests)
    .where(eq(pageApprovalRequests.id, review.id))
    .get()!
  const page = livePage(db, review.workspaceId, review.pageId)
  return { ok: true, review: reviewView(db, row, page?.updatedAt ?? now, now) }
}

/** The author cancels an open review (rule 8). The page goes back to draft if it still says in review. */
export function cancelReview(
  input: { workspaceId: string; pageId: string; reviewId: string; actorId: string; now?: number },
  db: Db = getDb(),
): { ok: true } | { ok: false; problem: 'not-found' | 'not-author' | 'closed' } {
  const review = db
    .select()
    .from(pageApprovalRequests)
    .where(
      and(
        eq(pageApprovalRequests.id, input.reviewId),
        eq(pageApprovalRequests.workspaceId, input.workspaceId),
        eq(pageApprovalRequests.pageId, input.pageId),
      ),
    )
    .get()
  if (!review) return { ok: false, problem: 'not-found' }
  if (review.requestedBy !== input.actorId) return { ok: false, problem: 'not-author' }
  if (review.state !== 'open') return { ok: false, problem: 'closed' }
  const now = input.now ?? Date.now()
  withTransaction((tx) => {
    tx.update(pageApprovalRequests)
      .set({ state: 'canceled', closedAt: now })
      .where(eq(pageApprovalRequests.id, review.id))
      .run()
    log(
      tx as unknown as Db,
      review.workspaceId,
      review.pageId,
      input.actorId,
      'review.canceled',
      now,
    )
    if (getPageStatusKey(review.pageId, tx as unknown as Db) === 'in-review')
      writeStatus(tx as unknown as Db, {
        workspaceId: review.workspaceId,
        pageId: review.pageId,
        key: 'draft',
        actorId: input.actorId,
        now,
      })
  }, db)
  return { ok: true }
}

/** A reviewer snoozes the reminder for one day (PGS-462 rule 4). */
export function snoozeReview(
  input: { workspaceId: string; pageId: string; reviewId: string; userId: string; now?: number },
  db: Db = getDb(),
): boolean {
  // The vote row is keyed by the review, so the review has to be this page's before the row is
  // touched: without this read a person could snooze a review of a page the path never named.
  const review = db
    .select({ id: pageApprovalRequests.id })
    .from(pageApprovalRequests)
    .where(
      and(
        eq(pageApprovalRequests.id, input.reviewId),
        eq(pageApprovalRequests.workspaceId, input.workspaceId),
        eq(pageApprovalRequests.pageId, input.pageId),
      ),
    )
    .get()
  if (!review) return false
  const now = input.now ?? Date.now()
  const res = db
    .update(reviewVotes)
    .set({ snoozedUntil: now + 86_400_000 })
    .where(
      and(
        eq(reviewVotes.reviewId, input.reviewId),
        eq(reviewVotes.userId, input.userId),
        eq(reviewVotes.vote, 'pending'),
      ),
    )
    .run()
  return res.changes > 0
}

export interface MyReviewItem {
  review: ReviewView
  pageTitle: string
  pageIcon: string | null
  /** The person is a pending reviewer, as opposed to the author. */
  asReviewer: boolean
  asAuthor: boolean
  snoozed: boolean
}

/**
 * The Reviews view: open reviews the person asked for or still has to answer, overdue ones first
 * (PGS-462 rules 3 and 5). Closed reviews drop from it (rule 8).
 */
export function listMyReviews(
  input: { workspaceId: string; userId: string; now?: number },
  db: Db = getDb(),
): MyReviewItem[] {
  const now = input.now ?? Date.now()
  const open = db
    .select()
    .from(pageApprovalRequests)
    .where(
      and(
        eq(pageApprovalRequests.workspaceId, input.workspaceId),
        eq(pageApprovalRequests.state, 'open'),
      ),
    )
    .orderBy(asc(pageApprovalRequests.requestedAt))
    .all()
  const out: MyReviewItem[] = []
  for (const row of open) {
    const page = livePage(db, input.workspaceId, row.pageId)
    if (!page) continue
    const view = reviewView(db, row, page.updatedAt, now)
    const mine = view.votes.find((v) => v.userId === input.userId)
    const asReviewer = mine?.vote === 'pending'
    const asAuthor = row.requestedBy === input.userId
    if (!asReviewer && !asAuthor) continue
    const snooze = db
      .select({ s: reviewVotes.snoozedUntil })
      .from(reviewVotes)
      .where(and(eq(reviewVotes.reviewId, row.id), eq(reviewVotes.userId, input.userId)))
      .get()?.s
    out.push({
      review: view,
      pageTitle: page.title,
      pageIcon: page.icon,
      asReviewer,
      asAuthor,
      snoozed: snooze != null && snooze > now,
    })
  }
  return out.sort((a, b) => b.review.overdueDays - a.review.overdueDays)
}

// ─── Freshness and verification (PGS-463, PGS-464) ──────────────────────────────────────────

function freshnessRow(db: Db, pageId: string) {
  return db.select().from(pageFreshness).where(eq(pageFreshness.pageId, pageId)).get()
}

function upsertFreshness(
  db: Db,
  workspaceId: string,
  pageId: string,
  set: Partial<typeof pageFreshness.$inferInsert>,
) {
  // Keyed on the page alone, so a page id from another workspace would rewrite that row's
  // freshness instead of this page's.
  assertScopeHeld(db, {
    table: pageFreshness,
    tableName: 'page_freshness',
    key: eq(pageFreshness.pageId, pageId),
    column: pageFreshness.workspaceId,
    expected: workspaceId,
  })
  db.insert(pageFreshness)
    .values({ pageId, workspaceId, ...set })
    .onConflictDoUpdate({
      target: pageFreshness.pageId,
      set,
      setWhere: scopeHeld(pageFreshness.workspaceId, workspaceId),
    })
    .run()
}

/** Sets or clears the review interval (rule 1). Null clears it, and the page is never outdated again (rule 6). */
export function setPageReviewInterval(
  input: { workspaceId: string; pageId: string; intervalDays: number | null },
  db: Db = getDb(),
): { ok: true } | { ok: false; problem: 'not-found' | 'bad-interval' } {
  if (!livePage(db, input.workspaceId, input.pageId)) return { ok: false, problem: 'not-found' }
  if (input.intervalDays !== null && !isReviewInterval(input.intervalDays))
    return { ok: false, problem: 'bad-interval' }
  upsertFreshness(db, input.workspaceId, input.pageId, { intervalDays: input.intervalDays })
  return { ok: true }
}

/** Renew sets the last reviewed day to now and clears outdated. An edit never calls this (rule 4). */
export function renewPage(
  input: { workspaceId: string; pageId: string; actorId: string; now?: number },
  db: Db = getDb(),
): { ok: true } | { ok: false; problem: 'not-found' } {
  if (!livePage(db, input.workspaceId, input.pageId)) return { ok: false, problem: 'not-found' }
  const now = input.now ?? Date.now()
  withTransaction((tx) => {
    upsertFreshness(tx as unknown as Db, input.workspaceId, input.pageId, {
      lastReviewedAt: now,
      lastReviewedBy: input.actorId,
    })
    log(tx as unknown as Db, input.workspaceId, input.pageId, input.actorId, 'page.renewed', now)
    if (getPageStatusKey(input.pageId, tx as unknown as Db) === 'outdated')
      writeStatus(tx as unknown as Db, {
        workspaceId: input.workspaceId,
        pageId: input.pageId,
        key: 'none',
        actorId: input.actorId,
        now,
      })
  }, db)
  return { ok: true }
}

/** Marks every page whose interval ended as outdated (PGS-463 rule 2). Returns the pages it changed. */
export function markOutdatedPages(
  workspaceId: string,
  now: number = Date.now(),
  db: Db = getDb(),
): string[] {
  const rows = db
    .select({
      pageId: pageFreshness.pageId,
      intervalDays: pageFreshness.intervalDays,
      lastReviewedAt: pageFreshness.lastReviewedAt,
      createdAt: workspacePages.createdAt,
    })
    .from(pageFreshness)
    .innerJoin(workspacePages, eq(workspacePages.id, pageFreshness.pageId))
    .where(
      and(
        eq(pageFreshness.workspaceId, workspaceId),
        isNull(workspacePages.deletedAt),
        ne(pageFreshness.intervalDays, 0),
      ),
    )
    .all()
  const changed: string[] = []
  for (const r of rows) {
    const view = freshnessView({
      intervalDays: r.intervalDays,
      lastReviewedAt: r.lastReviewedAt,
      createdAt: r.createdAt,
      now,
    })
    if (!view.outdated) continue
    if (getPageStatusKey(r.pageId, db) === 'outdated') continue
    writeStatus(db, { workspaceId, pageId: r.pageId, key: 'outdated', actorId: 'system', now })
    changed.push(r.pageId)
  }
  return changed
}

export interface OutdatedItem {
  pageId: string
  title: string
  icon: string | null
  overdueDays: number
}

/** Outdated pages by how long overdue, longest first (rule 5). */
export function listOutdatedPages(
  workspaceId: string,
  now: number = Date.now(),
  db: Db = getDb(),
): OutdatedItem[] {
  markOutdatedPages(workspaceId, now, db)
  const rows = db
    .select({
      pageId: pageFreshness.pageId,
      intervalDays: pageFreshness.intervalDays,
      lastReviewedAt: pageFreshness.lastReviewedAt,
      title: workspacePages.title,
      icon: workspacePages.icon,
      createdAt: workspacePages.createdAt,
    })
    .from(pageFreshness)
    .innerJoin(workspacePages, eq(workspacePages.id, pageFreshness.pageId))
    .where(and(eq(pageFreshness.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
    .all()
  const out: OutdatedItem[] = []
  for (const r of rows) {
    const v = freshnessView({
      intervalDays: r.intervalDays,
      lastReviewedAt: r.lastReviewedAt,
      createdAt: r.createdAt,
      now,
    })
    if (v.outdated)
      out.push({ pageId: r.pageId, title: r.title, icon: r.icon, overdueDays: v.overdueDays })
  }
  return out.sort((a, b) => b.overdueDays - a.overdueDays || a.title.localeCompare(b.title))
}

/** Verify a page for 30, 90, 180 or 365 days (PGS-464 rule 1). */
export function verifyPage(
  input: { workspaceId: string; pageId: string; actorId: string; days: number; now?: number },
  db: Db = getDb(),
): { ok: true; until: number } | { ok: false; problem: 'not-found' | 'bad-days' } {
  if (!livePage(db, input.workspaceId, input.pageId)) return { ok: false, problem: 'not-found' }
  const now = input.now ?? Date.now()
  const until = verifiedUntilFrom(now, input.days)
  if (until === null) return { ok: false, problem: 'bad-days' }
  withTransaction((tx) => {
    upsertFreshness(tx as unknown as Db, input.workspaceId, input.pageId, {
      verifiedBy: input.actorId,
      verifiedAt: now,
      verifiedUntil: until,
    })
    log(tx as unknown as Db, input.workspaceId, input.pageId, input.actorId, 'page.verified', now)
  }, db)
  return { ok: true, until }
}

export function unverifyPage(
  input: { workspaceId: string; pageId: string; actorId: string; now?: number },
  db: Db = getDb(),
): boolean {
  const row = freshnessRow(db, input.pageId)
  if (!row || row.verifiedBy === null) return false
  const now = input.now ?? Date.now()
  withTransaction((tx) => {
    upsertFreshness(tx as unknown as Db, input.workspaceId, input.pageId, {
      verifiedBy: null,
      verifiedAt: null,
      verifiedUntil: null,
    })
    log(tx as unknown as Db, input.workspaceId, input.pageId, input.actorId, 'page.unverified', now)
  }, db)
  return true
}

// ─── One page's whole workflow ──────────────────────────────────────────────────────────────

export interface PageWorkflow {
  status: { key: string; label: string; labelKey: string | null; color: StatusColor }
  statuses: StatusListItem[]
  /** The open review, or the latest closed one so the banner can say how it ended. */
  review: ReviewView | null
  /** The signed-in person is a pending reviewer of the open review. */
  iAmReviewer: boolean
  iAmAuthor: boolean
  freshness: FreshnessView & {
    intervalDays: number | null
    lastReviewedAt: number | null
    lastReviewedBy: string | null
  }
  verified: { state: VerifiedState; by: string | null; until: number | null }
}

/** Edits to the page body since a time, by who made them, read from the page audit. */
function editsSince(db: Db, pageId: string, since: number) {
  return db
    .select({
      actorId: pageAuditLog.actorId,
      at: pageAuditLog.createdAt,
      detail: pageAuditLog.detail,
      action: pageAuditLog.action,
    })
    .from(pageAuditLog)
    .where(and(eq(pageAuditLog.pageId, pageId), gt(pageAuditLog.createdAt, since)))
    .orderBy(desc(pageAuditLog.createdAt))
    .limit(200)
    .all()
    .filter((e) => !(e.detail && NOT_CONTENT.test(e.detail)) && e.action !== 'share')
    .map((e) => ({ actorId: e.actorId, at: e.at }))
}

export function getPageWorkflow(
  input: { workspaceId: string; pageId: string; actorId: string; now?: number },
  db: Db = getDb(),
): PageWorkflow | null {
  const page = livePage(db, input.workspaceId, input.pageId)
  if (!page) return null
  const now = input.now ?? Date.now()
  markOutdatedPages(input.workspaceId, now, db)
  const statuses = listStatuses(input.workspaceId, db)
  const key = getPageStatusKey(input.pageId, db)
  const current = statuses.find((s) => s.key === key) ?? statuses.find((s) => s.key === 'none')!
  const reviewRow =
    openReview(db, input.pageId) ??
    db
      .select()
      .from(pageApprovalRequests)
      .where(eq(pageApprovalRequests.pageId, input.pageId))
      .orderBy(desc(pageApprovalRequests.requestedAt))
      .limit(1)
      .get()
  const review = reviewRow ? reviewView(db, reviewRow, page.updatedAt, now) : null
  const f = freshnessRow(db, input.pageId)
  const fresh = freshnessView({
    intervalDays: f?.intervalDays ?? null,
    lastReviewedAt: f?.lastReviewedAt ?? null,
    createdAt: page.createdAt,
    now,
  })
  const state = verifiedState({
    verifiedBy: f?.verifiedBy ?? null,
    verifiedAt: f?.verifiedAt ?? null,
    verifiedUntil: f?.verifiedUntil ?? null,
    editsSince: f?.verifiedAt ? editsSince(db, input.pageId, f.verifiedAt) : [],
    now,
  })
  return {
    status: {
      key: current.key,
      label: current.label,
      labelKey: current.labelKey,
      color: current.color,
    },
    statuses,
    review,
    iAmReviewer:
      review?.state === 'open' &&
      review.votes.some((v) => v.userId === input.actorId && v.vote === 'pending'),
    iAmAuthor: review?.state === 'open' && review.requestedBy === input.actorId,
    freshness: {
      ...fresh,
      intervalDays: f?.intervalDays ?? null,
      lastReviewedAt: f?.lastReviewedAt ?? null,
      lastReviewedBy: f?.lastReviewedBy ?? null,
    },
    verified: {
      state,
      by: state === 'none' ? null : (f?.verifiedBy ?? null),
      until: state === 'none' ? null : (f?.verifiedUntil ?? null),
    },
  }
}

/** Counts of pages per status for the space home (PGS-465 rule 6). Pages with no row count as none. */
export function countPagesByStatus(workspaceId: string, db: Db = getDb()): Record<string, number> {
  const total = db
    .select({ id: workspacePages.id })
    .from(workspacePages)
    .where(and(eq(workspacePages.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
    .all().length
  const rows = db
    .select({ key: pageStatus.statusKey, pageId: pageStatus.pageId })
    .from(pageStatus)
    .innerJoin(workspacePages, eq(workspacePages.id, pageStatus.pageId))
    .where(and(eq(pageStatus.workspaceId, workspaceId), isNull(workspacePages.deletedAt)))
    .all()
  const out: Record<string, number> = {}
  for (const r of rows) out[r.key] = (out[r.key] ?? 0) + 1
  out.none = total - rows.length
  return out
}
