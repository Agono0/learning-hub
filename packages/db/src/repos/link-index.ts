/**
 * Link index storage (spec 05 KNW-240 to KNW-250). One row per link occurrence, plus one state
 * row per workspace with the body hash of each page for the incremental pass.
 */
import { and, asc, eq, inArray } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'
import { linkIndexRows, linkIndexState } from '../schema'

export interface LinkIndexRecord {
  id: string
  workspaceId: string
  pageId: string
  targetKind: 'page' | 'block' | 'heading' | 'alias'
  targetId: string
  linkType: 'link' | 'embed' | 'mention'
  context: string
  displayText: string
  line: number
  contentHash: string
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
    }))
}

/** Rows that point at a target, which is what a backlink list reads. */
export function listBacklinkRows(
  input: { workspaceId: string; targetId: string },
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
    }))
}

export interface LinkIndexStateRecord {
  workspaceId: string
  builtAt: number | null
  lastRunAt: number | null
  contentHashes: Record<string, string>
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
  if (!row) return { workspaceId, builtAt: null, lastRunAt: null, contentHashes: {} }
  return {
    workspaceId: row.workspaceId,
    builtAt: row.builtAt,
    lastRunAt: row.lastRunAt,
    contentHashes: row.contentHashes,
  }
}

export function setLinkIndexState(
  input: {
    workspaceId: string
    builtAt?: number | null
    lastRunAt?: number | null
    contentHashes?: Record<string, string>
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
  }
  db.insert(linkIndexState)
    .values({
      workspaceId: next.workspaceId,
      builtAt: next.builtAt,
      lastRunAt: next.lastRunAt,
      contentHashes: next.contentHashes,
      updatedAt: opts.now ?? Date.now(),
    })
    .onConflictDoUpdate({
      target: linkIndexState.workspaceId,
      set: {
        builtAt: next.builtAt,
        lastRunAt: next.lastRunAt,
        contentHashes: next.contentHashes,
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
