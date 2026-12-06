import { and, asc, eq, inArray, isNull, ne } from 'drizzle-orm'
import type { Block } from '@learning-hub/core/blocks/index'
import { extractPageLinks, type Page, type PageAlias } from '@learning-hub/core/pages/index'
import { readStoredPageBlocks } from './page-body'
import { recordLinkEvents, type LinkEventInput } from './link-events'
import { readablePageIds } from './page-access'
import { getDb, type LearningHubDB } from '../client'
import { workspacePages, workspacePageAliases, workspacePageLinks } from '../schema'

/** One stored link row, as the workspace's own pages wrote it. */
export interface WorkspaceLinkRow {
  sourcePageId: string
  sourceBlockId: string
  occurrence: number
  targetPageId: string | null
  targetBlockId: string | null
  kind: 'page' | 'block'
  rawTarget: string
  targetHeading: string | null
  isEmbed: boolean
}

/**
 * The link rows written by this workspace's own pages, and only those.
 *
 * `workspace_page_links` carries no workspace column: a row belongs to the workspace of the page it
 * is written in, which is also the only set core's buildLinkGraph can draw an edge from, because an
 * edge needs both ends to be live pages of the workspace. Reading the table without this join made
 * every graph read scan every workspace's links and let another workspace's writes reach this
 * workspace's compute-cache fingerprint (KNW-209).
 */
export function workspaceLinkRows(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): WorkspaceLinkRow[] {
  return db
    .select({
      sourcePageId: workspacePageLinks.sourcePageId,
      sourceBlockId: workspacePageLinks.sourceBlockId,
      occurrence: workspacePageLinks.occurrence,
      targetPageId: workspacePageLinks.targetPageId,
      targetBlockId: workspacePageLinks.targetBlockId,
      kind: workspacePageLinks.kind,
      rawTarget: workspacePageLinks.rawTarget,
      targetHeading: workspacePageLinks.targetHeading,
      isEmbed: workspacePageLinks.isEmbed,
    })
    .from(workspacePageLinks)
    .innerJoin(workspacePages, eq(workspacePages.id, workspacePageLinks.sourcePageId))
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
}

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
/** The most source pages a backlink list names before the panel says nothing more (KNW-160 rule 7). */
export const BACKLINK_SOURCE_LIMIT = 200

/** One page that links to this one, with the first place the link was written. */
export interface StoredBacklink {
  sourcePageId: string
  sourceBlockId: string
  occurrence: number
  title: string
}

/**
 * The pages that link to one page, one row per source page, in title order.
 *
 * This is what the page panel renders, so it answers the same question the link index answers
 * (`pageBacklinks`): which pages point here that the reader may see. Three rows the raw table holds
 * are therefore not backlinks of anything, and every other surface already drops them:
 *
 *   - a page's link to itself, which is not an incoming link (KNW-160);
 *   - a link written in a trashed page, which is not in the vault any more, so a deleted note must
 *     not keep naming the pages it used to point at;
 *   - a link from a page this reader cannot open. The panel used to name it, title and id, to
 *     anyone who could open the page it pointed at (PRM-037 rule 1). The empty state already
 *     promises this filter ("no backlinks you can see"), so a reader without a seat on a source
 *     page must not see that source at all.
 *
 * A source that links to the page five times is one backlink, not five: the panel counts pages, and
 * the row keeps the first occurrence so a caller can still jump to the link.
 */
export function storedPageBacklinks(
  pageId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
  opts: { readerId?: string; nowMs?: number; limit?: number } = {},
): StoredBacklink[] {
  const sources = db
    .selectDistinct({ sourcePageId: workspacePageLinks.sourcePageId, title: workspacePages.title })
    .from(workspacePageLinks)
    .innerJoin(workspacePages, eq(workspacePages.id, workspacePageLinks.sourcePageId))
    .where(
      and(
        eq(workspacePageLinks.targetPageId, pageId),
        eq(workspacePages.workspaceId, workspaceId),
        // A trashed page is not in the vault, so its links are not part of the graph.
        isNull(workspacePages.deletedAt),
        // A page that links to itself is not one of its own backlinks.
        ne(workspacePageLinks.sourcePageId, pageId),
      ),
    )
    .orderBy(asc(workspacePages.title), asc(workspacePageLinks.sourcePageId))
    .all()
  // The reader is decided before the cap, never after: a page whose first 200 sources are hidden
  // must still show the sources further down the list.
  const readable = opts.readerId
    ? readablePageIds(
        {
          workspaceId,
          pageIds: sources.map((row) => row.sourcePageId),
          principalId: opts.readerId,
          nowMs: opts.nowMs,
        },
        { db },
      )
    : undefined
  const kept = sources
    .filter((row) => readable === undefined || readable.has(row.sourcePageId))
    .slice(0, opts.limit ?? BACKLINK_SOURCE_LIMIT)
  if (kept.length === 0) return []
  const firstAt = new Map<string, { sourceBlockId: string; occurrence: number }>()
  const ids = kept.map((row) => row.sourcePageId)
  for (const row of db
    .select({
      sourcePageId: workspacePageLinks.sourcePageId,
      sourceBlockId: workspacePageLinks.sourceBlockId,
      occurrence: workspacePageLinks.occurrence,
    })
    .from(workspacePageLinks)
    .where(
      and(
        eq(workspacePageLinks.targetPageId, pageId),
        inArray(workspacePageLinks.sourcePageId, ids),
      ),
    )
    .orderBy(asc(workspacePageLinks.sourcePageId), asc(workspacePageLinks.occurrence))
    .all()) {
    if (!firstAt.has(row.sourcePageId)) firstAt.set(row.sourcePageId, row)
  }
  return kept.map((row) => ({
    sourcePageId: row.sourcePageId,
    sourceBlockId: firstAt.get(row.sourcePageId)?.sourceBlockId ?? '',
    occurrence: firstAt.get(row.sourcePageId)?.occurrence ?? 0,
    title: row.title,
  }))
}
