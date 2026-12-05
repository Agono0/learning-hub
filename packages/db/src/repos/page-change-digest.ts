/**
 * The page shell's change digest (spec 04.39 PGS-500, PGS-503, PGS-505).
 *
 * Two stored facts meet here: the counts each version recorded when it was written
 * (`page_snapshots.change_counts_json`), and where this person last looked (`page_seen_state`). The
 * rules that turn them into a sentence and a banner decision live in
 * `@learning-hub/core/pages/change-digest`; this file only reads the rows and hands them over, so the
 * panel and a test see the same answer.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  digestSince,
  type ChangeDigest,
  type StoredChangeCounts,
  type VersionDigestEntry,
} from '@learning-hub/core/pages/change-digest'
import { PageError } from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../client'
import { pageChangeDismissals, pageSeenState, pageSnapshots, workspacePages } from '../schema'

function assertPage(handle: LearningHubDB, pageId: string, workspaceId: string) {
  const page = handle
    .select()
    .from(workspacePages)
    .where(and(eq(workspacePages.id, pageId), eq(workspacePages.workspaceId, workspaceId)))
    .get()
  if (!page) throw new PageError('not_found', 'Page is unavailable')
  return page
}

/** Parse a stored count blob. A row written before the column, or a damaged one, reads as null. */
function parseCounts(json: string | null): StoredChangeCounts | null {
  if (!json) return null
  try {
    const value = JSON.parse(json) as Partial<StoredChangeCounts>
    const n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0)
    return {
      blocks: n(value.blocks),
      properties: n(value.properties),
      bot: n(value.bot),
      added: n(value.added),
      removed: n(value.removed),
    }
  } catch {
    return null
  }
}

/** Every version of the page as the digest reads it, newest first. */
export function storedPageVersionDigest(
  handle: LearningHubDB,
  pageId: string,
): VersionDigestEntry[] {
  return handle
    .select({
      version: pageSnapshots.version,
      createdAt: pageSnapshots.createdAt,
      authorId: pageSnapshots.authorId,
      propsJson: pageSnapshots.propsJson,
      counts: pageSnapshots.changeCountsJson,
    })
    .from(pageSnapshots)
    .where(eq(pageSnapshots.pageId, pageId))
    .orderBy(desc(pageSnapshots.version))
    .all()
    .map((row) => {
      let title = ''
      try {
        title = String((JSON.parse(row.propsJson) as { title?: unknown }).title ?? '')
      } catch {
        title = ''
      }
      return {
        version: row.version,
        createdAt: row.createdAt,
        authorId: row.authorId,
        title,
        counts: parseCounts(row.counts),
      }
    })
}

export interface PageChangeDigestResult {
  pageId: string
  lastViewedAt: number | null
  dismissedAt: number | null
  digest: ChangeDigest
}

/**
 * What changed on this page since the person last looked at it. A page nobody has opened answers
 * `first-view`, which is the banner's own rule rather than an empty result here.
 */
export function storedPageChangeDigest(
  input: {
    pageId: string
    workspaceId: string
    principalId: string
    locale: 'en' | 'ar'
    arabicIndicDigits?: boolean
    nameOf?: (actorId: string) => string | null
  },
  db: LearningHubDB = getDb(),
): PageChangeDigestResult {
  const page = assertPage(db, input.pageId, input.workspaceId)
  const seen = db
    .select()
    .from(pageSeenState)
    .where(
      and(eq(pageSeenState.pageId, input.pageId), eq(pageSeenState.principalId, input.principalId)),
    )
    .get()
  const dismissal = db
    .select()
    .from(pageChangeDismissals)
    .where(
      and(
        eq(pageChangeDismissals.pageId, input.pageId),
        eq(pageChangeDismissals.principalId, input.principalId),
      ),
    )
    .get()
  const digest = digestSince({
    lastViewedAt: seen?.seenAt ?? null,
    dismissedAt: dismissal?.dismissedAt ?? null,
    versions: storedPageVersionDigest(db, input.pageId),
    currentTitle: page.title,
    locale: input.locale,
    arabicIndicDigits: input.arabicIndicDigits,
    nameOf: input.nameOf,
  })
  return {
    pageId: input.pageId,
    lastViewedAt: seen?.seenAt ?? null,
    dismissedAt: dismissal?.dismissedAt ?? null,
    digest,
  }
}

/** Dismiss the banner for this person until something newer than `at` lands. */
export function dismissPageChangeBanner(
  input: { pageId: string; workspaceId: string; principalId: string; at?: number },
  db: LearningHubDB = getDb(),
): { dismissedAt: number } {
  assertPage(db, input.pageId, input.workspaceId)
  const now = input.at ?? Date.now()
  db.insert(pageChangeDismissals)
    .values({
      pageId: input.pageId,
      principalId: input.principalId,
      dismissedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [pageChangeDismissals.pageId, pageChangeDismissals.principalId],
      set: { dismissedAt: now, updatedAt: now },
    })
    .run()
  return { dismissedAt: now }
}
