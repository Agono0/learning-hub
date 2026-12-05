/**
 * Card reports on a share channel (spec 10.108 RCE-001, RCE-002).
 *
 * The rows are the subscriber's way back upstream and nothing more: a channel id, the upstream
 * card's `sourceKey`, a reason and an optional line of text. The publisher's queue is built in core
 * (`publisherQueue`) so grouping, ordering and the removal of reporter identity happen in one place
 * rather than in SQL that a second surface would have to repeat.
 *
 * Rate limiting is per subscriber per channel, and the count that feeds it is here so the handler
 * does not have to remember the window.
 */
import { and, eq, gte, inArray, sql } from 'drizzle-orm'
import { cardReports } from '../schema'
import { getDb, type LearningHubDB } from '../client'
import {
  fileReport,
  publisherQueue,
  type CardReport,
  type ReportKind,
} from '@learning-hub/core/share/card-reports'

/** How many reports one subscriber may file on one channel inside the window. */
export const REPORT_RATE_LIMIT = 20
/** The window the rate limit counts over, in hours. */
export const REPORT_RATE_WINDOW_HOURS = 24

export interface FileCardReportInput {
  channelId: string
  sourceKey: string
  reporterUserId: string
  kind: string
  note?: string | null
  now?: string
  id?: string
}

export type FileCardReportResult = { ok: true; report: CardReport } | { ok: false; error: string }

const toReport = (row: typeof cardReports.$inferSelect): CardReport => ({
  id: row.id,
  channelId: row.channelId,
  sourceKey: row.sourceKey,
  reporterUserId: row.reporterUserId,
  kind: row.kind as ReportKind,
  note: row.note,
  state: row.state as CardReport['state'],
  createdAt: row.createdAt,
  resolvedAt: row.resolvedAt,
})

/** Reports filed by one subscriber on one channel since an instant, for the rate limit. */
export function countRecentCardReports(
  channelId: string,
  reporterUserId: string,
  sinceIso: string,
  options: { database?: LearningHubDB } = {},
): number {
  const db = options.database ?? getDb()
  const [row] = db
    .select({ count: sql<number>`count(*)` })
    .from(cardReports)
    .where(
      and(
        eq(cardReports.channelId, channelId),
        eq(cardReports.reporterUserId, reporterUserId),
        gte(cardReports.createdAt, sinceIso),
      ),
    )
    .all()
  return Number(row?.count ?? 0)
}

/** File a report, refusing it when the subscriber has spent their window. */
export function fileCardReport(
  input: FileCardReportInput,
  options: { database?: LearningHubDB } = {},
): FileCardReportResult {
  const db = options.database ?? getDb()
  const now = input.now ?? new Date().toISOString()
  const since = new Date(
    new Date(now).getTime() - REPORT_RATE_WINDOW_HOURS * 3_600_000,
  ).toISOString()
  if (
    countRecentCardReports(input.channelId, input.reporterUserId, since, { database: db }) >=
    REPORT_RATE_LIMIT
  ) {
    return { ok: false, error: 'too many reports on this deck; try again tomorrow' }
  }
  const filed = fileReport({
    channelId: input.channelId,
    sourceKey: input.sourceKey,
    reporterUserId: input.reporterUserId,
    kind: input.kind,
    note: input.note,
    now,
    id: input.id ?? crypto.randomUUID(),
  })
  if (!filed.ok) return filed
  db.insert(cardReports)
    .values({
      id: filed.report.id,
      channelId: filed.report.channelId,
      sourceKey: filed.report.sourceKey,
      reporterUserId: filed.report.reporterUserId,
      kind: filed.report.kind,
      note: filed.report.note,
      state: filed.report.state,
      createdAt: filed.report.createdAt,
      resolvedAt: null,
    })
    .run()
  return filed
}

/** Every report on a channel, newest first; the caller decides which view to build. */
export function listCardReports(
  channelId: string,
  options: { database?: LearningHubDB } = {},
): CardReport[] {
  const db = options.database ?? getDb()
  return db
    .select()
    .from(cardReports)
    .where(eq(cardReports.channelId, channelId))
    .all()
    .map(toReport)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** The publisher's queue for one channel: grouped by card, reporter identity removed. */
export function publisherQueueForChannel(
  channelId: string,
  options: { database?: LearningHubDB } = {},
) {
  return publisherQueue(listCardReports(channelId, options))
}

/** Close the open reports on cards a channel update just carried. */
export function closeCardReportsOnUpdate(
  channelId: string,
  sourceKeys: readonly string[],
  now: string = new Date().toISOString(),
  options: { database?: LearningHubDB } = {},
): number {
  const db = options.database ?? getDb()
  if (sourceKeys.length === 0) return 0
  const result = db
    .update(cardReports)
    .set({ state: 'closedByUpdate', resolvedAt: now })
    .where(
      and(
        eq(cardReports.channelId, channelId),
        eq(cardReports.state, 'open'),
        inArray(cardReports.sourceKey, [...sourceKeys]),
      ),
    )
    .run()
  return Number(result.changes ?? 0)
}

/** Dismiss one report. Silent by design: no notice is produced for the reporter. */
export function dismissCardReport(
  id: string,
  now: string = new Date().toISOString(),
  options: { database?: LearningHubDB } = {},
): boolean {
  const db = options.database ?? getDb()
  const result = db
    .update(cardReports)
    .set({ state: 'dismissed', resolvedAt: now })
    .where(and(eq(cardReports.id, id), eq(cardReports.state, 'open')))
    .run()
  return Number(result.changes ?? 0) > 0
}
