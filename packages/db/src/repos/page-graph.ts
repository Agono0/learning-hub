import { and, eq } from 'drizzle-orm'
import { serializeBlock, toPlainText, type Block } from '@learning-hub/core/blocks/index'
import {
  buildLinkGraph,
  findUnlinkedMentions,
  linkMentionInRuns,
  localGraph,
  pageNames,
  PageError,
  rewriteLinksForRename,
  type Page,
  type PageLink,
} from '@learning-hub/core/pages/index'
import type { StoredBlock } from '@learning-hub/core/history/index'
import { getDb, type LearningHubDB } from '../client'
import { workspacePages, workspacePageAliases, workspacePageBodies } from '../schema'
import { assertStoredWorkspace } from './workspaces'
import { invalidatePageBlocks, readPageBlocks } from './blocks'
import { recordPageBodySnapshot, snapshotProps } from './page-history'
import { rebuildWorkspacePageLinks, workspaceLinkRows } from './page-links'
import { withTransaction } from '../transaction'

function livePages(db: LearningHubDB, workspaceId: string): Page[] {
  assertStoredWorkspace(workspaceId, db)
  return db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
    .filter((p) => p.deletedAt === null)
}

function linkRows(db: LearningHubDB, workspaceId: string, pages: readonly Page[]): PageLink[] {
  const ids = new Set(pages.map((p) => p.id))
  if (ids.size === 0) return []
  return workspaceLinkRows(workspaceId, db)
    .filter((r) => ids.has(r.sourcePageId))
    .map((r) => ({
      sourcePageId: r.sourcePageId,
      sourceBlockId: r.sourceBlockId,
      occurrence: r.occurrence,
      targetPageId: r.targetPageId,
      targetBlockId: r.targetBlockId,
      kind: r.kind,
      rawTarget: r.rawTarget,
      targetHeading: r.targetHeading,
      embed: r.isEmbed,
    }))
}

/** The whole page link graph of a workspace (nodes, collapsed edges). */
export function storedLinkGraph(
  workspaceId: string,
  db: LearningHubDB = getDb(),
  /** When given, only these pages are nodes and only links between them are edges. */
  only?: ReadonlySet<string>,
) {
  const pages = livePages(db, workspaceId).filter((p) => only === undefined || only.has(p.id))
  return buildLinkGraph(pages, linkRows(db, workspaceId, pages), workspaceId)
}

/**
 * The link graph with the node facts the graph controls filter and group on (KNW-360/KNW-361):
 * kind, the stored times as ISO strings and the page properties join id, title and degree. Pages
 * carry no tags row, so `tags` is empty rather than invented.
 */
export function storedLinkGraphWithFacts(
  workspaceId: string,
  db: LearningHubDB = getDb(),
  /** When given, only these pages are nodes and only links between them are edges. */
  only?: ReadonlySet<string>,
) {
  const pages = livePages(db, workspaceId).filter((p) => only === undefined || only.has(p.id))
  const graph = buildLinkGraph(pages, linkRows(db, workspaceId, pages), workspaceId)
  const byId = new Map(pages.map((p) => [p.id, p]))
  return {
    ...graph,
    nodes: graph.nodes.map((n) => {
      const p = byId.get(n.id)
      return {
        ...n,
        kind: p?.kind ?? null,
        createdAt: p ? new Date(p.createdAt).toISOString() : null,
        updatedAt: p ? new Date(p.updatedAt).toISOString() : null,
        tags: [] as string[],
        properties: p?.properties ?? {},
      }
    }),
  }
}

/** The neighbourhood of one page, depth 1 to 5, links followed both ways. */
export function storedLocalGraph(
  pageId: string,
  workspaceId: string,
  depth = 1,
  db: LearningHubDB = getDb(),
) {
  return localGraph(storedLinkGraph(workspaceId, db), pageId, depth)
}

/** Links written in one page, resolved or not, for the outgoing links panel. */
export function storedOutgoingLinks(
  pageId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
) {
  const pages = livePages(db, workspaceId)
  const titles = new Map(pages.map((p) => [p.id, p.title]))
  if (!titles.has(pageId)) return []
  return linkRows(db, workspaceId, pages)
    .filter((l) => l.sourcePageId === pageId)
    .map((l) => ({
      sourceBlockId: l.sourceBlockId,
      occurrence: l.occurrence,
      rawTarget: l.rawTarget,
      kind: l.kind,
      embed: l.embed,
      targetHeading: l.targetHeading,
      targetPageId: l.targetPageId,
      targetTitle: l.targetPageId ? (titles.get(l.targetPageId) ?? null) : null,
      targetBlockId: l.targetBlockId,
      resolved: l.targetPageId !== null,
    }))
}

/** Text in other pages that names this page by title or alias without linking to it. */
export function storedUnlinkedMentions(
  pageId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
) {
  const pages = livePages(db, workspaceId)
  const target = pages.find((p) => p.id === pageId)
  if (!target) return []
  const aliases = db
    .select()
    .from(workspacePageAliases)
    .where(
      and(
        eq(workspacePageAliases.workspaceId, workspaceId),
        eq(workspacePageAliases.pageId, pageId),
      ),
    )
    .all()
    .filter((a) => a.legacyNoteId === null)
    .map((a) => a.alias)
  const blocks: Block[] = pages.flatMap((p) => (p.id === pageId ? [] : readPageBlocks(p.id, db)))
  const titles = new Map(pages.map((p) => [p.id, p.title]))
  const byId = new Map(blocks.map((b) => [b.id, b]))
  return findUnlinkedMentions(blocks, pageId, pageNames(target.title, aliases)).map((m) => {
    const text = toPlainText(byId.get(m.blockId)?.text ?? [])
    return {
      ...m,
      pageTitle: titles.get(m.pageId) ?? '',
      snippet: text.slice(Math.max(0, m.index - 40), m.index + m.match.length + 40),
    }
  })
}

/**
 * Follow a page rename: every link written by the old title (or an alias) in the
 * workspace now names the new title. Same transaction as the rename; each page
 * whose text changed gets its own history version.
 */
export function renameLinksInWorkspace(
  handle: LearningHubDB,
  workspaceId: string,
  pageId: string,
  oldTitle: string,
  newTitle: string,
  now: number,
): { pages: number; links: number } {
  const aliases = handle
    .select()
    .from(workspacePageAliases)
    .where(
      and(
        eq(workspacePageAliases.workspaceId, workspaceId),
        eq(workspacePageAliases.pageId, pageId),
      ),
    )
    .all()
    .filter((a) => a.legacyNoteId === null)
    .map((a) => a.alias)
  const pages = handle
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
    .filter((p) => p.deletedAt === null)
  // Only links that resolved to this page by its OLD title move: another page with the same title keeps its own links.
  const sameTitle = pages.filter((p) => p.id !== pageId && p.title === oldTitle).length
  if (sameTitle > 0 || oldTitle === newTitle) return { pages: 0, links: 0 }
  let changedPages = 0
  let links = 0
  for (const page of pages) {
    const previous = readPageBlocks(page.id, handle)
    const result = rewriteLinksForRename(previous, [oldTitle, ...aliases], newTitle, now)
    if (!result.changed.length) continue
    const blocks = result.blocks.map(serializeBlock)
    handle
      .insert(workspacePageBodies)
      .values({ pageId: page.id, blocks, updatedAt: now })
      .onConflictDoUpdate({ target: workspacePageBodies.pageId, set: { blocks, updatedAt: now } })
      .run()
    invalidatePageBlocks(handle, page.id)
    recordPageBodySnapshot(handle, {
      pageId: page.id,
      previous: previous.map(serializeBlock) as StoredBlock[],
      previousProps: snapshotProps(page),
      blocks: blocks as StoredBlock[],
      props: snapshotProps(page),
      now,
    })
    changedPages++
    links += result.links
  }
  return { pages: changedPages, links }
}

/**
 * "Link it" on an unlinked mention: the text at `index` in block `blockId` of another page becomes a
 * link to `pageId`. One transaction, its own history version on the source page, and the link
 * index follows. A locked or imported page, or a block whose text moved since the mention was
 * listed, throws and changes nothing.
 */
/** One mention to link, as the list showed it: the block, the offset and the text. */
export interface MentionLinkItem {
  blockId: string
  index: number
  match: string
}

export type MentionLinkSkip = 'stale' | 'locked' | 'read_only_snapshot'

export interface MentionLinkBulkResult {
  pageId: string
  /** Mentions that became links just now. */
  linked: number
  /** Mentions left alone, with the reason, so the caller can say why (KNW-311 rule 7). */
  skipped: { blockId: string; index: number; reason: MentionLinkSkip }[]
  /** Source pages written, each with its own history version. */
  sourcePages: string[]
}

/**
 * "Link all": every listed mention of `pageId` becomes a link in one transaction, so a person
 * confirms once and undoes once (spec 05 KNW-311 rule 2). One mention that moved or sits on a page
 * that cannot be written is skipped and reported, never a reason to drop the rest. Each source page
 * gets one history version, not one per mention, and the link index is rebuilt once at the end.
 */
export function linkStoredMentions(
  workspaceId: string,
  pageId: string,
  items: readonly MentionLinkItem[],
  db: LearningHubDB = getDb(),
): MentionLinkBulkResult {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const pages = livePages(handle, workspaceId)
    const target = pages.find((p) => p.id === pageId)
    if (!target) throw new PageError('not_found', 'Page not found')
    const imported = new Set(
      handle
        .select()
        .from(workspacePageAliases)
        .where(eq(workspacePageAliases.workspaceId, workspaceId))
        .all()
        .filter((a) => a.legacyNoteId !== null)
        .map((a) => a.pageId),
    )
    const bySource = new Map<string, { page: (typeof pages)[number]; blocks: Block[] }>()
    const skipped: MentionLinkBulkResult['skipped'] = []
    let linked = 0
    const now = Date.now()
    for (const item of items) {
      const hit = pages
        .filter((p) => p.id !== pageId)
        .flatMap((p) => {
          const cached = bySource.get(p.id)
          const blocks = cached ? cached.blocks : readPageBlocks(p.id, handle)
          if (!cached) bySource.set(p.id, { page: p, blocks })
          return blocks
            .filter((b) => b.id === item.blockId && b.deletedAt === null)
            .map((b) => ({ page: p, block: b }))
        })[0]
      if (!hit) {
        skipped.push({ blockId: item.blockId, index: item.index, reason: 'stale' })
        continue
      }
      if (hit.page.locked) {
        skipped.push({ blockId: item.blockId, index: item.index, reason: 'locked' })
        continue
      }
      if (imported.has(hit.page.id)) {
        skipped.push({ blockId: item.blockId, index: item.index, reason: 'read_only_snapshot' })
        continue
      }
      const text = linkMentionInRuns(hit.block.text, item.index, item.match, {
        pageId,
        title: target.title,
      })
      if (!text) {
        skipped.push({ blockId: item.blockId, index: item.index, reason: 'stale' })
        continue
      }
      const entry = bySource.get(hit.page.id)
      if (entry) {
        entry.blocks = entry.blocks.map((b) =>
          b.id === hit.block.id ? { ...b, text, updatedAt: now } : b,
        )
      }
      linked++
    }
    const written: string[] = []
    for (const [sourcePageId, entry] of bySource) {
      if (!entry.blocks.some((b) => b.updatedAt === now)) continue
      const previous = readPageBlocks(sourcePageId, handle)
      const blocks = entry.blocks.map(serializeBlock)
      handle
        .insert(workspacePageBodies)
        .values({ pageId: sourcePageId, blocks, updatedAt: now })
        .onConflictDoUpdate({
          target: workspacePageBodies.pageId,
          set: { blocks, updatedAt: now },
        })
        .run()
      invalidatePageBlocks(handle, sourcePageId)
      recordPageBodySnapshot(handle, {
        pageId: sourcePageId,
        previous: previous.map(serializeBlock) as StoredBlock[],
        previousProps: snapshotProps(entry.page),
        blocks: blocks as StoredBlock[],
        props: snapshotProps(entry.page),
        now,
      })
      written.push(sourcePageId)
    }
    if (written.length) rebuildWorkspacePageLinks(handle, workspaceId)
    return { pageId, linked, skipped, sourcePages: written }
  }, db)
}

export function linkStoredMention(
  workspaceId: string,
  pageId: string,
  input: { blockId: string; index: number; match: string },
  db: LearningHubDB = getDb(),
): { pageId: string } {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const pages = livePages(handle, workspaceId)
    const target = pages.find((p) => p.id === pageId)
    if (!target) throw new PageError('not_found', 'Page not found')
    const hit = pages
      .filter((p) => p.id !== pageId)
      .flatMap((p) => readPageBlocks(p.id, handle).map((b) => ({ page: p, block: b })))
      .find((x) => x.block.id === input.blockId && x.block.deletedAt === null)
    if (!hit) throw new PageError('stale_mention', 'That text has changed; reload the mentions')
    if (hit.page.locked)
      throw new PageError('locked', 'Page or an ancestor is locked or unavailable')
    const imported = handle
      .select()
      .from(workspacePageAliases)
      .where(
        and(
          eq(workspacePageAliases.workspaceId, workspaceId),
          eq(workspacePageAliases.pageId, hit.page.id),
        ),
      )
      .all()
      .some((a) => a.legacyNoteId !== null)
    if (imported) throw new PageError('read_only_snapshot', 'Imported note snapshots are read-only')
    const text = linkMentionInRuns(hit.block.text, input.index, input.match, {
      pageId,
      title: target.title,
    })
    if (!text) throw new PageError('stale_mention', 'That text has changed; reload the mentions')
    const now = Date.now()
    const previous = readPageBlocks(hit.page.id, handle)
    const blocks = previous
      .map((b) => (b.id === hit.block.id ? { ...b, text, updatedAt: now } : b))
      .map(serializeBlock)
    handle
      .insert(workspacePageBodies)
      .values({ pageId: hit.page.id, blocks, updatedAt: now })
      .onConflictDoUpdate({
        target: workspacePageBodies.pageId,
        set: { blocks, updatedAt: now },
      })
      .run()
    invalidatePageBlocks(handle, hit.page.id)
    recordPageBodySnapshot(handle, {
      pageId: hit.page.id,
      previous: previous.map(serializeBlock) as StoredBlock[],
      previousProps: snapshotProps(hit.page),
      blocks: blocks as StoredBlock[],
      props: snapshotProps(hit.page),
      now,
    })
    rebuildWorkspacePageLinks(handle, workspaceId)
    return { pageId: hit.page.id }
  }, db)
}
