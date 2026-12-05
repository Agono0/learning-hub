/**
 * Link index storage (spec 05 KNW-240 to KNW-250). One row per link occurrence, plus one state
 * row per workspace with the body hash of each page for the incremental pass.
 */
import { and, asc, eq, inArray } from 'drizzle-orm'
import { INDEX_VERSION } from '@learning-hub/core/link-index/state'
import type { ResolvedKind } from '@learning-hub/core/link-index/resolve'
import {
  buildSummary,
  finishBuild,
  parsePageIndex,
  planBatches,
  recordPage,
  repairReport,
  rowKey,
  startBuild,
  type BuildProgress,
  type BuildSummary,
} from '@learning-hub/core/link-index/index'
import type { Page, PageAlias } from '@learning-hub/core/pages/index'
import { getDb, type LearningHubDB } from '../client'
import { readStoredPageBlocks } from './page-body'
import { linkIndexRows, linkIndexState, workspacePageAliases, workspacePages } from '../schema'

export interface LinkIndexRecord {
  id: string
  workspaceId: string
  pageId: string
  targetKind: 'page' | 'block' | 'heading' | 'alias' | 'card'
  targetId: string
  linkType: 'link' | 'embed' | 'mention'
  context: string
  displayText: string
  line: number
  contentHash: string
  /** Which step of the fixed resolution order matched; null on rows written before KNW-247. */
  resolvedKind?: ResolvedKind | null
  /** The text the person typed, so a rename can be explained without re-parsing the body. */
  typedTarget?: string | null
}

/** Replace every row of one page, so a rebuild of that page is atomic from the reader's view. */
export function replacePageLinkRows(
  input: {
    workspaceId: string
    pageId: string
    rows: readonly Omit<LinkIndexRecord, 'workspaceId' | 'pageId'>[]
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): number {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  db.delete(linkIndexRows)
    .where(
      and(eq(linkIndexRows.workspaceId, input.workspaceId), eq(linkIndexRows.pageId, input.pageId)),
    )
    .run()
  if (input.rows.length === 0) return 0
  db.insert(linkIndexRows)
    .values(
      input.rows.map((row) => ({
        id: row.id,
        workspaceId: input.workspaceId,
        pageId: input.pageId,
        targetKind: row.targetKind,
        targetId: row.targetId,
        linkType: row.linkType,
        context: row.context,
        displayText: row.displayText,
        line: row.line,
        contentHash: row.contentHash,
        resolvedKind: row.resolvedKind ?? null,
        typedTarget: row.typedTarget ?? null,
        createdAt: now,
      })),
    )
    .run()
  return input.rows.length
}

export function listPageLinkRows(
  input: { workspaceId: string; pageId: string },
  opts: { db?: LearningHubDB } = {},
): LinkIndexRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(linkIndexRows)
    .where(
      and(eq(linkIndexRows.workspaceId, input.workspaceId), eq(linkIndexRows.pageId, input.pageId)),
    )
    .orderBy(asc(linkIndexRows.line))
    .all()
    .map((row) => ({
      id: row.id,
      workspaceId: row.workspaceId,
      pageId: row.pageId,
      targetKind: row.targetKind,
      targetId: row.targetId,
      linkType: row.linkType,
      context: row.context,
      displayText: row.displayText,
      line: row.line,
      contentHash: row.contentHash,
      resolvedKind: row.resolvedKind ?? null,
      typedTarget: row.typedTarget ?? null,
    }))
}

/** Rows that point at a target, which is what a backlink list reads. A card surface passes kind "card" so a page id can never match a card id. */
export function listBacklinkRows(
  input: { workspaceId: string; targetId: string; kind?: LinkIndexRecord['targetKind'] },
  opts: { db?: LearningHubDB } = {},
): LinkIndexRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(linkIndexRows)
    .where(
      and(
        eq(linkIndexRows.workspaceId, input.workspaceId),
        eq(linkIndexRows.targetId, input.targetId),
        ...(input.kind ? [eq(linkIndexRows.targetKind, input.kind)] : []),
      ),
    )
    .orderBy(asc(linkIndexRows.pageId))
    .all()
    .map((row) => ({
      id: row.id,
      workspaceId: row.workspaceId,
      pageId: row.pageId,
      targetKind: row.targetKind,
      targetId: row.targetId,
      linkType: row.linkType,
      context: row.context,
      displayText: row.displayText,
      line: row.line,
      contentHash: row.contentHash,
      resolvedKind: row.resolvedKind ?? null,
      typedTarget: row.typedTarget ?? null,
    }))
}

export interface LinkIndexStateRecord {
  workspaceId: string
  builtAt: number | null
  lastRunAt: number | null
  contentHashes: Record<string, string>
  /** The index version the rows were built with, or null when it was never recorded. */
  indexVersion: number | null
}

export function getLinkIndexState(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): LinkIndexStateRecord {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(linkIndexState)
    .where(eq(linkIndexState.workspaceId, workspaceId))
    .all()[0]
  if (!row)
    return { workspaceId, builtAt: null, lastRunAt: null, contentHashes: {}, indexVersion: null }
  return {
    workspaceId: row.workspaceId,
    builtAt: row.builtAt,
    lastRunAt: row.lastRunAt,
    contentHashes: row.contentHashes,
    indexVersion: row.indexVersion ?? null,
  }
}

export function setLinkIndexState(
  input: {
    workspaceId: string
    builtAt?: number | null
    lastRunAt?: number | null
    contentHashes?: Record<string, string>
    indexVersion?: number | null
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): LinkIndexStateRecord {
  const db = opts.db ?? getDb()
  const current = getLinkIndexState(input.workspaceId, { db })
  const next: LinkIndexStateRecord = {
    workspaceId: input.workspaceId,
    builtAt: input.builtAt === undefined ? current.builtAt : input.builtAt,
    lastRunAt: input.lastRunAt === undefined ? current.lastRunAt : input.lastRunAt,
    contentHashes: input.contentHashes ?? current.contentHashes,
    indexVersion:
      input.indexVersion === undefined ? current.indexVersion : (input.indexVersion ?? null),
  }
  db.insert(linkIndexState)
    .values({
      workspaceId: next.workspaceId,
      builtAt: next.builtAt,
      lastRunAt: next.lastRunAt,
      contentHashes: next.contentHashes,
      indexVersion: next.indexVersion,
      updatedAt: opts.now ?? Date.now(),
    })
    .onConflictDoUpdate({
      target: linkIndexState.workspaceId,
      set: {
        builtAt: next.builtAt,
        lastRunAt: next.lastRunAt,
        contentHashes: next.contentHashes,
        indexVersion: next.indexVersion,
        updatedAt: opts.now ?? Date.now(),
      },
    })
    .run()
  return next
}

/** Prune rows of pages that are gone, in one statement. */
export function pruneLinkIndexRows(
  input: { workspaceId: string; keepPageIds: readonly string[] },
  opts: { db?: LearningHubDB } = {},
): number {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ id: linkIndexRows.id, pageId: linkIndexRows.pageId })
    .from(linkIndexRows)
    .where(eq(linkIndexRows.workspaceId, input.workspaceId))
    .all()
  const keep = new Set(input.keepPageIds)
  const doomed = rows.filter((row) => !keep.has(row.pageId)).map((row) => row.id)
  if (doomed.length === 0) return 0
  const result = db.delete(linkIndexRows).where(inArray(linkIndexRows.id, doomed)).run()
  return result.changes
}

export interface LinkIndexTotals {
  rows: number
  pages: number
}

/** How many link rows the workspace holds and how many pages they cover, for the diagnostics page. */
export function countLinkIndexRows(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): LinkIndexTotals {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ id: linkIndexRows.id })
    .from(linkIndexRows)
    .where(eq(linkIndexRows.workspaceId, workspaceId))
    .all()
  const pages = new Set(
    db
      .select({ pageId: linkIndexRows.pageId })
      .from(linkIndexRows)
      .where(eq(linkIndexRows.workspaceId, workspaceId))
      .all()
      .map((row) => row.pageId),
  )
  return { rows: rows.length, pages: pages.size }
}

export interface RebuildLinkIndexResult {
  progress: BuildProgress
  summary: BuildSummary
  /** Pages whose rows were replaced, in id order. */
  changed: string[]
  /** Links this rebuild made unresolved after they had resolved by alias, naming the alias. */
  repair: { key: string; params: Record<string, string> }[]
}

/** Every row of a workspace, newest last, for the diagnostics counts. */
export function listWorkspaceLinkRows(
  workspaceId: string,
  opts: { db?: LearningHubDB; limit?: number } = {},
): LinkIndexRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(linkIndexRows)
    .where(eq(linkIndexRows.workspaceId, workspaceId))
    .limit(opts.limit ?? 5000)
    .all()
    .map((row) => ({
      id: row.id,
      workspaceId: row.workspaceId,
      pageId: row.pageId,
      targetKind: row.targetKind,
      targetId: row.targetId,
      linkType: row.linkType,
      context: row.context,
      displayText: row.displayText,
      line: row.line,
      contentHash: row.contentHash,
      resolvedKind: row.resolvedKind ?? null,
      typedTarget: row.typedTarget ?? null,
    }))
}

/**
 * Rebuild the whole workspace index (spec 05 KNW-240): read every live page in id order in batches,
 * parse it into rows, replace that page's rows atomically and record its content hash. A page whose
 * hash has not changed is skipped, so a second pass over unchanged content reports zero changes and
 * writes nothing. This driver is synchronous per workspace; cancel and stall belong to the state
 * machine in `link-index/build.ts`, which a worker drives around the same steps.
 */
export function rebuildLinkIndex(input: {
  workspaceId: string
  buildId?: string
  /** Rebuild only these pages, which is what a repair of a localised corruption does (KNW-244). */
  pageIds?: readonly string[]
  db?: LearningHubDB
  now?: number
}): RebuildLinkIndexResult {
  const db = input.db ?? getDb()
  const now = input.now ?? Date.now()
  const pages = db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, input.workspaceId))
    .all()
    .filter((page) => page.deletedAt === null)
    .filter((page) => input.pageIds === undefined || input.pageIds.includes(page.id))
  const byId = new Map<string, Page>(pages.map((page) => [page.id, page]))
  const aliases: PageAlias[] = db
    .select()
    .from(workspacePageAliases)
    .where(eq(workspacePageAliases.workspaceId, input.workspaceId))
    .all()
  const state = getLinkIndexState(input.workspaceId, { db })
  const hashes = { ...state.contentHashes }
  let progress = startBuild({
    buildId: input.buildId ?? `build-${now}`,
    workspaceId: input.workspaceId,
    pagesTotal: pages.length,
    at: now,
  })
  const changed: string[] = []
  const repair: { key: string; params: Record<string, string> }[] = []
  for (const batch of planBatches(pages.map((page) => page.id))) {
    for (const pageId of batch) {
      const page = byId.get(pageId)
      if (!page) continue
      // One body reader: a page edited in the block editor keeps its body in the rows, and reading
      // the JSON copy here would index content the editor replaced (and drop the links it wrote).
      const blocks = readStoredPageBlocks(db, pageId)
      const parsed = parsePageIndex({
        workspaceId: input.workspaceId,
        pageId,
        blocks,
        pages: byId,
        aliases,
      })
      progress = recordPage(progress, parsed, hashes[pageId] ?? null, now)
      if (parsed.error) continue
      if (hashes[pageId] === parsed.contentHash) continue
      // The rows as they stand before this page is replaced, so a link that stops resolving can be
      // explained (an alias that was removed) instead of silently disappearing.
      const previous = listPageLinkRows({ workspaceId: input.workspaceId, pageId }, { db })
      replacePageLinkRows(
        {
          workspaceId: input.workspaceId,
          pageId,
          // The row key is the row's identity, so a reparse of the same link writes the same id.
          rows: parsed.rows.map((row) => ({
            ...row,
            id: rowKey({ ...row, workspaceId: input.workspaceId, pageId }),
          })),
        },
        { db, now },
      )
      repair.push(
        ...repairReport(
          previous.map((r) => ({
            id: r.id,
            resolvedKind: r.resolvedKind ?? null,
            typedTarget: r.typedTarget ?? null,
          })),
          parsed.rows.map((row) => ({
            id: rowKey({ ...row, workspaceId: input.workspaceId, pageId }),
            resolvedKind: row.resolvedKind ?? null,
            typedTarget: row.typedTarget ?? null,
          })),
        ),
      )
      hashes[pageId] = parsed.contentHash
      changed.push(pageId)
    }
  }
  if (progress.state === 'running') progress = finishBuild(progress, now)
  setLinkIndexState(
    {
      workspaceId: input.workspaceId,
      builtAt: now,
      lastRunAt: now,
      contentHashes: hashes,
      // The rows are now the shape this application version writes (KNW-243 rule 4).
      indexVersion: INDEX_VERSION,
    },
    { db, now },
  )
  return { progress, summary: buildSummary(progress), changed, repair }
}
