/**
 * Ambiguous link storage (spec 05 KNW-247): list the title links two live pages answer to, and bind
 * one to the page the author picks. Binding is one transaction, its own history version on the source
 * page, and the link index follows. A locked page, an imported snapshot or a block that changed since
 * the list was loaded changes nothing.
 */
import { and, eq } from 'drizzle-orm'
import { serializeBlock } from '@learning-hub/core/blocks/index'
import {
  bindAmbiguousLink,
  findAmbiguousLinks,
  type AmbiguousLink,
} from '@learning-hub/core/links/ambiguous'
import { PageError, type Page } from '@learning-hub/core/pages/index'
import type { StoredBlock } from '@learning-hub/core/history/index'
import { getDb, type LearningHubDB } from '../client'
import { workspacePageAliases, workspacePageBodies, workspacePages } from '../schema'
import { assertStoredWorkspace } from './workspaces'
import { invalidatePageBlocks, readPageBlocks } from './blocks'
import { recordPageBodySnapshot, snapshotProps } from './page-history'
import { rebuildWorkspacePageLinks } from './page-links'
import { withTransaction } from '../transaction'
import { readablePageIds } from './page-access'

function livePages(db: LearningHubDB, workspaceId: string): Page[] {
  assertStoredWorkspace(workspaceId, db)
  return db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
    .filter((p) => p.deletedAt === null)
}

export interface AmbiguousLinkRow extends AmbiguousLink {
  sourceTitle: string
}

/**
 * Ambiguous links in the workspace, or only those written in `pageId`.
 *
 * A row carries the title of the page the link is written in and the titles of the pages it could
 * mean, so both sides are disclosure. When a reader is named, the pages that reader cannot open are
 * dropped before the list is built - the rule `readableBacklinkSources` applies to a backlink's
 * sources. That covers the workspace-wide list too, which names no page to check.
 */
export function storedAmbiguousLinks(
  workspaceId: string,
  opts: { pageId?: string; db?: LearningHubDB; readerId?: string } = {},
): AmbiguousLinkRow[] {
  const db = opts.db ?? getDb()
  const live = livePages(db, workspaceId)
  const readable = opts.readerId
    ? readablePageIds(
        { workspaceId, pageIds: live.map((p) => p.id), principalId: opts.readerId },
        { db },
      )
    : null
  const pages = readable === null ? live : live.filter((p) => readable.has(p.id))
  if (opts.pageId && !pages.some((p) => p.id === opts.pageId)) {
    throw new PageError('not_found', 'Page not found')
  }
  const aliases = db
    .select()
    .from(workspacePageAliases)
    .where(eq(workspacePageAliases.workspaceId, workspaceId))
    .all()
    .map((a) => ({ pageId: a.pageId, alias: a.alias }))
  const titles = new Map(pages.map((p) => [p.id, p.title]))
  const sources = pages.filter((p) => !opts.pageId || p.id === opts.pageId)
  const blocks = sources.flatMap((p) => readPageBlocks(p.id, db))
  return findAmbiguousLinks(
    blocks,
    pages.map((p) => ({ id: p.id, title: p.title, deletedAt: p.deletedAt })),
    aliases,
  ).map((link) => ({ ...link, sourceTitle: titles.get(link.sourcePageId) ?? '' }))
}

/**
 * Bind the link at `runIndex` of `blockId` to `targetPageId`. The target must be one of the
 * candidates that made the link ambiguous, so a request cannot point a link at an unrelated page.
 */
export function bindStoredAmbiguousLink(
  workspaceId: string,
  input: {
    sourcePageId: string
    blockId: string
    runIndex: number
    title: string
    targetPageId: string
  },
  db: LearningHubDB = getDb(),
): { sourcePageId: string } {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const pages = livePages(handle, workspaceId)
    const source = pages.find((p) => p.id === input.sourcePageId)
    if (!source) throw new PageError('not_found', 'Page not found')
    if (source.locked) throw new PageError('locked', 'Page or an ancestor is locked or unavailable')
    const imported = handle
      .select()
      .from(workspacePageAliases)
      .where(
        and(
          eq(workspacePageAliases.workspaceId, workspaceId),
          eq(workspacePageAliases.pageId, source.id),
        ),
      )
      .all()
      .some((a) => a.legacyNoteId !== null)
    if (imported) throw new PageError('read_only_snapshot', 'Imported note snapshots are read-only')
    const previous = readPageBlocks(source.id, handle)
    const block = previous.find((b) => b.id === input.blockId && b.deletedAt === null)
    if (!block) throw new PageError('stale_link', 'That link has changed; reload the list')
    const listed = storedAmbiguousLinks(workspaceId, { pageId: source.id, db: handle }).find(
      (l) => l.blockId === input.blockId && l.runIndex === input.runIndex,
    )
    if (!listed) throw new PageError('stale_link', 'That link has changed; reload the list')
    if (!listed.candidates.some((c) => c.pageId === input.targetPageId)) {
      throw new PageError('bad_target', 'That page is not one of the pages the link could mean')
    }
    const text = bindAmbiguousLink(block.text, input.runIndex, input.title, input.targetPageId)
    if (!text) throw new PageError('stale_link', 'That link has changed; reload the list')
    const now = Date.now()
    const blocks = previous
      .map((b) => (b.id === block.id ? { ...b, text, updatedAt: now } : b))
      .map(serializeBlock)
    handle
      .insert(workspacePageBodies)
      .values({ pageId: source.id, blocks, updatedAt: now })
      .onConflictDoUpdate({ target: workspacePageBodies.pageId, set: { blocks, updatedAt: now } })
      .run()
    invalidatePageBlocks(handle, source.id)
    recordPageBodySnapshot(handle, {
      pageId: source.id,
      previous: previous.map(serializeBlock) as StoredBlock[],
      previousProps: snapshotProps(source),
      blocks: blocks as StoredBlock[],
      props: snapshotProps(source),
      now,
    })
    rebuildWorkspacePageLinks(handle, workspaceId)
    return { sourcePageId: source.id }
  }, db)
}
