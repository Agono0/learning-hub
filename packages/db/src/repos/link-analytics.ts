/**
 * Link analytics storage (spec 05 KNW-160, KNW-161, KNW-310, KNW-311): reads the link index and the
 * page projection and hands pure inputs to `knowledge-graph/link-stats`, `link-query` and
 * `links/unlinked-scan`. The one write path besides the cache is `ignoreMention`.
 */
import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { toPlainText } from '@learning-hub/core/blocks/index'
import {
  computeLinkHealth,
  computePageLinkStats,
  computeVaultLinkStats,
  pageBacklinks,
  type BacklinkPage,
  type LinkHealthReport,
  type PageLinkStats,
  type StatLink,
  type StatPage,
  type VaultLinkStats,
} from '@learning-hub/core/knowledge-graph/link-stats'
import { computeLinkCounts, type LinkCounts } from '@learning-hub/core/knowledge/counts'
import {
  commonNeighbours,
  runLinkQuery,
  type LinkQuery,
  type LinkQueryResult,
  type QueryEdge,
} from '@learning-hub/core/knowledge-graph/link-query'
import {
  foldName,
  scanUnlinkedMentions,
  type MentionFinding,
  type MentionIgnore,
} from '@learning-hub/core/links/unlinked-scan'
import { getDb, type LearningHubDB } from '../client'
import { readablePageIds } from './page-access'
import {
  linkIndexRows,
  linkIndexState,
  linkStatsCache,
  mentionIgnores,
  workspacePageAliases,
  workspacePages,
} from '../schema'
import { assertStoredWorkspace } from './workspaces'
import { readPageBlocks } from './blocks'
import { rebuildLinkIndex } from './link-index'

export class LinkAnalyticsError extends Error {
  readonly problem: 'not-found' | 'bad-scope'
  constructor(problem: LinkAnalyticsError['problem'], message: string) {
    super(message)
    this.problem = problem
  }
}

interface Inputs {
  pages: StatPage[]
  links: StatLink[]
  builtAt: number | null
}

/** Pages (live and trashed) and one StatLink per index row; builds the index when it never ran. */
function loadInputs(db: LearningHubDB, workspaceId: string): Inputs {
  assertStoredWorkspace(workspaceId, db)
  const state = db
    .select()
    .from(linkIndexState)
    .where(eq(linkIndexState.workspaceId, workspaceId))
    .all()[0]
  if (!state || state.builtAt === null) rebuildLinkIndex({ workspaceId, db })
  const pages: StatPage[] = db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
    .map((p) => ({ id: p.id, title: p.title, parentId: p.parentId, deletedAt: p.deletedAt }))
  const known = new Set(pages.map((p) => p.id))
  const links: StatLink[] = db
    .select()
    .from(linkIndexRows)
    .where(eq(linkIndexRows.workspaceId, workspaceId))
    .all()
    .map((row) => ({
      sourcePageId: row.pageId,
      targetPageId: known.has(row.targetId) ? row.targetId : '',
      linkType: row.linkType,
      context: row.context,
      unresolved: row.resolvedKind === 'none' || !known.has(row.targetId),
    }))
  const builtAt =
    db.select().from(linkIndexState).where(eq(linkIndexState.workspaceId, workspaceId)).all()[0]
      ?.builtAt ?? null
  return { pages, links, builtAt }
}

function requireLivePage(inputs: Inputs, pageId: string): StatPage {
  const page = inputs.pages.find((p) => p.id === pageId)
  if (!page || page.deletedAt !== null) throw new LinkAnalyticsError('not-found', 'Page not found')
  return page
}

export function storedPageLinkStats(
  pageId: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): PageLinkStats {
  const inputs = loadInputs(db, workspaceId)
  requireLivePage(inputs, pageId)
  return computePageLinkStats(pageId, inputs.pages, inputs.links)
}

export interface VaultStatsResult {
  stats: VaultLinkStats
  computedAt: number
  /** True when the link index was written after this report was computed (rule 5). */
  stale: boolean
  fromCache: boolean
}

/**
 * The vault report with its time. `refresh` recomputes and replaces the cache; otherwise the cache
 * is returned, marked stale when the index was written after it.
 */
export function storedVaultLinkStats(
  workspaceId: string,
  opts: { db?: LearningHubDB; refresh?: boolean; now?: number } = {},
): VaultStatsResult {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const inputs = loadInputs(db, workspaceId)
  const cached = db
    .select()
    .from(linkStatsCache)
    .where(eq(linkStatsCache.workspaceId, workspaceId))
    .all()[0]
  if (cached && !opts.refresh) {
    const stale = (inputs.builtAt ?? 0) > cached.computedAt
    try {
      return {
        stats: JSON.parse(cached.payload) as VaultLinkStats,
        computedAt: cached.computedAt,
        stale,
        fromCache: true,
      }
    } catch {
      // A damaged cache row is recomputed below, never an error.
    }
  }
  const stats = computeVaultLinkStats(inputs.pages, inputs.links)
  db.insert(linkStatsCache)
    .values({
      workspaceId,
      payload: JSON.stringify(stats),
      indexBuiltAt: inputs.builtAt,
      computedAt: now,
    })
    .onConflictDoUpdate({
      target: linkStatsCache.workspaceId,
      set: { payload: JSON.stringify(stats), indexBuiltAt: inputs.builtAt, computedAt: now },
    })
    .run()
  return { stats, computedAt: now, stale: false, fromCache: false }
}

export function storedBacklinkPage(
  pageId: string,
  workspaceId: string,
  opts: {
    db?: LearningHubDB
    limit?: number
    cursor?: string | null
    /**
     * The reader (spec 11 PRM-037 rule 1). When given, every source page is checked against its
     * effective role and the ones the reader cannot open are dropped before grouping, so a
     * backlink can never reveal a title or an id the reader was not meant to see.
     */
    readerId?: string
    nowMs?: number
  } = {},
): BacklinkPage {
  const db = opts.db ?? getDb()
  const inputs = loadInputs(db, workspaceId)
  requireLivePage(inputs, pageId)
  const visibleSourceIds = opts.readerId
    ? readableBacklinkSources(pageId, workspaceId, opts.readerId, inputs, { db, nowMs: opts.nowMs })
    : undefined
  return pageBacklinks(pageId, inputs.pages, inputs.links, {
    limit: opts.limit,
    cursor: opts.cursor,
    visibleSourceIds,
  })
}

/**
 * The source pages of a page's backlinks that the reader may open. The grant check itself lives in
 * `readablePageIds`, the one reading of the grant table for a list of pages, so this route and the
 * page panel cannot disagree about which source a reader is allowed to be shown.
 */
function readableBacklinkSources(
  pageId: string,
  workspaceId: string,
  readerId: string,
  inputs: Inputs,
  opts: { db: LearningHubDB; nowMs?: number },
): Set<string> {
  const sources = new Set(
    inputs.links
      .filter((link) => !link.unresolved && link.targetPageId === pageId)
      .map((link) => link.sourcePageId),
  )
  return readablePageIds(
    { workspaceId, pageIds: [...sources], principalId: readerId, nowMs: opts.nowMs },
    { db: opts.db },
  )
}

export function storedLinkHealth(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): LinkHealthReport {
  const inputs = loadInputs(db, workspaceId)
  return computeLinkHealth(inputs.pages, inputs.links)
}

function queryEdges(inputs: Inputs): { ids: string[]; edges: QueryEdge[] } {
  const live = new Set(inputs.pages.filter((p) => p.deletedAt === null).map((p) => p.id))
  const edges: QueryEdge[] = inputs.links
    .filter((l) => !l.unresolved && live.has(l.sourcePageId) && live.has(l.targetPageId))
    .map((l) => ({ from: l.sourcePageId, to: l.targetPageId, type: l.linkType }))
  return { ids: [...live], edges }
}

export interface TitledQueryResult extends LinkQueryResult {
  titles: Record<string, string>
}

/**
 * A graph query from one page: the pages within `depth` links, in a direction, with path counts.
 *
 * A node is a page id and a title, so an answer names pages the caller may not open. When a reader
 * is named, the nodes that reader cannot open are dropped before the titles are built. The walk
 * itself still runs over the whole workspace, so a distance that passes through a page the reader
 * cannot open is still the true distance; what changes is that no title crosses the boundary.
 */
export function storedLinkQuery(
  workspaceId: string,
  query: LinkQuery,
  opts: { db?: LearningHubDB; readerId?: string } = {},
): TitledQueryResult {
  const db = opts.db ?? getDb()
  const inputs = loadInputs(db, workspaceId)
  const { ids, edges } = queryEdges(inputs)
  const result = runLinkQuery(ids, edges, query)
  const readable = opts.readerId
    ? readablePageIds(
        {
          workspaceId,
          pageIds: result.nodes.map((n) => n.pageId),
          principalId: opts.readerId,
        },
        { db },
      )
    : null
  const nodes =
    readable === null ? result.nodes : result.nodes.filter((n) => readable.has(n.pageId))
  const titles = new Map(inputs.pages.map((p) => [p.id, p.title]))
  return {
    ...result,
    nodes,
    titles: Object.fromEntries(nodes.map((n) => [n.pageId, titles.get(n.pageId) ?? ''])),
  }
}

export function storedCommonNeighbours(
  workspaceId: string,
  a: string,
  b: string,
  db: LearningHubDB = getDb(),
): { pageId: string; title: string }[] {
  const inputs = loadInputs(db, workspaceId)
  const { ids, edges } = queryEdges(inputs)
  if (!ids.includes(a) || !ids.includes(b))
    throw new LinkAnalyticsError('not-found', 'Page not found')
  const titles = new Map(inputs.pages.map((p) => [p.id, p.title]))
  return commonNeighbours(edges, a, b).map((pageId) => ({
    pageId,
    title: titles.get(pageId) ?? '',
  }))
}

export function listMentionIgnores(
  workspaceId: string,
  sourcePageId: string,
  db: LearningHubDB = getDb(),
): MentionIgnore[] {
  return db
    .select()
    .from(mentionIgnores)
    .where(
      and(
        eq(mentionIgnores.workspaceId, workspaceId),
        eq(mentionIgnores.sourcePageId, sourcePageId),
      ),
    )
    .all()
    .map((r) => ({
      sourcePageId: r.sourcePageId,
      targetPageId: r.targetPageId,
      scope: r.scope,
      matchText: r.matchText,
    }))
}

export interface StoredFinding extends MentionFinding {
  snippet: string
}

export interface MentionScanResult {
  pageId: string
  findings: StoredFinding[]
  more: Record<string, number>
  ignored: number
}

/** Plain text in `pageId` that names other pages without linking them (KNW-310). */
export function scanPageMentions(
  workspaceId: string,
  pageId: string,
  db: LearningHubDB = getDb(),
): MentionScanResult {
  assertStoredWorkspace(workspaceId, db)
  const pages = db
    .select()
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
    .filter((p) => p.deletedAt === null)
  if (!pages.some((p) => p.id === pageId))
    throw new LinkAnalyticsError('not-found', 'Page not found')
  const aliases = db
    .select()
    .from(workspacePageAliases)
    .where(eq(workspacePageAliases.workspaceId, workspaceId))
    .all()
    .filter((a) => a.legacyNoteId === null)
  const byPage = new Map<string, string[]>()
  for (const a of aliases) byPage.set(a.pageId, [...(byPage.get(a.pageId) ?? []), a.alias])
  const blocks = readPageBlocks(pageId, db)
  const result = scanUnlinkedMentions(
    pages.map((p) => ({ id: p.id, title: p.title, aliases: byPage.get(p.id) ?? [] })),
    blocks,
    listMentionIgnores(workspaceId, pageId, db),
  )
  const text = new Map(blocks.map((b) => [b.id, toPlainText(b.text)]))
  return {
    pageId,
    findings: result.findings.map((f) => {
      const t = text.get(f.blockId) ?? ''
      return { ...f, snippet: t.slice(Math.max(0, f.index - 40), f.index + f.match.length + 40) }
    }),
    more: result.more,
    ignored: result.ignored,
  }
}

/** Remember an ignore (KNW-311 rules 4 and 5). Idempotent: the same ignore twice is one row. */
export function ignoreMention(
  input: {
    workspaceId: string
    sourcePageId: string
    targetPageId: string
    scope: 'match' | 'target'
    matchText?: string
    actorId: string
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): { created: boolean } {
  const db = opts.db ?? getDb()
  assertStoredWorkspace(input.workspaceId, db)
  const live = new Set(
    db
      .select()
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, input.workspaceId))
      .all()
      .filter((p) => p.deletedAt === null)
      .map((p) => p.id),
  )
  if (!live.has(input.sourcePageId) || !live.has(input.targetPageId)) {
    throw new LinkAnalyticsError('not-found', 'Page not found')
  }
  const matchText = input.scope === 'match' ? foldName(input.matchText ?? '') : ''
  if (input.scope === 'match' && !matchText) {
    throw new LinkAnalyticsError('bad-scope', 'A match ignore needs the matched text')
  }
  const result = db
    .insert(mentionIgnores)
    .values({
      id: randomUUID(),
      workspaceId: input.workspaceId,
      sourcePageId: input.sourcePageId,
      targetPageId: input.targetPageId,
      scope: input.scope,
      matchText,
      createdBy: input.actorId,
      createdAt: opts.now ?? Date.now(),
    })
    .onConflictDoNothing()
    .run()
  return { created: result.changes > 0 }
}

export const LINK_COUNTS_MAX_IDS = 200

/** Counts for up to 200 pages in one read (spec 05 KNW-700, KNW-701): lists load them with the rows. */
export function storedLinkCounts(
  workspaceId: string,
  pageIds: readonly string[],
  db: LearningHubDB = getDb(),
): LinkCounts[] {
  if (pageIds.length > LINK_COUNTS_MAX_IDS) {
    throw new LinkAnalyticsError('bad-scope', `At most ${LINK_COUNTS_MAX_IDS} pages at a time`)
  }
  const inputs = loadInputs(db, workspaceId)
  return computeLinkCounts(pageIds, inputs.pages, inputs.links)
}
