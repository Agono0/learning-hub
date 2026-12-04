/**
 * Hosted storage, in the unit PLN-006 and the `hosted_storage_bytes` meter name: bytes of hosted
 * content that exist right now, with attachments and version history included (USE-001 rule 6, spec
 * 15.3). A level, so it has no window and no reset (USE-002 rule 7).
 *
 * Bytes are counted where they are stored, once per content hash, because the tables that hold them
 * are keyed that way: the same file uploaded twice is one blob (FFM-006 rule 4, SIT rule 9). A blob
 * shared by two workspaces counts in each of them, because each one is storing it.
 *
 * Sources, each a table whose `bytes` column is the stored size:
 * - form upload blobs, through the workspace's forms (FFM-006)
 * - site asset blobs, through the workspace's sites
 * - workspace file blobs, through the workspace's files, deleted files excluded
 * - page snapshots, which are the version history PLN-006 names explicitly
 *
 * Not counted: a stored export bundle. It is a temporary download, and counting it would make the
 * owner's own export fail their storage limit (ENT-005 rule 7 has the same shape for a hosted export).
 */
import { sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'

/** Bytes of hosted content the workspace currently stores. */
export function workspaceStorageBytes(workspaceId: string, db: LearningHubDB = getDb()): number {
  const row = db.get<{ bytes: number | null }>(sql`
    select coalesce(sum(size), 0) as bytes from (
      select distinct b.bytes as size
        from form_upload_blobs b
        join form_uploads u on u.hash = b.hash
        join forms f on f.id = u.form_id
       where f.workspace_id = ${workspaceId}
      union all
      select distinct b.bytes as size
        from site_asset_blobs b
        join site_assets a on a.hash = b.hash
        join sites s on s.id = a.site_id
       where s.workspace_id = ${workspaceId}
      union all
      select distinct b.bytes as size
        from workspace_file_blobs b
        join workspace_files w on w.hash = b.hash
       where w.workspace_id = ${workspaceId} and w.deleted_at is null
      union all
      select p.bytes as size
        from page_snapshots p
        join workspace_pages wp on wp.id = p.page_id
       where wp.workspace_id = ${workspaceId}
    )
  `)
  return Number(row?.bytes ?? 0)
}
