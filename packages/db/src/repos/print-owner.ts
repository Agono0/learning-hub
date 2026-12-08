/**
 * Which workspace a printed object belongs to.
 *
 * The print surface is a page, not an endpoint: it is addressed by a `pageId` or a `deckId` in the
 * query string, and the file it builds is assembled in the browser. That makes the workspace the
 * only thing that can bound it - the object's own, never the one the console happens to have
 * selected, because a URL can be pasted into a tab whose console selection says something else.
 *
 * Neither id carries its workspace in the address, so this is the lookup: `workspace_pages.id` is a
 * primary key and the deck row names its workspace (nullable until the MIG-002 contract step, where
 * null is the install's own workspace, the same meaning `LOCAL_WORKSPACE_ID` has elsewhere).
 *
 * A row that does not exist and a row the caller may not act on are not distinguished here: this
 * answers only which workspace owns the row, and the caller's question is answered by whoever reads
 * this. The handler turns null into the same 404 a missing row gets, so an id cannot be probed.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { decks, workspacePages } from '../schema'

export interface PrintedObjectOwner {
  /** The workspace that owns the row; null means the install's own workspace. */
  workspaceId: string | null
}

/** The workspace of the printed object, or null when no row carries that id. */
export function printedObjectOwner(
  input: { pageId?: string; deckId?: number },
  db: LearningHubDB = getDb(),
): PrintedObjectOwner | null {
  if (input.pageId !== undefined) {
    const row = db
      .select({ workspaceId: workspacePages.workspaceId })
      .from(workspacePages)
      .where(eq(workspacePages.id, input.pageId))
      .get()
    return row ? { workspaceId: row.workspaceId } : null
  }
  if (input.deckId !== undefined) {
    const row = db
      .select({ workspaceId: decks.workspaceId })
      .from(decks)
      .where(eq(decks.id, input.deckId))
      .get()
    return row ? { workspaceId: row.workspaceId ?? null } : null
  }
  return null
}
