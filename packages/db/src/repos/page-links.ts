import { and, eq } from 'drizzle-orm'
import type { Block } from '@learning-hub/core/blocks/index'
import { extractPageLinks, type Page, type PageAlias } from '@learning-hub/core/pages/index'
import { readStoredPageBlocks } from './page-body'
import { recordLinkEvents, type LinkEventInput } from './link-events'
import { getDb, type LearningHubDB } from '../index'
import { workspacePages, workspacePageAliases, workspacePageLinks } from '../schema'

/**
 * Caller supplies a transaction handle: no committed page write has a stale link index.
 *
 * Every body is read through `readStoredPageBlocks`, so a page edited in the block editor is
 * indexed from the rows it actually writes, and a page that only has the JSON array is indexed
 * from that. Reading the JSON array directly deleted the links of every edited page.
 */
export function rebuildWorkspacePageLinks(
  db: LearningHubDB,
  workspaceId: string,
  opts: { now?: number; actorId?: string } = {},
): void {
  const now = opts.now ?? Date.now()
  // The local-first build has one actor; the constant mirrors the web layer's LOCAL_ACTOR_ID.
  const actorId = opts.actorId ?? 'local'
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
    const previous = db
      .select({ targetId: workspacePageLinks.targetPageId })
      .from(workspacePageLinks)
      .where(eq(workspacePageLinks.sourcePageId, page.id))
      .all()
    db.delete(workspacePageLinks).where(eq(workspacePageLinks.sourcePageId, page.id)).run()
    const links = extractPageLinks(blocks, map, page.id, workspaceId, aliases)
    if (links.length)
      db.insert(workspacePageLinks)
        .values(links.map(({ embed, ...row }) => ({ ...row, isEmbed: embed })))
        .run()
    // KNW-370 rule 5: the event log writes with the link write, in the caller's
    // transaction. One event per distinct (source, target) pair, ids only (rule 6).
    const before = new Set(
      previous.map((row) => row.targetId).filter((t): t is string => t !== null),
    )
    const after = new Set(links.map((l) => l.targetPageId).filter((t): t is string => t !== null))
    const events: LinkEventInput[] = []
    for (const targetId of after)
      if (!before.has(targetId)) events.push({ sourceId: page.id, targetId, kind: 'add', actorId })
    for (const targetId of before)
      if (!after.has(targetId))
        events.push({ sourceId: page.id, targetId, kind: 'remove', actorId })
    if (events.length > 0) recordLinkEvents(workspaceId, events, now, db)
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
