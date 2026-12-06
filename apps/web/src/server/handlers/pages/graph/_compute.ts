/**
 * Compute-cache wiring for the graph routes (spec KNW-209 / KNW-1034):
 * metrics, shortest path and bridges keep their last result keyed by a
 * fingerprint of the stored graph, so a repeat request with an unchanged
 * graph answers from memory instead of recomputing. The fingerprint is
 * read from the page and link rows only, so a cache hit never builds the
 * graph; a link or page write in this workspace changes it and misses the
 * cache, the same invalidation rule core's compute-cache documents, while a
 * write in another workspace leaves this entry alone.
 */
import { asc, eq } from 'drizzle-orm'
import {
  cacheKey,
  putEntry,
  type CacheEntry,
  type ComputeCache,
  type ComputeKind,
} from '@learning-hub/core/knowledge-graph/compute-cache'
import { getDb } from '@learning-hub/db/client'
import {
  workspacePageLinks,
  workspacePages,
} from '@learning-hub/db/schema/24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'

let cache: ComputeCache = { entries: [] }

/** Test hook: drop every cached computation. */
export function clearGraphComputeCache(): void {
  cache = { entries: [] }
}

/** FNV-1a over the workspace's page and link rows; cheap and deterministic. */
export function graphFingerprint(workspaceId: string): number {
  const db = getDb()
  let h = 0x811c9dc5
  const mix = (s: string) => {
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i)
      h = Math.imul(h, 0x01000193)
    }
    h ^= 0xff
    h = Math.imul(h, 0x01000193)
  }
  const pages = db
    .select({
      id: workspacePages.id,
      updatedAt: workspacePages.updatedAt,
      deletedAt: workspacePages.deletedAt,
    })
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, workspaceId))
    .all()
  for (const p of pages) mix(`${p.id}:${p.updatedAt}:${p.deletedAt ?? 0}`)
  const links = db
    .select({
      from: workspacePageLinks.sourcePageId,
      to: workspacePageLinks.targetPageId,
      kind: workspacePageLinks.kind,
      occurrence: workspacePageLinks.occurrence,
    })
    .from(workspacePageLinks)
    // A link row belongs to the workspace of the page it is written in: the graph draws an edge
    // only when both ends are live pages of this workspace (core buildLinkGraph). Reading the whole
    // table put every other workspace's links in this workspace's fingerprint, so their writes
    // missed this cache and every call scanned the table.
    .innerJoin(workspacePages, eq(workspacePages.id, workspacePageLinks.sourcePageId))
    .where(eq(workspacePages.workspaceId, workspaceId))
    // The hash follows row order, so pin it to the link key rather than whatever order the join
    // returns: the same rows must always fingerprint the same.
    .orderBy(asc(workspacePageLinks.sourceBlockId), asc(workspacePageLinks.occurrence))
    .all()
  for (const l of links) mix(`${l.from}>${l.to ?? ''}:${l.kind}:${l.occurrence}`)
  return (h ^ pages.length ^ links.length) >>> 0
}

export interface GraphComputeOutcome<T> {
  payload: T
  cached: boolean
  tookMs: number
  graphVersion: number
}

/**
 * Serves the cached computation when the stored graph is unchanged,
 * otherwise runs `compute`, stores the result and reports the timings.
 */
export function cachedGraphCompute<T>(
  workspaceId: string,
  kind: ComputeKind,
  scope: string,
  compute: () => T,
): GraphComputeOutcome<T> {
  const graphVersion = graphFingerprint(workspaceId)
  const key = cacheKey({ workspaceId, kind, scope, graphVersion })
  const hit = cache.entries.find((e) => cacheKey(e) === key) as CacheEntry<T> | undefined
  if (hit) {
    return { payload: hit.payload, cached: true, tookMs: hit.tookMs, graphVersion }
  }
  const started = Date.now()
  const payload = compute()
  const tookMs = Date.now() - started
  cache = putEntry(cache, {
    workspaceId,
    kind,
    scope,
    payload,
    graphVersion,
    computedAt: started,
    tookMs,
  })
  return { payload, cached: false, tookMs, graphVersion }
}
