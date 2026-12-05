/**
 * Reports on a listed item (spec SOC-707). The rules live in `@learning-hub/core/community`; this
 * file reads and writes `community_reports`. One row per person per item, three open reports hide
 * the item from search, a reviewer sees who reported and the author never does, and a report never
 * changes an item's state: only a review decision does.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  authorNotice,
  checkReport,
  shouldHide,
  unfoundedRefusal,
  UNFOUNDED_WINDOW_DAYS,
  type ReportReason,
} from '@learning-hub/core/community'
import { getDb, type LearningHubDB } from '../client'
import { communityItems, communityReports } from '../schema'

export type ReportRecordError =
  | { code: 'not_found' }
  | { code: 'bad_reason' }
  | { code: 'note_required' }
  | { code: 'too_many_unfounded'; limit: number; windowDays: number }
  | { code: 'already_closed' }

export interface ReportView {
  id: string
  itemId: string
  reporter: string | null
  reasonCode: string
  note: string | null
  state: 'open' | 'unfounded' | 'upheld'
  createdAt: number
  updatedAt: number
}

function newReportId(): string {
  const b = new Uint8Array(6)
  globalThis.crypto.getRandomValues(b)
  return `cr_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

function toView(row: typeof communityReports.$inferSelect, withReporter: boolean): ReportView {
  return {
    id: row.id,
    itemId: row.itemId,
    reporter: withReporter ? row.reporter : null,
    reasonCode: row.reasonCode,
    note: row.note,
    state: row.state,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

/** Open reports on one item. */
export function openReports(itemId: string, database?: LearningHubDB): number {
  const db = database ?? getDb()
  return db
    .select()
    .from(communityReports)
    .where(and(eq(communityReports.itemId, itemId), eq(communityReports.state, 'open')))
    .all().length
}

/** An item with three open reports is hidden from search until a review decides. */
export function hiddenByReports(itemId: string, database?: LearningHubDB): boolean {
  return shouldHide(openReports(itemId, database))
}

/** Unfounded reports from one person inside the window, which is what the rate limit counts. */
export function recentUnfounded(reporter: string, now: number, database?: LearningHubDB): number {
  const db = database ?? getDb()
  const since = now - UNFOUNDED_WINDOW_DAYS * 24 * 3_600_000
  return db
    .select()
    .from(communityReports)
    .where(and(eq(communityReports.reporter, reporter), eq(communityReports.state, 'unfounded')))
    .all()
    .filter((r) => r.decidedAt !== null && r.decidedAt >= since).length
}

/**
 * Files a report. Reporting the same item again replaces the first report instead of adding one,
 * and the answer says whether the item is hidden now and whether the author should be told.
 */
export function fileReport(
  input: {
    itemId: string
    reporter: string
    reason: string
    note?: string | null
  },
  now: number,
  database?: LearningHubDB,
):
  | {
      ok: true
      report: ReportView
      updated: boolean
      openCount: number
      hidden: boolean
      authorNotice: 'under_review' | null
    }
  | { ok: false; error: ReportRecordError } {
  const db = database ?? getDb()
  const item = db.select().from(communityItems).where(eq(communityItems.id, input.itemId)).get()
  if (!item) return { ok: false, error: { code: 'not_found' } }
  const checked = checkReport({ reason: input.reason, note: input.note })
  if (
    !checked.ok &&
    (checked.error.code === 'bad_reason' || checked.error.code === 'note_required')
  ) {
    return { ok: false, error: { code: checked.error.code } }
  }
  const limited = unfoundedRefusal(recentUnfounded(input.reporter, now, db))
  if (!limited.ok && limited.error.code === 'too_many_unfounded') {
    return { ok: false, error: limited.error }
  }
  const existing = db
    .select()
    .from(communityReports)
    .where(
      and(
        eq(communityReports.itemId, input.itemId),
        eq(communityReports.reporter, input.reporter),
        eq(communityReports.state, 'open'),
      ),
    )
    .get()
  if (existing) {
    db.update(communityReports)
      .set({ reasonCode: input.reason, note: input.note?.trim() || null, updatedAt: now })
      .where(eq(communityReports.id, existing.id))
      .run()
    const open = openReports(input.itemId, db)
    return {
      ok: true,
      report: toView({ ...existing, reasonCode: input.reason, note: input.note ?? null }, false),
      updated: true,
      openCount: open,
      hidden: shouldHide(open),
      authorNotice: authorNotice(open),
    }
  }
  const row: typeof communityReports.$inferInsert = {
    id: newReportId(),
    itemId: input.itemId,
    reporter: input.reporter,
    reasonCode: input.reason as ReportReason,
    note: input.note?.trim() || null,
    state: 'open',
    createdAt: now,
    updatedAt: now,
  }
  db.insert(communityReports).values(row).run()
  const open = openReports(input.itemId, db)
  return {
    ok: true,
    report: toView(row as typeof communityReports.$inferSelect, false),
    updated: false,
    openCount: open,
    hidden: shouldHide(open),
    authorNotice: authorNotice(open),
  }
}

/** The queue sees who reported; the author sees the reports without a name. */
export function reportsForItem(
  itemId: string,
  viewer: 'reviewer' | 'author',
  database?: LearningHubDB,
): ReportView[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(communityReports)
    .where(eq(communityReports.itemId, itemId))
    .orderBy(desc(communityReports.createdAt))
    .all()
    .map((row) => toView(row, viewer === 'reviewer'))
}

/** A reviewer closes a report as unfounded or upheld. Neither changes the item's own state. */
export function closeReport(
  input: { id: string; reviewer: string; outcome: 'unfounded' | 'upheld' },
  now: number,
  database?: LearningHubDB,
): { ok: true; report: ReportView } | { ok: false; error: ReportRecordError } {
  const db = database ?? getDb()
  const row = db.select().from(communityReports).where(eq(communityReports.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (row.state !== 'open') return { ok: false, error: { code: 'already_closed' } }
  db.update(communityReports)
    .set({ state: input.outcome, decidedAt: now, decidedBy: input.reviewer, updatedAt: now })
    .where(eq(communityReports.id, input.id))
    .run()
  const after = db.select().from(communityReports).where(eq(communityReports.id, input.id)).get()!
  return { ok: true, report: toView(after, true) }
}
