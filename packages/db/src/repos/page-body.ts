/**
 * One reader for a page's body, for every module that needs one.
 *
 * `workspace_page_bodies.blocks` is the JSON copy every existing writer produces. A page is copied
 * into `workspace_blocks` rows on its first tree read or block edit, and `blocks_migrated_at` says
 * which copy is the body from then on. Anything that reads a body without going through this reader
 * can read the copy the editor stopped writing, and an index built from it goes stale: a link added
 * in the editor never reaches the link table, and a rebuild from the old copy deletes the rows it
 * should have kept.
 */
import { eq } from 'drizzle-orm'
import { defaultRegistry, parseBlock, type Block } from '@learning-hub/core/blocks/index'
import type { LearningHubDB } from '../client'
import { workspaceBlocks, workspacePageBodies } from '../schema'

export type BlockRow = typeof workspaceBlocks.$inferSelect

export function rowToBlock(row: BlockRow): Block {
  // parseBlock never throws: an unknown type comes back as an `unsupported` block.
  return parseBlock(defaultRegistry, { ...row }, row.pageId)
}

/** The page's blocks from whichever copy is the body, without writing anything. */
export function readStoredPageBlocks(db: LearningHubDB, pageId: string): Block[] {
  const body = db
    .select()
    .from(workspacePageBodies)
    .where(eq(workspacePageBodies.pageId, pageId))
    .get()
  if (!body) return []
  if (body.blocksMigratedAt === null || body.blocksMigratedAt === undefined)
    return Array.isArray(body.blocks)
      ? body.blocks.map((raw) => parseBlock(defaultRegistry, raw, pageId))
      : []
  return db
    .select()
    .from(workspaceBlocks)
    .where(eq(workspaceBlocks.pageId, pageId))
    .all()
    .map(rowToBlock)
}
