/**
 * Computation budgets, cache, offline behavior and caps for graph results
 * (spec KNW-209, detail KNW-1034 and KNW-1035).
 *
 * Every computation in the graph has a budget, a cache keyed by the graph
 * version, a defined offline behavior and a node cap. A slow computation offers
 * cancel and leaves the previous cached result; a failure shows the reason and
 * a retry, never an empty list.
 */

export type ComputeKind = 'metrics' | 'path' | 'communities' | 'bridges'

/** Kinds computed locally while offline; the rest serve the last cached result. */
export const LOCAL_KINDS: readonly ComputeKind[] = ['metrics', 'path']

/** Budgets in milliseconds, proposals until measured on real graphs. */
export const COMPUTE_BUDGET_MS: Record<ComputeKind, number> = {
  metrics: 200,
  path: 200,
  communities: 2000,
  bridges: 2000,
}

/** Budgets apply to graphs under this many edges. */
export const BUDGET_EDGE_LIMIT = 5000

/** A graph over this many nodes refuses the heavier computations. */
export const NODE_CAP = 50_000

/** Kinds refused over the node cap; metrics stay available. */
export const HEAVY_KINDS: readonly ComputeKind[] = ['path', 'communities', 'bridges']

export interface ComputeResult<T = unknown> {
  kind: ComputeKind
  payload: T | null
  graphVersion: number
  computedAt: number
  tookMs: number
  cached: boolean
}

export interface CacheEntry<T = unknown> {
  workspaceId: string
  kind: ComputeKind
  /** Scope within the workspace, such as a page id or `workspace`. */
  scope: string
  payload: T
  graphVersion: number
  computedAt: number
  tookMs: number
}

export interface ComputeCache {
  entries: readonly CacheEntry[]
}

export function cacheKey(input: {
  workspaceId: string
  kind: ComputeKind
  scope: string
  graphVersion: number
}): string {
  return [input.workspaceId, input.kind, input.scope, input.graphVersion].join('|')
}

/** The cache key includes the graph version, so an index write misses every entry. */
export function cacheLookup<T>(
  cache: ComputeCache,
  input: { workspaceId: string; kind: ComputeKind; scope: string; graphVersion: number },
): CacheEntry<T> | null {
  const key = cacheKey(input)
  const found = cache.entries.find((entry) => cacheKey(entry) === key) as CacheEntry<T> | undefined
  return found ?? null
}

/** An entry from an older graph version is stale, not hidden. */
export function isStale(entry: { graphVersion: number }, graphVersion: number): boolean {
  return entry.graphVersion !== graphVersion
}

/** An index write drops every derived result for that workspace. */
export function invalidateWorkspace(cache: ComputeCache, workspaceId: string): ComputeCache {
  return { entries: cache.entries.filter((entry) => entry.workspaceId !== workspaceId) }
}

export function putEntry(cache: ComputeCache, entry: CacheEntry): ComputeCache {
  const key = cacheKey(entry)
  return {
    entries: [...cache.entries.filter((existing) => cacheKey(existing) !== key), entry],
  }
}

/** A computation over its budget is slow: it shows a slow state with cancel. */
export function isSlow(kind: ComputeKind, edges: number, tookMs: number): boolean {
  if (edges >= BUDGET_EDGE_LIMIT) return false
  return tookMs > COMPUTE_BUDGET_MS[kind]
}

export type ComputeState =
  | { state: 'fresh'; key: string; params: { tookMs: number } }
  | { state: 'slow'; key: string; cancel: true; params: { tookMs: number } }
  | { state: 'stale'; key: string; params: { computedAt: number } }
  | { state: 'not-current'; key: string; params: { computedAt: number } }
  | { state: 'failed'; key: string; retry: true; params: { reason: string } }
  | { state: 'capped'; key: string; offerMetrics: true; params: { cap: number; nodes: number } }

/** The state line for one computation result. */
export function computeState(input: {
  kind: ComputeKind
  edges: number
  result: ComputeResult | null
  failure?: string
  graphVersion: number
  offline?: boolean
  nodes?: number
}): ComputeState {
  const nodes = input.nodes ?? 0
  if (nodes > NODE_CAP && HEAVY_KINDS.includes(input.kind)) {
    return {
      state: 'capped',
      key: 'graph.capped',
      offerMetrics: true,
      params: { cap: NODE_CAP, nodes },
    }
  }
  if (input.failure) {
    return {
      state: 'failed',
      key: 'graph.compute.failed',
      retry: true,
      params: { reason: input.failure },
    }
  }
  const result = input.result
  if (!result) {
    return { state: 'failed', key: 'graph.compute.failed', retry: true, params: { reason: 'none' } }
  }
  if (isSlow(input.kind, input.edges, result.tookMs)) {
    return {
      state: 'slow',
      key: 'graph.compute.slow',
      cancel: true,
      params: { tookMs: result.tookMs },
    }
  }
  if (input.offline && !LOCAL_KINDS.includes(input.kind)) {
    return {
      state: 'not-current',
      key: 'graph.compute.not-current',
      params: { computedAt: result.computedAt },
    }
  }
  if (isStale(result, input.graphVersion)) {
    return { state: 'stale', key: 'graph.compute.stale', params: { computedAt: result.computedAt } }
  }
  return { state: 'fresh', key: 'graph.compute.fresh', params: { tookMs: result.tookMs } }
}

/**
 * Cancelling keeps the previous cached result with its timestamp: a cancelled
 * computation never blanks a panel.
 */
export function cancelComputation<T>(previous: CacheEntry<T> | null): ComputeResult<T> | null {
  if (!previous) return null
  return {
    kind: previous.kind,
    payload: previous.payload,
    graphVersion: previous.graphVersion,
    computedAt: previous.computedAt,
    tookMs: previous.tookMs,
    cached: true,
  }
}

export type OfflineOutcome =
  | { state: 'computed-locally'; key: string }
  | { state: 'cached'; key: string; params: { computedAt: number } }
  | { state: 'unavailable'; key: string; retry: true }

/** Offline: metrics and paths run locally, communities and bridges show the cache. */
export function offlineOutcome(kind: ComputeKind, previous: CacheEntry | null): OfflineOutcome {
  if (LOCAL_KINDS.includes(kind)) return { state: 'computed-locally', key: 'graph.compute.local' }
  if (previous) {
    return {
      state: 'cached',
      key: 'graph.compute.not-current',
      params: { computedAt: previous.computedAt },
    }
  }
  return { state: 'unavailable', key: 'graph.compute.offline-unavailable', retry: true }
}

export type CapCheck =
  | { allowed: true }
  | { allowed: false; key: string; offerMetrics: true; params: { cap: number; nodes: number } }

/** A graph over the node cap refuses heavy computations and offers metrics only. */
export function capCheck(kind: ComputeKind, nodes: number): CapCheck {
  if (nodes <= NODE_CAP || !HEAVY_KINDS.includes(kind)) return { allowed: true }
  return {
    allowed: false,
    key: 'graph.capped',
    offerMetrics: true,
    params: { cap: NODE_CAP, nodes },
  }
}

export type JoinResult = 'joined' | 'started'

/** A second request for the same scope while one runs joins it. */
export function joinOrStart(running: ReadonlySet<string>, key: string): JoinResult {
  return running.has(key) ? 'joined' : 'started'
}
