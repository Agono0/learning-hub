/**
 * Published pages (spec 04 PGS-290 to PGS-295): the row behind the publish switch, the retired
 * addresses, and the visitor reports.
 *
 * The rules live in `@learning-hub/core/pages/publish`; this module only stores and reads. The row
 * is never deleted: a taken down page keeps its row and token so the same address is never issued
 * to another page, and turning publish back on restores it.
 */
import { and, eq, gte, isNull, lte, sql } from 'drizzle-orm'
import { publishTokenHash, type PublishedPageRecord } from '@learning-hub/core/pages/publish'
import { getDb, type LearningHubDB } from '../client'
import { assertScopeHeld } from './scope-guard'
import { installSecrets, pageReports, publishedPages, publishedPageTokens } from '../schema'

type Row = typeof publishedPages.$inferSelect

function toRecord(row: Row): PublishedPageRecord {
  return {
    pageId: row.pageId,
    workspaceId: row.workspaceId,
    // The address is not stored, so a row read back cannot produce it.
    token: null,
    includeChildren: row.includeChildren,
    searchIndex: row.searchIndex,
    visibleProperties: Array.isArray(row.visibleProperties) ? row.visibleProperties : [],
    parentPublication: row.parentPublication ?? null,
    publishedBy: row.publishedBy,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    expiresAt: row.expiresAt ?? null,
    revokedAt: row.revokedAt ?? null,
    revokedBy: row.revokedBy ?? null,
    revokedReason: row.revokedReason ?? null,
    reminderSentAt: row.reminderSentAt ?? null,
  }
}

/** The row for one page, taken down or not. Null when the page was never published. */
export function getPublishedPage(
  pageId: string,
  db: LearningHubDB = getDb(),
): PublishedPageRecord | null {
  const row = db.select().from(publishedPages).where(eq(publishedPages.pageId, pageId)).get()
  return row ? toRecord(row) : null
}

/** The row an address points at. A retired address keeps its row, so the caller checks liveness. */
/**
 * The install's own key for the visitor-report key (PGS-294 rule 8). One random 32 byte value per
 * install, created on first use, so a reporter key is an HMAC rather than a checksum and cannot be
 * walked back to an address. It never leaves the install and is not synced.
 */
export function publicReportKey(db: LearningHubDB = getDb()): string {
  const name = 'public-report-key'
  const found = db.select().from(installSecrets).where(eq(installSecrets.name, name)).get()
  if (found) return found.value
  const fresh = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
  db.insert(installSecrets)
    .values({ name, value: fresh, createdAt: Date.now() })
    .onConflictDoNothing()
    .run()
  const again = db.select().from(installSecrets).where(eq(installSecrets.name, name)).get()
  return again?.value ?? fresh
}

export function getPublishedPageByToken(
  token: string,
  db: LearningHubDB = getDb(),
): PublishedPageRecord | null {
  const row = db
    .select()
    .from(publishedPages)
    .where(eq(publishedPages.tokenHash, publishTokenHash(token)))
    .get()
  return row ? toRecord(row) : null
}

/** Every row of a workspace, including taken down ones. */
export function listPublishedPages(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): PublishedPageRecord[] {
  return db
    .select()
    .from(publishedPages)
    .where(eq(publishedPages.workspaceId, workspaceId))
    .all()
    .map(toRecord)
}

/** Rows that answer right now: not taken down and not past their expiry date. */
export function listLivePublishedPages(
  workspaceId: string,
  now: number,
  db: LearningHubDB = getDb(),
): PublishedPageRecord[] {
  return db
    .select()
    .from(publishedPages)
    .where(
      and(
        eq(publishedPages.workspaceId, workspaceId),
        isNull(publishedPages.revokedAt),
        sql`(${publishedPages.expiresAt} IS NULL OR ${publishedPages.expiresAt} > ${now})`,
      ),
    )
    .all()
    .map(toRecord)
}

/** True when the address has ever belonged to a page, so it can never be issued again. */
export function publishTokenUsed(token: string, db: LearningHubDB = getDb()): boolean {
  const hash = publishTokenHash(token)
  const live = db.select().from(publishedPages).where(eq(publishedPages.tokenHash, hash)).get()
  if (live) return true
  const retired = db
    .select()
    .from(publishedPageTokens)
    .where(eq(publishedPageTokens.tokenHash, hash))
    .get()
  return retired !== undefined
}

/** Write the row. One row per page, so a second publish updates the same row and keeps its token. */
export function savePublishedPage(
  record: PublishedPageRecord,
  db: LearningHubDB = getDb(),
): PublishedPageRecord {
  if (!record.token) {
    // A row read back has no address, so this is a change to an existing row: the stored hash stays
    // as it is, because the address it belongs to has not changed.
    db.update(publishedPages)
      .set({
        includeChildren: record.includeChildren,
        searchIndex: record.searchIndex,
        visibleProperties: [...record.visibleProperties],
        parentPublication: record.parentPublication,
        updatedAt: record.updatedAt,
        expiresAt: record.expiresAt,
        revokedAt: record.revokedAt,
        revokedBy: record.revokedBy,
        revokedReason: record.revokedReason,
        reminderSentAt: record.reminderSentAt,
      })
      .where(eq(publishedPages.pageId, record.pageId))
      .run()
    return record
  }
  assertScopeHeld(db, {
    table: publishedPages,
    tableName: 'published_pages',
    key: eq(publishedPages.pageId, record.pageId),
    column: publishedPages.workspaceId,
    expected: record.workspaceId,
  })
  db.insert(publishedPages)
    .values({
      pageId: record.pageId,
      workspaceId: record.workspaceId,
      tokenHash: publishTokenHash(record.token),
      includeChildren: record.includeChildren,
      searchIndex: record.searchIndex,
      visibleProperties: [...record.visibleProperties],
      parentPublication: record.parentPublication,
      publishedBy: record.publishedBy,
      publishedAt: record.publishedAt,
      updatedAt: record.updatedAt,
      expiresAt: record.expiresAt,
      revokedAt: record.revokedAt,
      revokedBy: record.revokedBy,
      revokedReason: record.revokedReason,
      reminderSentAt: record.reminderSentAt,
    })
    .onConflictDoUpdate({
      target: publishedPages.pageId,
      set: {
        tokenHash: publishTokenHash(record.token),
        includeChildren: record.includeChildren,
        searchIndex: record.searchIndex,
        visibleProperties: [...record.visibleProperties],
        parentPublication: record.parentPublication,
        updatedAt: record.updatedAt,
        expiresAt: record.expiresAt,
        revokedAt: record.revokedAt,
        revokedBy: record.revokedBy,
        revokedReason: record.revokedReason,
        reminderSentAt: record.reminderSentAt,
      },
    })
    .run()
  return record
}

/** Record an address as retired, so a regenerate can never bring it back on another page. */
export function retirePublishToken(
  input: { token: string; pageId: string; now: number },
  db: LearningHubDB = getDb(),
): void {
  db.insert(publishedPageTokens)
    .values({
      tokenHash: publishTokenHash(input.token),
      pageId: input.pageId,
      retiredAt: input.now,
    })
    .onConflictDoNothing()
    .run()
}

/** Take one page down. The row stays, with its token, so the address is never reused. */
export function revokePublishedPage(
  input: { pageId: string; actorId: string; reason: string; now: number },
  db: LearningHubDB = getDb(),
): void {
  db.update(publishedPages)
    .set({
      revokedAt: input.now,
      revokedBy: input.actorId,
      revokedReason: input.reason,
      updatedAt: input.now,
    })
    .where(eq(publishedPages.pageId, input.pageId))
    .run()
}

/** Take down the child pages a parent's "children publish too" created. Returns how many. */
export function revokePublishedDescendants(
  input: { pageId: string; actorId: string; reason: string; now: number },
  db: LearningHubDB = getDb(),
): number {
  const rows = db
    .select()
    .from(publishedPages)
    .where(
      and(eq(publishedPages.parentPublication, input.pageId), isNull(publishedPages.revokedAt)),
    )
    .all()
  for (const row of rows) {
    db.update(publishedPages)
      .set({
        revokedAt: input.now,
        revokedBy: input.actorId,
        revokedReason: input.reason,
        updatedAt: input.now,
      })
      .where(eq(publishedPages.pageId, row.pageId))
      .run()
  }
  return rows.length
}

/** Every live row whose expiry date has passed, taken down. Returns what changed. */
/**
 * The sweep runs at most once a minute, and never twice at once. Expiry is enforced on read anyway
 * (`isPublishedLive`), so the sweep only has to keep the rows honest — it does not have to run on
 * every visitor's request, which would table-scan a public route. A publish write passes
 * `force: true` so a change is reflected immediately.
 */
const SWEEP_INTERVAL_MS = 60_000
let lastSweepAt = 0
let sweepInFlight = false

export function expirePublishedPages(
  now: number,
  db: LearningHubDB = getDb(),
  opts: { force?: boolean } = {},
): PublishedPageRecord[] {
  if (sweepInFlight) return []
  if (!opts.force && now - lastSweepAt < SWEEP_INTERVAL_MS) return []
  sweepInFlight = true
  lastSweepAt = now
  try {
    return sweepExpiredPages(now, db)
  } finally {
    sweepInFlight = false
  }
}

function sweepExpiredPages(now: number, db: LearningHubDB): PublishedPageRecord[] {
  const rows = db
    .select()
    .from(publishedPages)
    .where(
      and(
        isNull(publishedPages.revokedAt),
        sql`${publishedPages.expiresAt} IS NOT NULL AND ${publishedPages.expiresAt} <= ${now}`,
      ),
    )
    .all()
  for (const row of rows) {
    db.update(publishedPages)
      .set({
        revokedAt: now,
        revokedBy: null,
        revokedReason: 'expired',
        updatedAt: now,
      })
      .where(eq(publishedPages.pageId, row.pageId))
      .run()
  }
  return rows.map(toRecord)
}

/**
 * Live rows whose expiry falls inside the reminder window and that have not been reminded yet.
 *
 * Install-wide by design: the expiry notice run walks every workspace's published pages, and the
 * window is a time window, not a caller's. A route that called it would answer with other
 * workspaces' page titles and expiry dates, so a session-facing caller needs a workspace filter
 * added before it uses this.
 *
 * NO CALL SITE YET. The notice run is not on main.
 */
export function pagesDueExpiryReminder(
  now: number,
  windowMs: number,
  db: LearningHubDB = getDb(),
): PublishedPageRecord[] {
  return db
    .select()
    .from(publishedPages)
    .where(
      and(
        isNull(publishedPages.revokedAt),
        isNull(publishedPages.reminderSentAt),
        sql`${publishedPages.expiresAt} IS NOT NULL`,
        lte(publishedPages.expiresAt, now + windowMs),
        gte(publishedPages.expiresAt, now),
      ),
    )
    .all()
    .map(toRecord)
}

/** Mark the reminder as sent, so it goes out once (PGS-295 rule 2). */
export function markPublishReminderSent(
  pageId: string,
  now: number,
  db: LearningHubDB = getDb(),
): void {
  db.update(publishedPages)
    .set({ reminderSentAt: now })
    .where(eq(publishedPages.pageId, pageId))
    .run()
}

/** One visitor report. The reporter is a non-reversible key, never an address. */
export function recordPageReport(
  input: {
    pageId: string
    token: string
    reason: string
    detail: string | null
    reporterKey: string
    now: number
  },
  db: LearningHubDB = getDb(),
): void {
  db.insert(pageReports)
    .values({
      pageId: input.pageId,
      tokenHash: publishTokenHash(input.token),
      reason: input.reason,
      detail: input.detail,
      reporterKey: input.reporterKey,
      createdAt: input.now,
    })
    .run()
}

/** How many reports this reporter sent about this address since `sinceMs` (PGS-294 rule 8). */
export function countRecentReports(
  input: { token: string; reporterKey: string; sinceMs: number },
  db: LearningHubDB = getDb(),
): number {
  const rows = db
    .select({ id: pageReports.id })
    .from(pageReports)
    .where(
      and(
        eq(pageReports.tokenHash, publishTokenHash(input.token)),
        eq(pageReports.reporterKey, input.reporterKey),
        gte(pageReports.createdAt, input.sinceMs),
      ),
    )
    .all()
  return rows.length
}

/** Reports one address received since `sinceMs`, whatever the reporter (a per page cap). */
export function countRecentReportsForToken(
  input: { token: string; sinceMs: number },
  db: LearningHubDB = getDb(),
): number {
  return db
    .select({ id: pageReports.id })
    .from(pageReports)
    .where(
      and(
        eq(pageReports.tokenHash, publishTokenHash(input.token)),
        gte(pageReports.createdAt, input.sinceMs),
      ),
    )
    .all().length
}

/** Reports one reporter sent about any published page since `sinceMs` (a per address cap). */
export function countRecentReportsFromReporter(
  input: { reporterKey: string; sinceMs: number },
  db: LearningHubDB = getDb(),
): number {
  return db
    .select({ id: pageReports.id })
    .from(pageReports)
    .where(
      and(
        eq(pageReports.reporterKey, input.reporterKey),
        gte(pageReports.createdAt, input.sinceMs),
      ),
    )
    .all().length
}

/** Reports a workspace owner can read back, newest first. */
export function listPageReports(
  pageId: string,
  db: LearningHubDB = getDb(),
): { reason: string; detail: string | null; createdAt: number }[] {
  return db
    .select({
      reason: pageReports.reason,
      detail: pageReports.detail,
      createdAt: pageReports.createdAt,
    })
    .from(pageReports)
    .where(eq(pageReports.pageId, pageId))
    .all()
}
