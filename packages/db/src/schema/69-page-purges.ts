/**
 * The ledger of pages a person purged (PGS-004 rule 5, #6092).
 *
 * A purge removes the page row, everything that points at it and its trash entry, and until this
 * table existed the only trace was the `page.purged` event. That is enough for a peer holding the
 * page's operations (the route resolves the page before it appends, so a push for a purged page is a
 * 404), but not for the two paths that write page rows from stored data: a Full Replace of a backup
 * taken before the purge, and a vault import of a bundle that still holds the page. Neither read the
 * event stream, so both brought the page back.
 *
 * One row per purged page, and it outlives the page on purpose: the restore keeps this table
 * (`RESTORE_KEEPS_TABLES`) and re-applies it to the restored data, and the vault import reads it
 * before it writes. The title is recorded because it is the only handle left once the row is gone,
 * and a restore that recreates pages under new ids can only report a title match, never a certain
 * one - so it reports it rather than refusing.
 *
 * No foreign key: the page it names is gone, which is the point.
 */
import { primaryKey, sqliteTable as table, text } from 'drizzle-orm/sqlite-core'

export const pagePurges = table(
  'page_purges',
  {
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    /** The title the page carried when it was purged. The only handle a new-id restore can match. */
    title: text('title'),
    /** The trash operation the purge emptied, when the page was purged through one. */
    operationId: text('operation_id'),
    purgedAt: text('purged_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.pageId] })],
)

export type PagePurgeRow = typeof pagePurges.$inferSelect
