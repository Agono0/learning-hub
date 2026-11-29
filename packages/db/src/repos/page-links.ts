import { and, eq } from 'drizzle-orm'
import { defaultRegistry, parseBlock, type Block } from '@learning-hub/core/blocks/index'
import { extractPageLinks, type Page, type PageAlias } from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../index'
import {
  workspacePages,
  workspacePageAliases,
  workspacePageBodies,
  workspacePageLinks,
} from '../schema'

/** Caller supplies a transaction handle: no committed page write has a stale link index. */
export function rebuildWorkspacePageLinks(db: LearningHubDB, workspaceId: string): void {
  const pages = db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
  const map = new Map<string, Page>(pages.map((p) => [p.id, p]))
  const blocks: Block[] = []
  for (const page of pages) {
    const body = db
      .select()
      .from(workspacePageBodies)
      .where(eq(workspacePageBodies.pageId, page.id))
      .get()
    if (body && Array.isArray(body.blocks))
      blocks.push(...body.blocks.map((raw) => parseBlock(defaultRegistry, raw, page.id)))
  }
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
