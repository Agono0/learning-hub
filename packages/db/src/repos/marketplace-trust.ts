/**
 * Marketplace reports and moderation actions (spec 07.03 MKT-202 and MKT-205, migrations 296 and 297).
 *
 * One key counts once per item, so the second report from the same key is refused rather than added.
 * The auto-hide threshold counts only reporters who had engaged with the item, which is what makes
 * five reports meaningful instead of five clicks. Every review decision is recorded with its
 * reviewer and time, and an action is never edited after the fact.
 */
import { and, asc, count, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import {
  libraryActions,
  libraryReports,
  marketplaceModerators,
  type LibraryActionRow,
  type LibraryReportRow,
  type MarketplaceModeratorRow,
} from '../schema'
import type { Transaction } from '../transaction'

type Db = LearningHubDB | Transaction

export class ReportConflictError extends Error {
  readonly status: 404 | 409
  constructor(message: string, status: 404 | 409 = 409) {
    super(message)
    this.name = 'ReportConflictError'
    this.status = status
  }
}

export interface ReportInput {
  reportId: string
  itemId: string
  reporterKey: string
  reason: string
  note?: string
  engaged?: boolean
}

/** Rule 2: one report per key per item; a repeat is a conflict, not a second vote. */
export function addReport(input: ReportInput, db: Db = getDb()): LibraryReportRow {
  if (!input.reportId?.trim()) throw new ReportConflictError('A report needs an id.', 409)
  if (!input.itemId?.trim() || !input.reporterKey?.trim()) {
    throw new ReportConflictError('A report needs an item and a reporter.', 409)
  }
  const existing = db
    .select()
    .from(libraryReports)
    .where(
      and(
        eq(libraryReports.itemId, input.itemId),
        eq(libraryReports.reporterKey, input.reporterKey),
      ),
    )
    .get()
  if (existing) throw new ReportConflictError('This key already reported this item.', 409)
  db.insert(libraryReports)
    .values({
      reportId: input.reportId,
      itemId: input.itemId,
      reporterKey: input.reporterKey,
      reason: input.reason,
      note: input.note?.trim() || null,
      engaged: input.engaged ? 1 : 0,
      createdAt: new Date().toISOString(),
    })
    .run()
  return db.select().from(libraryReports).where(eq(libraryReports.reportId, input.reportId)).get()!
}

/** The queue's evidence: every report on one item, oldest first. */
export function listReports(itemId: string, db: Db = getDb()): LibraryReportRow[] {
  return db
    .select()
    .from(libraryReports)
    .where(eq(libraryReports.itemId, itemId))
    .orderBy(asc(libraryReports.createdAt))
    .all()
}

/** Rule 3: how many independent reporters who had engaged with the item there are. */
export function engagedReporterCount(itemId: string, db: Db = getDb()): number {
  return (
    db
      .select({ n: count() })
      .from(libraryReports)
      .where(and(eq(libraryReports.itemId, itemId), eq(libraryReports.engaged, 1)))
      .get()?.n ?? 0
  )
}

export interface ActionInput {
  actionId: string
  itemId: string
  action: string
  reviewer: string
  reason?: string
  note?: string
  appealOf?: string
}

/** Rule 5 of MKT-202: every review action is logged with its reviewer and time. */
export function recordAction(input: ActionInput, db: Db = getDb()): LibraryActionRow {
  if (!input.actionId?.trim() || !input.itemId?.trim() || !input.reviewer?.trim()) {
    throw new ReportConflictError('An action needs an id, an item and a reviewer.', 409)
  }
  const existing = db
    .select()
    .from(libraryActions)
    .where(eq(libraryActions.actionId, input.actionId))
    .get()
  if (existing) return existing
  db.insert(libraryActions)
    .values({
      actionId: input.actionId,
      itemId: input.itemId,
      action: input.action,
      reason: input.reason ?? null,
      note: input.note?.trim() || null,
      reviewer: input.reviewer,
      appealOf: input.appealOf ?? null,
      createdAt: new Date().toISOString(),
    })
    .run()
  return db.select().from(libraryActions).where(eq(libraryActions.actionId, input.actionId)).get()!
}

export function listActions(itemId: string, db: Db = getDb()): LibraryActionRow[] {
  return db
    .select()
    .from(libraryActions)
    .where(eq(libraryActions.itemId, itemId))
    .orderBy(asc(libraryActions.createdAt))
    .all()
}

/** Every report, oldest first: the queue's raw evidence across all items (MKT-202). */
export function allReports(db: Db = getDb()): LibraryReportRow[] {
  return db.select().from(libraryReports).orderBy(asc(libraryReports.createdAt)).all()
}

/** Every review decision, oldest first, so the queue can say what was already decided. */
export function allActions(db: Db = getDb()): LibraryActionRow[] {
  return db.select().from(libraryActions).orderBy(asc(libraryActions.createdAt)).all()
}

/**
 * The moderator allowlist (workspace rule 11). `marketplace.moderate` is held by nobody by default,
 * so these four functions are the whole grant mechanism: an empty list means no one can hide,
 * remove or take anything down, and one row is one person who can.
 */
export function listModerators(db: Db = getDb()): string[] {
  return db
    .select({ userKey: marketplaceModerators.userKey })
    .from(marketplaceModerators)
    .orderBy(asc(marketplaceModerators.grantedAt))
    .all()
    .map((row) => row.userKey)
}

/** True when this actor is on the allowlist. Never inferred from a role or a session. */
export function isModerator(userKey: string, db: Db = getDb()): boolean {
  if (!userKey?.trim()) return false
  return Boolean(
    db
      .select({ userKey: marketplaceModerators.userKey })
      .from(marketplaceModerators)
      .where(eq(marketplaceModerators.userKey, userKey))
      .get(),
  )
}

/** Add one person. A repeat grant keeps the first row and its date instead of rewriting it. */
export function grantModerator(
  input: { userKey: string; note?: string; at?: string },
  db: Db = getDb(),
): MarketplaceModeratorRow {
  const userKey = input.userKey?.trim()
  if (!userKey) throw new ReportConflictError('A moderator grant needs an actor id.', 409)
  if (!isModerator(userKey, db)) {
    db.insert(marketplaceModerators)
      .values({
        userKey,
        grantedAt: input.at ?? new Date().toISOString(),
        note: input.note?.trim() || null,
      })
      .run()
  }
  return db
    .select()
    .from(marketplaceModerators)
    .where(eq(marketplaceModerators.userKey, userKey))
    .get()!
}

/** Take the grant back. The decisions this person already recorded stay in the log. */
export function revokeModerator(userKey: string, db: Db = getDb()): boolean {
  if (!userKey?.trim()) return false
  const before = isModerator(userKey, db)
  db.delete(marketplaceModerators).where(eq(marketplaceModerators.userKey, userKey)).run()
  return before
}
