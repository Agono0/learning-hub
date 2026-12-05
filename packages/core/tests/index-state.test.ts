import { describe, expect, it } from 'vitest'
import {
  INDEX_VERSION,
  LAG_VISIBLE_SECONDS,
  catchUp,
  computeLag,
  initialIndexState,
  lagVisibleInPagePanel,
  markRebuilt,
  rebuildView,
  reportView,
  staleMarker,
  startupAction,
  versionMismatch,
  withLag,
} from '../src/link-index/state'

describe('lag', () => {
  it('counts writes after the indexed version', () => {
    expect(
      computeLag({ lastWriteVersion: 10, currentWriteVersion: 13, lastWriteAt: 1000, now: 6000 }),
    ).toEqual({ writes: 3, seconds: 5 })
  })

  it('has no age when the index is current', () => {
    expect(
      computeLag({ lastWriteVersion: 13, currentWriteVersion: 13, lastWriteAt: 1000, now: 6000 }),
    ).toEqual({ writes: 0, seconds: 0 })
  })

  it('never reports a negative lag', () => {
    expect(
      computeLag({ lastWriteVersion: 20, currentWriteVersion: 13, lastWriteAt: 0, now: 1000 }),
    ).toEqual({ writes: 0, seconds: 0 })
  })

  it('stores the lag on the state', () => {
    const state = withLag(initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1 }), {
      writes: 2,
      seconds: 9,
    })
    expect(state.lagWrites).toBe(2)
    expect(state.lagSeconds).toBe(9)
  })
})

describe('stale marker', () => {
  it('is absent when the index is current', () => {
    expect(staleMarker({ writes: 0, seconds: 0 })).toBeNull()
  })

  it('names the lag as a write count and an age', () => {
    expect(staleMarker({ writes: 4, seconds: 45 })).toEqual({
      key: 'index.stale.marker',
      params: { writes: 4, seconds: 45 },
    })
  })

  it('is visible in the page panel past thirty seconds', () => {
    expect(lagVisibleInPagePanel({ writes: 1, seconds: LAG_VISIBLE_SECONDS + 1 })).toBe(true)
    expect(lagVisibleInPagePanel({ writes: 0, seconds: 0 })).toBe(false)
  })

  it('clears when the index catches up, with no reload', () => {
    const lagging = withLag(initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1 }), {
      writes: 2,
      seconds: 40,
    })
    expect(staleMarker({ writes: lagging.lagWrites, seconds: lagging.lagSeconds })).not.toBeNull()
    const current = catchUp(lagging, 3)
    expect(current.lastWriteVersion).toBe(3)
    expect(staleMarker({ writes: current.lagWrites, seconds: current.lagSeconds })).toBeNull()
  })
})

describe('report view', () => {
  it('shows rows with a marker rather than hiding a stale list', () => {
    const state = withLag(initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1 }), {
      writes: 1,
      seconds: 31,
    })
    const view = reportView({ state, rebuilding: false })
    expect(view.showRows).toBe(true)
    expect(view.marker).not.toBeNull()
    expect(view.key).toBe('index.report.current')
  })

  it('says rebuilding while serving the previous index', () => {
    const view = reportView({
      state: initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1 }),
      rebuilding: true,
    })
    expect(view.rebuilding).toBe(true)
    expect(view.key).toBe('index.report.rebuilding')
  })
})

describe('version', () => {
  it('detects a mismatch in both directions', () => {
    const state = initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1, indexVersion: 1 })
    expect(versionMismatch(state, 1)).toBe(false)
    expect(versionMismatch(state, 2)).toBe(true)
    expect(versionMismatch({ ...state, indexVersion: 3 }, 1)).toBe(true)
  })

  it('serves a matching index and rebuilds a mismatched one with a notice', () => {
    const state = initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1, indexVersion: 1 })
    expect(startupAction(state, 1)).toEqual({ action: 'serve' })
    expect(startupAction(state, 2)).toEqual({
      action: 'rebuild',
      notice: { key: 'index.version.mismatch', params: { from: 1, to: 2 } },
    })
  })

  it('keeps serving the previous index while a rebuild runs', () => {
    const previous = initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1 })
    expect(rebuildView({ previous, startedAt: 500 })).toEqual({
      serving: 'previous',
      rebuilding: true,
      key: 'index.rebuild.serving-previous',
      params: { since: 500 },
    })
  })

  it('records a finished rebuild and clears the lag', () => {
    const lagging = withLag(initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1 }), {
      writes: 3,
      seconds: 12,
    })
    const rebuilt = markRebuilt(lagging, 900, 2)
    expect(rebuilt.indexVersion).toBe(2)
    expect(rebuilt.rebuiltAt).toBe(900)
    expect(rebuilt.lagWrites).toBe(0)
    expect(rebuilt.lagSeconds).toBe(0)
  })

  it('defaults to the current index version', () => {
    expect(initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1 }).indexVersion).toBe(
      INDEX_VERSION,
    )
    expect(
      markRebuilt(initialIndexState({ workspaceId: 'ws', lastWriteVersion: 1 }), 1).indexVersion,
    ).toBe(INDEX_VERSION)
  })
})
