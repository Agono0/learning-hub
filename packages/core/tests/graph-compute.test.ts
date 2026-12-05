import { describe, expect, it } from 'vitest'
import {
  BUDGET_EDGE_LIMIT,
  COMPUTE_BUDGET_MS,
  NODE_CAP,
  cacheKey,
  cacheLookup,
  cancelComputation,
  capCheck,
  computeState,
  invalidateWorkspace,
  isSlow,
  isStale,
  joinOrStart,
  offlineOutcome,
  putEntry,
  type CacheEntry,
  type ComputeCache,
  type ComputeResult,
} from '../src/knowledge-graph/compute-cache'

function result(overrides: Partial<ComputeResult> = {}): ComputeResult {
  return {
    kind: 'metrics',
    payload: { nodes: 3 },
    graphVersion: 5,
    computedAt: 1000,
    tookMs: 50,
    cached: false,
    ...overrides,
  }
}

function entry(overrides: Partial<CacheEntry> = {}): CacheEntry {
  return {
    workspaceId: 'ws',
    kind: 'communities',
    scope: 'workspace',
    payload: { clusters: 2 },
    graphVersion: 5,
    computedAt: 1000,
    tookMs: 900,
    ...overrides,
  }
}

describe('budgets', () => {
  it('states a budget per kind and only under the edge limit', () => {
    expect(COMPUTE_BUDGET_MS.metrics).toBe(200)
    expect(COMPUTE_BUDGET_MS.communities).toBe(2000)
    expect(isSlow('metrics', 100, 250)).toBe(true)
    expect(isSlow('metrics', 100, 150)).toBe(false)
    expect(isSlow('metrics', BUDGET_EDGE_LIMIT, 5000)).toBe(false)
  })

  it('shows a slow state with cancel and the measured time', () => {
    const state = computeState({
      kind: 'metrics',
      edges: 100,
      result: result({ tookMs: 400 }),
      graphVersion: 5,
    })
    expect(state).toEqual({
      state: 'slow',
      key: 'graph.compute.slow',
      cancel: true,
      params: { tookMs: 400 },
    })
  })

  it('shows a fresh state with the measured time', () => {
    const state = computeState({ kind: 'metrics', edges: 100, result: result(), graphVersion: 5 })
    expect(state).toMatchObject({ state: 'fresh', params: { tookMs: 50 } })
  })

  it('shows a failure with the reason and a retry, never an empty list', () => {
    const state = computeState({
      kind: 'metrics',
      edges: 100,
      result: null,
      failure: 'heap',
      graphVersion: 5,
    })
    expect(state).toEqual({
      state: 'failed',
      key: 'graph.compute.failed',
      retry: true,
      params: { reason: 'heap' },
    })
  })

  it('joins a second request for the same scope', () => {
    const running = new Set(['ws|metrics|workspace|5'])
    expect(joinOrStart(running, 'ws|metrics|workspace|5')).toBe('joined')
    expect(joinOrStart(running, 'ws|metrics|page-1|5')).toBe('started')
  })
})

describe('cancel', () => {
  it('keeps the previous cached result with its timestamp', () => {
    expect(cancelComputation(entry())).toEqual({
      kind: 'communities',
      payload: { clusters: 2 },
      graphVersion: 5,
      computedAt: 1000,
      tookMs: 900,
      cached: true,
    })
  })

  it('has nothing to keep when there is no previous result', () => {
    expect(cancelComputation(null)).toBeNull()
  })
})

describe('cache', () => {
  it('keys a result by workspace, kind, scope and graph version', () => {
    expect(
      cacheKey({ workspaceId: 'ws', kind: 'metrics', scope: 'workspace', graphVersion: 5 }),
    ).toBe('ws|metrics|workspace|5')
  })

  it('misses after an index write bumps the version', () => {
    const cache: ComputeCache = { entries: [entry()] }
    expect(
      cacheLookup(cache, {
        workspaceId: 'ws',
        kind: 'communities',
        scope: 'workspace',
        graphVersion: 5,
      }),
    ).not.toBeNull()
    expect(
      cacheLookup(cache, {
        workspaceId: 'ws',
        kind: 'communities',
        scope: 'workspace',
        graphVersion: 6,
      }),
    ).toBeNull()
  })

  it('drops every derived result for a workspace on invalidation', () => {
    const cache: ComputeCache = { entries: [entry(), entry({ workspaceId: 'other' })] }
    const after = invalidateWorkspace(cache, 'ws')
    expect(after.entries).toHaveLength(1)
    expect(after.entries[0]!.workspaceId).toBe('other')
  })

  it('replaces an entry for the same key', () => {
    const cache = putEntry({ entries: [entry()] }, entry({ tookMs: 700 }))
    expect(cache.entries).toHaveLength(1)
    expect(cache.entries[0]!.tookMs).toBe(700)
  })

  it('marks an older version stale instead of hiding it', () => {
    expect(isStale(entry({ graphVersion: 4 }), 5)).toBe(true)
    expect(isStale(entry({ graphVersion: 5 }), 5)).toBe(false)
  })

  it('shows a stale state with its timestamp', () => {
    const state = computeState({
      kind: 'metrics',
      edges: 10,
      result: result({ graphVersion: 4 }),
      graphVersion: 5,
    })
    expect(state).toEqual({
      state: 'stale',
      key: 'graph.compute.stale',
      params: { computedAt: 1000 },
    })
  })
})

describe('offline', () => {
  it('computes metrics and paths locally', () => {
    expect(offlineOutcome('metrics', null)).toEqual({
      state: 'computed-locally',
      key: 'graph.compute.local',
    })
    expect(offlineOutcome('path', null).state).toBe('computed-locally')
  })

  it('shows the last cached communities with a not current line', () => {
    expect(offlineOutcome('communities', entry())).toEqual({
      state: 'cached',
      key: 'graph.compute.not-current',
      params: { computedAt: 1000 },
    })
  })

  it('is unavailable with a retry when nothing is cached', () => {
    expect(offlineOutcome('bridges', null)).toEqual({
      state: 'unavailable',
      key: 'graph.compute.offline-unavailable',
      retry: true,
    })
  })

  it('marks a cached communities result not current in the state line', () => {
    const state = computeState({
      kind: 'communities',
      edges: 100,
      result: result({ kind: 'communities', tookMs: 900 }),
      graphVersion: 5,
      offline: true,
    })
    expect(state.state).toBe('not-current')
  })
})

describe('node cap', () => {
  it('refuses heavy computations over the cap and offers metrics only', () => {
    expect(capCheck('communities', NODE_CAP + 1)).toEqual({
      allowed: false,
      key: 'graph.capped',
      offerMetrics: true,
      params: { cap: NODE_CAP, nodes: NODE_CAP + 1 },
    })
  })

  it('allows metrics over the cap', () => {
    expect(capCheck('metrics', NODE_CAP + 1)).toEqual({ allowed: true })
  })

  it('allows everything under the cap', () => {
    expect(capCheck('bridges', NODE_CAP)).toEqual({ allowed: true })
  })

  it('reports the capped state with the node count', () => {
    const state = computeState({
      kind: 'bridges',
      edges: 10,
      result: result(),
      graphVersion: 5,
      nodes: NODE_CAP + 5,
    })
    expect(state).toEqual({
      state: 'capped',
      key: 'graph.capped',
      offerMetrics: true,
      params: { cap: NODE_CAP, nodes: NODE_CAP + 5 },
    })
  })
})
