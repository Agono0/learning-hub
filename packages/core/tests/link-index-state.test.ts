import { describe, expect, it } from 'vitest'
import {
  INDEX_VERSION,
  LAG_VISIBLE_SECONDS,
  changedMarker,
  changedSinceBuild,
  computeLag,
  initialIndexState,
  lagVisibleInPagePanel,
  reportView,
  staleMarker,
  startupAction,
  versionMismatch,
  withLag,
} from '../src/link-index/state'

describe('index lag (KNW-243)', () => {
  it('reports lag as a write count and an age', () => {
    const lag = computeLag({
      lastWriteVersion: 4,
      currentWriteVersion: 9,
      lastWriteAt: 1_000,
      now: 61_000,
    })
    expect(lag).toEqual({ writes: 5, seconds: 60 })
  })

  it('is current when the versions match', () => {
    const lag = computeLag({
      lastWriteVersion: 9,
      currentWriteVersion: 9,
      lastWriteAt: 1_000,
      now: 61_000,
    })
    expect(staleMarker(lag)).toBeNull()
    expect(lagVisibleInPagePanel(lag)).toBe(false)
  })

  it('marks a report stale without hiding its rows', () => {
    const state = withLag(initialIndexState({ workspaceId: 'w', lastWriteVersion: 1 }), {
      writes: 2,
      seconds: LAG_VISIBLE_SECONDS + 1,
    })
    const view = reportView({ state, rebuilding: false })
    expect(view.showRows).toBe(true)
    expect(view.marker).toEqual({ key: 'index.stale.marker', params: { writes: 2, seconds: 31 } })
  })

  it('shows a rebuilding report with the previous index', () => {
    const state = initialIndexState({ workspaceId: 'w', lastWriteVersion: 1 })
    expect(reportView({ state, rebuilding: true }).key).toBe('index.report.rebuilding')
  })

  it('treats another index version as a mismatch and asks for a rebuild', () => {
    const state = {
      ...initialIndexState({ workspaceId: 'w', lastWriteVersion: 1 }),
      indexVersion: 0,
    }
    expect(versionMismatch(state, INDEX_VERSION)).toBe(true)
    expect(startupAction(state, INDEX_VERSION)).toEqual({
      action: 'rebuild',
      notice: { key: 'index.version.mismatch', params: { from: 0, to: INDEX_VERSION } },
    })
    expect(
      startupAction(initialIndexState({ workspaceId: 'w', lastWriteVersion: 1 }), INDEX_VERSION),
    ).toEqual({
      action: 'serve',
    })
  })
})

describe('pages changed since the build (KNW-243 rule 1, this build)', () => {
  const pages = [
    { id: 'a', updatedAt: 100 },
    { id: 'b', updatedAt: 300 },
    { id: 'c', updatedAt: 500 },
  ]

  it('counts the pages written after the build and keeps the oldest of them', () => {
    expect(changedSinceBuild(pages, 200)).toEqual({ count: 2, oldestAt: 300 })
  })

  it('counts every page when the workspace was never built', () => {
    expect(changedSinceBuild(pages, null)).toEqual({ count: 3, oldestAt: null })
  })

  it('is zero when nothing changed after the build', () => {
    expect(changedSinceBuild(pages, 600)).toEqual({ count: 0, oldestAt: null })
  })

  it('marks the count with an age and stays quiet at zero', () => {
    expect(changedMarker({ count: 0, oldestAt: null }, 1_000)).toBeNull()
    expect(changedMarker({ count: 2, oldestAt: 300 }, 1_300)).toEqual({
      key: 'index.stale.changed',
      params: { pages: 2, seconds: 1 },
    })
  })
})
