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
import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm'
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

/** How many cards one publisher-queue page carries. */
export const REPORT_QUEUE_PAGE_SIZE = 100

export interface ListCardReportsOptions {
  database?: LearningHubDB
  /** One state only, or `'all'` for every state (the default). */
  state?: CardReport['state'] | 'all'
  /** Page size. Omitted means every row, which is what the subscriber's own list wants. */
  limit?: number
  offset?: number
}

function stateFilter(channelId: string, state: CardReport['state'] | 'all') {
  return state === 'all'
    ? eq(cardReports.channelId, channelId)
    : and(eq(cardReports.channelId, channelId), eq(cardReports.state, state))
}

/**
 * Reports on a channel, newest first; the caller decides which view to build. The order is the
 * database's, so a page is the same page every time it is asked for; `limit` and `offset` are the
 * caller's, so a list that grows for years still costs one page.
 */
export function listCardReports(
  channelId: string,
  options: ListCardReportsOptions = {},
): CardReport[] {
  const db = options.database ?? getDb()
  const base = db
    .select()
    .from(cardReports)
    .where(stateFilter(channelId, options.state ?? 'all'))
    .orderBy(desc(cardReports.createdAt), desc(cardReports.id))
  const rows =
    options.limit === undefined
      ? base.all()
      : options.offset !== undefined && options.offset > 0
        ? base.limit(options.limit).offset(options.offset).all()
        : base.limit(options.limit).all()
  return rows.map(toReport)
}

/** How many reports the same filter holds, so a page can say what it is a page of. */
export function countCardReports(
  channelId: string,
  options: { database?: LearningHubDB; state?: CardReport['state'] | 'all' } = {},
): number {
  const db = options.database ?? getDb()
  return Number(
    db
      .select({ n: sql<number>`count(*)` })
      .from(cardReports)
      .where(stateFilter(channelId, options.state ?? 'all'))
      .get()?.n ?? 0,
  )
}

export interface CardReportQueuePage {
  groups: ReturnType<typeof publisherQueue>
  /** Cards with at least one open report, not just the ones on this page. */
  total: number
  /** Open reports on the channel across every card and page. */
  reportTotal: number
  limit: number
  offset: number
}

/**
 * The publisher's queue for one channel: grouped by card, reporter identity removed, one page of
 * cards at a time with the channel's real totals beside it.
 *
 * The page is taken over cards, not over reports, because the queue is grouped by card: paging the
 * reports would split one card's reports across two pages and show the same wrong card twice with
 * two smaller counts. So the page asks the database which cards are busiest, then reads every open
 * report for just those cards, and `publisherQueue` groups them as it always has.
 */
export function publisherQueueForChannel(
  channelId: string,
  options: ListCardReportsOptions = {},
): CardReportQueuePage {
  const db = options.database ?? getDb()
  const limit = options.limit ?? REPORT_QUEUE_PAGE_SIZE
  const offset = options.offset ?? 0
  const open = and(eq(cardReports.channelId, channelId), eq(cardReports.state, 'open'))

  // Busiest card first, then the card that has been wrong longest: the order the queue displays.
  const cards = db
    .select({ sourceKey: cardReports.sourceKey })
    .from(cardReports)
    .where(open)
    .groupBy(cardReports.sourceKey)
    .orderBy(desc(sql`count(*)`), sql`min(${cardReports.createdAt})`)
    .limit(limit)
    .offset(offset)
    .all()
    .map((row) => row.sourceKey)

  const reports =
    cards.length === 0
      ? []
      : db
          .select()
          .from(cardReports)
          .where(and(open, inArray(cardReports.sourceKey, cards)))
          .all()
          .map(toReport)

  const totals = db
    .select({
      cards: sql<number>`count(distinct ${cardReports.sourceKey})`,
      reports: sql<number>`count(*)`,
    })
    .from(cardReports)
    .where(open)
    .get()

  return {
    groups: publisherQueue(reports),
    total: Number(totals?.cards ?? 0),
    reportTotal: Number(totals?.reports ?? 0),
    limit,
    offset,
  }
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
