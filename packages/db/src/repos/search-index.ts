/**
 * The search index over shared content (spec 09 COL-122). The rules live in
 * `@learning-hub/core/search`; this file writes the rows, keeps the state row, and never lets an
 * index failure fail the content write: it records the failure and leaves the rebuild path to pick
 * the rows up.
 */
import { and, asc, eq, notInArray } from 'drizzle-orm'
import { toPlainText, type Runs } from '@learning-hub/core/blocks/text'
import { normalizeSearchText } from '@learning-hub/core/sites'
import { readPageBlocks } from './blocks'
import { assertScopeHeld, scopeHeld } from './scope-guard'
import { attachmentTextByBlock } from './attachment-text'
import { listStoredPages } from './pages'
import { getDb, type LearningHubDB } from '../client'
import { pageSearchIndex, searchIndexState, sitePages } from '../schema'
import {
  INDEX_SCHEMA_VERSION,
  type FreshnessLine,
  freshnessLine,
  needsRebuild,
} from '@learning-hub/core/search/index-freshness'
import {
  REBUILD_CHUNK_SIZE,
  sameDump,
  rebuildProgress,
  type IndexDumpRow,
  type RebuildProgress,
} from '@learning-hub/core/search/rebuild'

const STATE_ID = 'search'

/** Compare two index dumps for equality; the rebuild-equality rule reads through this. */
export { sameDump }

export type IndexKind = 'block' | 'comment' | 'attachment'

export interface IndexEntry {
  blockId: string
  kind: IndexKind
  text: string
  /** Own content or shared content; defaults to shared, which is what a page block is (COL-120). */
  visibilityScope?: 'shared' | 'mine'
  /** A row in the trash is searched only when the toggle includes it. */
  trashed?: boolean
}

export interface IndexState {
  indexVersion: number
  lastIndexedAtMs: number | null
  lastContentChangeAtMs: number | null
  lastError: string | null
}

function readStateRow(db: LearningHubDB) {
  return db.select().from(searchIndexState).where(eq(searchIndexState.id, STATE_ID)).get()
}

function writeState(db: LearningHubDB, patch: Partial<typeof searchIndexState.$inferInsert>) {
  const existing = readStateRow(db)
  if (!existing) {
    db.insert(searchIndexState)
      .values({ id: STATE_ID, indexVersion: INDEX_SCHEMA_VERSION, ...patch })
      .run()
    return
  }
  db.update(searchIndexState).set(patch).where(eq(searchIndexState.id, STATE_ID)).run()
}

export function readIndexState(db: LearningHubDB = getDb()): IndexState {
  const row = readStateRow(db)
  return {
    indexVersion: row?.indexVersion ?? INDEX_SCHEMA_VERSION,
    lastIndexedAtMs: row?.lastIndexedAt ?? null,
    lastContentChangeAtMs: row?.lastContentChangeAt ?? null,
    lastError: row?.lastError ?? null,
  }
}

export function rebuildRequired(db: LearningHubDB = getDb()): boolean {
  const row = readStateRow(db)
  return needsRebuild(row?.indexVersion ?? null)
}

/**
 * Index one page's entries. A failure here never fails the caller's content write: the error is
 * recorded on the state row and the rebuild path covers the gap.
 */
export function indexPage(
  input: { pageId: string; workspaceId: string; entries: readonly IndexEntry[]; nowMs: number },
  db: LearningHubDB = getDb(),
): { ok: true; written: number } | { ok: false; error: string } {
  try {
    for (const entry of input.entries) {
      const row = {
        pageId: input.pageId,
        blockId: entry.blockId,
        workspaceId: input.workspaceId,
        kind: entry.kind,
        text: entry.text,
        updatedAt: input.nowMs,
        visibilityScope: entry.visibilityScope ?? 'shared',
        trashed: entry.trashed ?? false,
      }
      // The key is the page, the block and the kind - never the workspace - so a block id that
      // already sits in another workspace would move that index row here. Refuse, then hold the
      // update to the row's own workspace.
      assertScopeHeld(db, {
        table: pageSearchIndex,
        tableName: 'page_search_index',
        key: and(
          eq(pageSearchIndex.pageId, row.pageId),
          eq(pageSearchIndex.blockId, row.blockId),
          eq(pageSearchIndex.kind, row.kind),
        ),
        column: pageSearchIndex.workspaceId,
        expected: input.workspaceId,
      })
      db.insert(pageSearchIndex)
        .values(row)
        .onConflictDoUpdate({
          target: [pageSearchIndex.pageId, pageSearchIndex.blockId, pageSearchIndex.kind],
          set: row,
          setWhere: scopeHeld(pageSearchIndex.workspaceId, input.workspaceId),
        })
        .run()
    }
    writeState(db, {
      lastIndexedAt: input.nowMs,
      lastContentChangeAt: input.nowMs,
      lastError: null,
    })
    return { ok: true, written: input.entries.length }
  } catch (error) {
    writeState(db, { lastError: error instanceof Error ? error.message : 'index write failed' })
    return { ok: false, error: error instanceof Error ? error.message : 'index write failed' }
  }
}

/** Record that content changed without waiting for the index, so the freshness line can tell. */
export function noteContentChange(input: { nowMs: number }, db: LearningHubDB = getDb()): void {
  writeState(db, { lastContentChangeAt: input.nowMs })
}

/** A delete removes the content's index rows in the same operation, so nothing stale is findable. */
export function removePageFromIndex(input: { pageId: string }, db: LearningHubDB = getDb()): void {
  db.delete(pageSearchIndex).where(eq(pageSearchIndex.pageId, input.pageId)).run()
}

/**
 * The index as it stands, in a stable order, so two rebuilds can be compared.
 *
 * It takes no caller and filters on nothing: every workspace's indexed page text comes back, and
 * `page_search_index.workspace_id` is NOT NULL precisely so a reader can scope to one. A rebuild
 * comparison is an admin job and may be install-wide; a route that called this would answer with
 * other workspaces' page text, so a caller that is not the rebuild needs a workspace filter.
 *
 * NO CALL SITE YET. Only the tests call it; the rebuild comparison it is written for is not on main.
 */
export function dumpIndex(db: LearningHubDB = getDb()): IndexDumpRow[] {
  return db
    .select()
    .from(pageSearchIndex)
    .orderBy(asc(pageSearchIndex.pageId), asc(pageSearchIndex.blockId), asc(pageSearchIndex.kind))
    .all()
    .map((row) => ({
      pageId: row.pageId,
      blockId: row.blockId,
      kind: row.kind,
      text: row.text,
      updatedAt: row.updatedAt,
    }))
}

/** The freshness line the results show, or null when the index is close enough. */
export function indexFreshness(
  input: { nowMs: number },
  db: LearningHubDB = getDb(),
): FreshnessLine | null {
  const state = readIndexState(db)
  return freshnessLine({
    lastIndexedAtMs: state.lastIndexedAtMs,
    lastContentChangeAtMs: state.lastContentChangeAtMs,
    nowMs: input.nowMs,
  })
}

/** Mark the index as rebuilt at the current shape. */
export function markRebuilt(input: { nowMs: number }, db: LearningHubDB = getDb()): void {
  writeState(db, {
    indexVersion: INDEX_SCHEMA_VERSION,
    lastIndexedAt: input.nowMs,
    lastError: null,
  })
}

/** One page's indexed rows, for the delete and restore paths. */
export function readPageIndex(
  input: { pageId: string },
  db: LearningHubDB = getDb(),
): IndexDumpRow[] {
  return db
    .select()
    .from(pageSearchIndex)
    .where(eq(pageSearchIndex.pageId, input.pageId))
    .orderBy(asc(pageSearchIndex.blockId), asc(pageSearchIndex.kind))
    .all()
    .map((row) => ({
      pageId: row.pageId,
      blockId: row.blockId,
      kind: row.kind,
      text: row.text,
      updatedAt: row.updatedAt,
    }))
}

/**
 * The indexed rows in one workspace, which is what a workspace-scoped search reads.
 *
 * Matching runs through `normalizeSearchText`, the same normalizer the site search uses, on the
 * query and on the row text: an Arabic query typed without harakat finds a word written with them,
 * and there is one rule rather than a second copy that could drift from it.
 */
export function searchIndex(
  input: {
    workspaceId: string
    query: string
    /** all, shared or mine (COL-120). */
    scope?: 'all' | 'shared' | 'mine'
    /** The trash toggle: off by default, and the rows say so when on. */
    includeTrash?: boolean
    limit?: number
    /** Only these row kinds; omitted or empty means every kind. */
    kinds?: readonly IndexKind[]
    /** Only pages published on this site, for a search narrowed to one site. */
    siteId?: string
  },
  db: LearningHubDB = getDb(),
): IndexDumpRow[] {
  const needle = normalizeSearchText(input.query.trim())
  if (needle.length === 0) return []
  const scope = input.scope ?? 'all'
  const kinds = input.kinds !== undefined && input.kinds.length > 0 ? new Set(input.kinds) : null
  const sitePageIds =
    input.siteId === undefined
      ? null
      : new Set(
          db
            .select({ pageId: sitePages.pageId })
            .from(sitePages)
            .where(eq(sitePages.siteId, input.siteId))
            .all()
            .map((row) => row.pageId),
        )
  return db
    .select()
    .from(pageSearchIndex)
    .where(eq(pageSearchIndex.workspaceId, input.workspaceId))
    .all()
    .filter((row) => (scope === 'all' ? true : row.visibilityScope === scope))
    .filter((row) => (input.includeTrash ? true : !row.trashed))
    .filter((row) => (kinds === null ? true : kinds.has(row.kind)))
    .filter((row) => (sitePageIds === null ? true : sitePageIds.has(row.pageId)))
    .filter((row) => normalizeSearchText(row.text).includes(needle))
    .slice(0, Math.max(0, input.limit ?? 200))
    .map((row) => ({
      pageId: row.pageId,
      blockId: row.blockId,
      kind: row.kind,
      text: row.text,
      updatedAt: row.updatedAt,
    }))
}

/**
 * Move a page's rows between the scopes, or into and out of the trash. Deleting a page puts its rows
 * in the trash in the same operation as the delete; a restore clears the flag at restore time.
 */
export function setPageScope(
  input: { pageId: string; scope?: 'shared' | 'mine'; trashed?: boolean },
  db: LearningHubDB = getDb(),
): number {
  const patch: Partial<typeof pageSearchIndex.$inferInsert> = {}
  if (input.scope !== undefined) patch.visibilityScope = input.scope
  if (input.trashed !== undefined) patch.trashed = input.trashed
  if (Object.keys(patch).length === 0) return 0
  const result = db
    .update(pageSearchIndex)
    .set(patch)
    .where(eq(pageSearchIndex.pageId, input.pageId))
    .run()
  return Number(result.changes ?? 0)
}

/** The live pages of a workspace, in a stable order, which is what a rebuild walks. */
export function indexablePageIds(workspaceId: string, db: LearningHubDB = getDb()): string[] {
  return listStoredPages(workspaceId, false, db)
    .map((page) => page.id)
    .sort()
}

/**
 * Write one page's index rows from its stored blocks, dropping rows for blocks that are gone. This
 * is what the page write path calls after content lands, and what a trash restore calls so the
 * restored page is findable again at restore time.
 *
 * A block that embeds an attachment also gets an `attachment` row holding the text inside that
 * file (COL-120): the kind was already declared and the result labels already name it, but nothing
 * wrote one, so an attached handout was invisible to search. The row keeps the embedding block's
 * id, so opening the result lands on the place the file is shown.
 */
export function reindexPage(
  input: { pageId: string; workspaceId: string; nowMs: number },
  db: LearningHubDB = getDb(),
): { ok: true; written: number } | { ok: false; error: string } {
  const blocks = readPageBlocks(input.pageId, db).filter((block) => block.deletedAt === null)
  const entries: IndexEntry[] = blocks
    .map((block) => ({
      blockId: block.id,
      kind: 'block' as const,
      text: toPlainText(block.text as Runs),
    }))
    .filter((entry) => entry.text.trim().length > 0)
  const attached = attachmentTextByBlock({
    pageId: input.pageId,
    workspaceId: input.workspaceId,
    blocks,
    db,
  })
  for (const [blockId, text] of attached) entries.push({ blockId, kind: 'attachment', text })
  const result = indexPage({ ...input, entries }, db)
  if (!result.ok) return result
  const keep = entries.map((entry) => entry.blockId)
  db.delete(pageSearchIndex)
    .where(
      and(
        eq(pageSearchIndex.pageId, input.pageId),
        keep.length > 0 ? notInArray(pageSearchIndex.blockId, keep) : undefined,
      ),
    )
    .run()
  // A block that stays on the page can stop embedding its file, or the file can be deleted. Its
  // attachment row is not covered by the delete above, because the block id is still kept, so the
  // rows for files this page no longer carries go here.
  const attachedIds = [...attached.keys()]
  db.delete(pageSearchIndex)
    .where(
      and(
        eq(pageSearchIndex.pageId, input.pageId),
        eq(pageSearchIndex.kind, 'attachment'),
        attachedIds.length > 0 ? notInArray(pageSearchIndex.blockId, attachedIds) : undefined,
      ),
    )
    .run()
  return result
}

/** A trash restore re-indexes the restored page at restore time (COL-122 rule 8). */
export function reindexOnRestore(
  input: { pageId: string; workspaceId: string; nowMs: number },
  db: LearningHubDB = getDb(),
): { ok: true; written: number } | { ok: false; error: string } {
  setPageScope({ pageId: input.pageId, trashed: false }, db)
  return reindexPage(input, db)
}

/**
 * One chunk of a local rebuild (COL-122 rule 4): re-index `limit` pages from `offset`, and report
 * where the whole rebuild stands. The caller repeats until `percent` is 100.
 */
export function rebuildIndexChunk(
  input: { workspaceId: string; offset?: number; limit?: number; nowMs: number },
  db: LearningHubDB = getDb(),
): RebuildProgress {
  const total = indexablePageIds(input.workspaceId, db).length
  const offset = Math.max(0, input.offset ?? 0)
  const limit = Math.max(1, input.limit ?? REBUILD_CHUNK_SIZE)
  const pageIds = indexablePageIds(input.workspaceId, db).slice(offset, offset + limit)
  for (const pageId of pageIds) {
    reindexPage({ pageId, workspaceId: input.workspaceId, nowMs: input.nowMs }, db)
  }
  const progress = rebuildProgress({ done: offset + pageIds.length, total })
  if (progress.percent === 100) markRebuilt({ nowMs: input.nowMs }, db)
  return progress
}

/** How far a rebuild has got, judged by the pages that have rows in the index. */
export function rebuildProgressOf(
  input: { workspaceId: string },
  db: LearningHubDB = getDb(),
): RebuildProgress {
  const total = indexablePageIds(input.workspaceId, db).length
  const indexed = new Set(
    db
      .select({ pageId: pageSearchIndex.pageId })
      .from(pageSearchIndex)
      .where(eq(pageSearchIndex.workspaceId, input.workspaceId))
      .all()
      .map((row) => row.pageId),
  )
  return rebuildProgress({ done: Math.min(indexed.size, total), total })
}
