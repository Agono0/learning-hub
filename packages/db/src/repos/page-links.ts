import { and, eq } from 'drizzle-orm'
import type { Block } from '@learning-hub/core/blocks/index'
import { extractPageLinks, type Page, type PageAlias } from '@learning-hub/core/pages/index'
import { readStoredPageBlocks } from './page-body'
import { getDb, type LearningHubDB } from '../index'
import { workspacePages, workspacePageAliases, workspacePageLinks } from '../schema'

/**
 * Caller supplies a transaction handle: no committed page write has a stale link index.
 *
 * Every body is read through `readStoredPageBlocks`, so a page edited in the block editor is
 * indexed from the rows it actually writes, and a page that only has the JSON array is indexed
 * from that. Reading the JSON array directly deleted the links of every edited page.
 */
export function rebuildWorkspacePageLinks(db: LearningHubDB, workspaceId: string): void {
  const pages = db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
  const map = new Map<string, Page>(pages.map((p) => [p.id, p]))
  const blocks: Block[] = []
  for (const page of pages) blocks.push(...readStoredPageBlocks(db, page.id))
  const aliases: PageAlias[] = db
    .select()
    .from(workspacePageAliases)
    .where(eq(workspacePageAliases.workspaceId, workspaceId))
    .all()
  for (const page of pages) {
    db.delete(workspacePageLinks).where(eq(workspacePageLinks.sourcePageId, page.id)).run()
    const links = extractPageLinks(blocks, map, page.id, workspaceId, aliases)
    if (links.length)
      db.insert(workspacePageLinks)
        .values(links.map(({ embed, ...row }) => ({ ...row, isEmbed: embed })))
        .run()
  }
}
export function storedPageBacklinks(
  pageId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
) {
  return db
    .select({
      sourcePageId: workspacePageLinks.sourcePageId,
      sourceBlockId: workspacePageLinks.sourceBlockId,
      occurrence: workspacePageLinks.occurrence,
      title: workspacePages.title,
    })
    .from(workspacePageLinks)
    .innerJoin(workspacePages, eq(workspacePages.id, workspacePageLinks.sourcePageId))
    .where(
      and(eq(workspacePageLinks.targetPageId, pageId), eq(workspacePages.workspaceId, workspaceId)),
    )
    .limit(200)
    .all()
}
