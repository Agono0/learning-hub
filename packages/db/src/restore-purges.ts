/**
 * A restore honours a purge (#6092, split out of #5903).
 *
 * A page purged from the trash is gone on purpose: the row, everything that pointed at it and its
 * trash entry. The sync path already cannot bring it back, because `POST /api/collab/ops` resolves
 * the page before it appends and a peer re-pushing its ops gets a 404. Two paths could, and neither
 * read the purge:
 *
 * - a Full Replace of a backup taken before the purge, which writes the file's `workspace_pages` rows
 *   back with their own ids. The ledger is kept across the replace (`RESTORE_KEEPS_TABLES`) and this
 *   module re-applies it to the restored data, so the page does not come back.
 * - a vault import of a bundle that still holds the page, which is filtered in `importStoredVault`
 *   against the same ledger.
 *
 * What is left is the limit of the feature, and it is stated rather than papered over: a restore that
 * recreates pages under new ids - the workspace archive restore and the restore points built on it -
 * cannot know a recreated page is a purged one. It reports the titles that match a purged page in the
 * workspace (`purgedTitleMatches`) and the person decides. A title is not identity, so it is reported
 * and never enforced: a page called "Notes" would otherwise block a whole-database restore.
 */
import { and, eq, inArray } from 'drizzle-orm'
import { getDb, getRawDb, type LearningHubDB, type RawSqliteHandle } from './client'
import { pagePurges } from './schema'
import { removePageRows } from './repos/pages'

/** One purged page, as the ledger remembers it once the page row itself is gone. */
export interface RecordedPagePurge {
  readonly workspaceId: string
  readonly pageId: string
}

export interface RestorePurgeReport {
  /** How many purged pages the restore had to take back out of the restored data. */
  readonly pages: number
  /** Their ids, so a surface can name them instead of only counting them. */
  readonly pageIds: readonly string[]
  readonly workspaces: readonly string[]
}

const hasTable = (raw: RawSqliteHandle, name: string): boolean =>
  raw.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !==
  undefined

/**
 * The purged pages this install remembers, read from the database a restore is about to replace.
 *
 * Read before the replace even though the table is kept: the rows are re-inserted afterwards by the
 * keep step, and reading first means a replace that fails halfway still knows what it owed.
 */
export function recordedPagePurges(raw: RawSqliteHandle = getRawDb()): RecordedPagePurge[] {
  if (!hasTable(raw, 'page_purges')) return []
  return raw
    .prepare('SELECT workspace_id AS workspaceId, page_id AS pageId FROM "page_purges"')
    .all() as RecordedPagePurge[]
}

/**
 * Re-apply the ledger to the data a restore has just put back. A purged page the restore recreated is
 * removed through the same route a purge uses, so it leaves nothing behind that a purge would have
 * left. Idempotent: a page already gone is not there to match, so a second run reports nothing.
 */
export function reapplyRecordedPagePurges(
  purges: readonly RecordedPagePurge[],
  raw: RawSqliteHandle = getRawDb(),
): RestorePurgeReport {
  if (purges.length === 0) return { pages: 0, pageIds: [], workspaces: [] }
  if (!hasTable(raw, 'workspace_pages')) return { pages: 0, pageIds: [], workspaces: [] }
  const pageIds: string[] = []
  const workspaces = new Set<string>()
  raw
    .transaction(() => {
      raw.pragma('defer_foreign_keys = ON')
      const find = raw.prepare(
        'SELECT 1 FROM "workspace_pages" WHERE "id" = ? AND "workspace_id" = ?',
      )
      for (const purge of purges) {
        if (find.get(purge.pageId, purge.workspaceId) === undefined) continue
        pageIds.push(purge.pageId)
        workspaces.add(purge.workspaceId)
      }
      removePageRows(raw, pageIds)
    })
    .immediate()
  return { pages: pageIds.length, pageIds, workspaces: [...workspaces].sort() }
}

/**
 * The titles of these pages that match a page the workspace purged.
 *
 * This is the honest half of the answer: a restore that creates pages under new ids cannot know that
 * a recreated page is a purged one, so it reports the title matches instead of dropping them. A title
 * is not identity - two pages can share one - which is why this never refuses anything.
 */
export function purgedTitleMatches(
  workspaceId: string,
  titles: readonly string[],
  db: LearningHubDB = getDb(),
): string[] {
  const wanted = [...new Set(titles.filter((title) => title.length > 0))]
  if (wanted.length === 0) return []
  const rows = db
    .select({ title: pagePurges.title })
    .from(pagePurges)
    .where(and(eq(pagePurges.workspaceId, workspaceId), inArray(pagePurges.title, wanted)))
    .all()
  return [...new Set(rows.map((row) => row.title).filter((t): t is string => t !== null))].sort()
}
