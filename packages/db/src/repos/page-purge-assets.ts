/**
 * The assets a purged page named (PGS-004 rule 5: assets go with the page).
 *
 * A page names a stored attachment as `lh-file:<file id>`, in its body markdown or in an image
 * block's props, so a purge can say exactly which vault files it is taking with it. Three rules keep
 * the reclaim from taking a file that is still needed:
 *
 * 1. A file any other page row in the workspace still names stays, live or trashed. A trashed page is
 *    restorable for thirty days, and a restore that lands on a page whose images went with a
 *    neighbour's purge is a broken page, so a trashed reference counts.
 * 2. A canvas that names the file protects it too, for the same reason.
 * 3. A truncated read plans nothing, the rule the orphan-blob scan already follows: not knowing is
 *    not the same as knowing there is nothing.
 *
 * Retiring a file is the same soft delete `deleteWorkspaceFile` writes, so it is reversible and the
 * vault list drops the row the way it would if the person had removed it. The bytes go only through
 * the blob reclaim (`reclaimBlobsForHashes`), which is the one place that deletes them.
 */
import { eq } from 'drizzle-orm'
import { BLOB_SCAN_ROW_LIMIT, fileIdsInText } from '@learning-hub/core/integrity'
import { reclaimableAttachments, type TrashEntry } from '@learning-hub/core/history-rules/trash'
import { getDb, type LearningHubDB } from '../client'
import { workspaceBlocks, workspaceCanvases, workspacePageBodies, workspacePages } from '../schema'

type Raw = LearningHubDB['$client']

export interface PurgedPageFiles {
  /** Vault file ids only the purged pages named, sorted. Empty when the read was refused. */
  readonly fileIds: string[]
  /** True when a read hit its cap. Nothing is planned in that case. */
  readonly refused: boolean
}

/** One bounded read: the rows, plus whether there were more. */
function bounded<T>(rows: T[]): { rows: T[]; truncated: boolean } {
  return { rows: rows.slice(0, BLOB_SCAN_ROW_LIMIT), truncated: rows.length > BLOB_SCAN_ROW_LIMIT }
}

const readLimit = BLOB_SCAN_ROW_LIMIT + 1

/** Which file ids each page in the workspace names, from its body and its image blocks. */
function pageReferences(db: LearningHubDB): Map<string, Set<string>> {
  const refs = new Map<string, Set<string>>()
  const add = (pageId: string, text: string) => {
    const ids = fileIdsInText(text)
    if (ids.length === 0) return
    const set = refs.get(pageId) ?? new Set<string>()
    for (const id of ids) set.add(id)
    refs.set(pageId, set)
  }
  const bodies = bounded(
    db
      .select({ pageId: workspacePageBodies.pageId, blocks: workspacePageBodies.blocks })
      .from(workspacePageBodies)
      .limit(readLimit)
      .all(),
  )
  const blocks = bounded(
    db
      .select({ pageId: workspaceBlocks.pageId, props: workspaceBlocks.props })
      .from(workspaceBlocks)
      .where(eq(workspaceBlocks.type, 'image'))
      .limit(readLimit)
      .all(),
  )
  for (const row of bodies.rows) add(row.pageId, JSON.stringify(row.blocks ?? []))
  for (const row of blocks.rows) add(row.pageId, JSON.stringify(row.props ?? {}))
  return refs
}

/**
 * The vault files that only the pages about to be purged name. Reads the whole workspace's
 * references, because "no other page needs it" cannot be answered from the purged pages alone.
 */
export function filesOnlyPurgedPagesNamed(
  workspaceId: string,
  purgedPageIds: readonly string[],
  db: LearningHubDB = getDb(),
): PurgedPageFiles {
  if (purgedPageIds.length === 0) return { fileIds: [], refused: false }
  const purged = new Set(purgedPageIds)

  const pages = bounded(
    db
      .select({ id: workspacePages.id })
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, workspaceId))
      .limit(readLimit)
      .all(),
  )
  const refs = pageReferences(db)
  const canvases = bounded(
    db
      .select({ doc: workspaceCanvases.doc })
      .from(workspaceCanvases)
      .where(eq(workspaceCanvases.workspaceId, workspaceId))
      .limit(readLimit)
      .all(),
  )
  // A workspace with more pages or canvases than one bounded read covers cannot answer the question,
  // so it does not act on a partial answer.
  if (pages.truncated || canvases.truncated) return { fileIds: [], refused: true }

  const known = new Set(pages.rows.map((row) => row.id))
  const purgedHere = [...purged].filter((id) => known.has(id))

  // The purged entries carry their attachment ids; `reclaimableAttachments` is the rule for "only
  // these entries named it", which is what a page purge is.
  const entries: TrashEntry[] = purgedHere.map((pageId) => ({
    id: pageId,
    type: 'page',
    deletedAt: null,
    bytes: 0,
    attachmentIds: [...(refs.get(pageId) ?? [])],
  }))

  // Every other page and canvas in the workspace is a live reference: a page that is only trashed is
  // still restorable, so it protects the file it shows.
  const liveRefs = new Map<string, number>()
  const count = (ids: Iterable<string>) => {
    for (const id of ids) liveRefs.set(id, (liveRefs.get(id) ?? 0) + 1)
  }
  for (const [pageId, ids] of refs) if (!purged.has(pageId)) count(ids)
  for (const row of canvases.rows) count(fileIdsInText(JSON.stringify(row.doc ?? {})))

  return { fileIds: reclaimableAttachments(entries, liveRefs), refused: false }
}

/**
 * Soft-delete the named file rows in this workspace and return the content hashes they named, so the
 * caller can reclaim the bytes once the transaction that purged the pages has committed. A row that
 * is already deleted, or that belongs to another workspace, is not touched.
 */
export function retireFileRows(
  workspaceId: string,
  fileIds: readonly string[],
  raw: Raw,
  nowMs: number = Date.now(),
): string[] {
  if (fileIds.length === 0) return []
  const rows = raw
    .prepare(
      `UPDATE "workspace_files" SET "deleted_at" = ?
        WHERE "workspace_id" = ? AND "deleted_at" IS NULL AND "id" IN (${fileIds.map(() => '?').join(',')})
        RETURNING "hash"`,
    )
    .all(nowMs, workspaceId, ...fileIds) as { hash: string }[]
  return [...new Set(rows.map((row) => row.hash))].sort()
}
