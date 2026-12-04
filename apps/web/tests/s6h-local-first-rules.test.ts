/**
 * The rules S6-H wires, checked where they live: the pressure curve, the snap's history step, the
 * sync progress machine, the session outcome, the 14-day conflict window and the edge model.
 *
 * These are the assertions a screen can only show indirectly, so they run against core directly and
 * the DOM tests cover what a person sees.
 */
import { describe, expect, it } from 'vitest'
import { BASE_WIDTHS, strokeWidth } from '@learning-hub/core/penhints/pressure'
import { defaultPresets, widthAtPressure } from '@learning-hub/core/ink/presets'
import { initialInkState, inkReducer, newInkIdPrefix } from '@learning-hub/core/ink/editor'
import {
  PROGRESS_COLLAPSE_MS,
  PROGRESS_STALL_MS,
  SyncProgressTracker,
} from '@learning-hub/core/local-sync/progress'
import { outcomeForFailure, outcomeForSuccess } from '@learning-hub/core/local-sync/outcome'
import {
  CONFLICT_KEEP_DAYS,
  conflictExpiresAt,
  isConflictKept,
  keepResolvedConflict,
  listResolvedConflicts,
  purgeExpiredConflicts,
  restoreConflictSide,
} from '@learning-hub/core/history/conflict'
import {
  countByKind,
  dedupeEdges,
  filterByKind,
  makeEdge,
} from '@learning-hub/core/knowledge-graph/edges'

const DAY_MS = 86_400_000

describe('the pressure curve', () => {
  it('shapes a pen line and leaves a mouse and a finger at the base width', () => {
    expect(strokeWidth(BASE_WIDTHS.medium, 0, 'pen')).toBeCloseTo(BASE_WIDTHS.medium * 0.4)
    expect(strokeWidth(BASE_WIDTHS.medium, 1, 'pen')).toBeCloseTo(BASE_WIDTHS.medium * 1.6)
    expect(strokeWidth(BASE_WIDTHS.medium, 0.9, 'mouse')).toBe(BASE_WIDTHS.medium)
    expect(strokeWidth(BASE_WIDTHS.medium, 0.1, 'touch')).toBe(BASE_WIDTHS.medium)
  })

  it('reaches the same width by different routes on a light and a firm pen', () => {
    const light = strokeWidth(10, 0.5, 'pen', 'light')
    const firm = strokeWidth(10, 0.5, 'pen', 'firm')
    expect(firm).toBeGreaterThan(light)
    expect(strokeWidth(10, 1, 'pen', 'light')).toBeCloseTo(16)
  })

  it('keeps a preset at its own width at full pressure', () => {
    const base = defaultPresets()[0]!
    const preset = { ...base, pressure: { enabled: true, floor: 0.4 } }
    expect(widthAtPressure(preset, 1)).toBeCloseTo(preset.width)
    expect(widthAtPressure(preset, 0)).toBeCloseTo(preset.width * preset.pressure.floor)
    expect(widthAtPressure(preset, null)).toBe(preset.width)
    // With the preset's pressure response off, a pen keeps the preset's width at any pressure.
    expect(widthAtPressure({ ...base, pressure: { enabled: false, floor: 0.4 } }, 1)).toBe(
      base.width,
    )
  })
})

describe('a snap is one history step', () => {
  it('replaces the points and undo restores what the hand drew', () => {
    const start = initialInkState([], { idPrefix: newInkIdPrefix() })
    const committed = inkReducer(start, {
      type: 'commit-stroke',
      points: [
        { x: 0, y: 0, p: 0.5, t: 0 },
        { x: 40, y: 3, p: 0.5, t: 20 },
        { x: 80, y: 0, p: 0.5, t: 40 },
      ],
      width: 4,
    })
    expect(committed.strokes).toHaveLength(1)
    const id = committed.strokes[0]!.id

    const snapped = inkReducer(committed, {
      type: 'replace-points',
      id,
      points: [
        { x: 0, y: 0, p: 0.5, t: 0 },
        { x: 80, y: 0, p: 0.5, t: 40 },
      ],
    })
    expect(snapped.strokes[0]!.points).toHaveLength(2)

    const undone = inkReducer(snapped, { type: 'undo' })
    expect(undone.strokes).toHaveLength(1)
    expect(undone.strokes[0]!.points.length).toBeGreaterThan(2)
  })

  it('ignores a stroke that is not there', () => {
    const start = initialInkState([], { idPrefix: newInkIdPrefix() })
    const next = inkReducer(start, {
      type: 'replace-points',
      id: 'missing',
      points: [
        { x: 0, y: 0, p: 0.5, t: 0 },
        { x: 1, y: 1, p: 0.5, t: 1 },
      ],
    })
    expect(next).toBe(start)
  })
})

describe('the sync progress indicator', () => {
  it('shows a percentage when the total is known and works when it is not', () => {
    const tracker = new SyncProgressTracker()
    tracker.start(0)
    tracker.sample({ at: 1000, bytesIn: 50, bytesOut: 50, bytesTotal: 200 })
    expect(tracker.view(1000).percent).toBe(50)

    const unknown = new SyncProgressTracker()
    unknown.start(0)
    unknown.sample({ at: 1000, bytesIn: 50, bytesOut: 0, bytesTotal: null })
    expect(unknown.view(1000).percent).toBeNull()
  })

  it('warns about a stall without cancelling, and collapses once it is over', () => {
    const tracker = new SyncProgressTracker()
    tracker.start(0)
    tracker.sample({ at: 1000, bytesIn: 10, bytesOut: 0, bytesTotal: 100 })
    expect(tracker.view(1000 + PROGRESS_STALL_MS - 1).stalled).toBe(false)
    expect(tracker.view(1000 + PROGRESS_STALL_MS).stalled).toBe(true)

    tracker.finish(2000, 'done')
    expect(tracker.view(2000).collapsed).toBe(false)
    expect(tracker.view(2000 + PROGRESS_COLLAPSE_MS).collapsed).toBe(true)
  })
})

describe('what a session says it did', () => {
  it('counts a finished session and never retries a merge failure', () => {
    const done = outcomeForSuccess({
      inserted: 2,
      updated: 3,
      tombstoned: 1,
      cardsToReplay: 4,
      bytesIn: 10,
      bytesOut: 20,
    })
    expect(done.counts).toEqual({ inserted: 2, updated: 3, tombstoned: 1, cardsToReplay: 4 })

    const merge = outcomeForFailure('checksum-mismatch', { stageOverride: 'merge' })
    expect(merge.stage).toBe('merge')
    expect(merge.retry).toBe('none')
    expect(merge.manualRetryAllowed).toBe(true)

    expect(outcomeForFailure('timeout').retry).toBe('automatic')
    expect(outcomeForFailure('http').retry).toBe('none')
  })
})

describe('a resolved conflict keeps both sides for 14 days', () => {
  const conflict = keepResolvedConflict({
    id: 'c1',
    recordKey: 'notes:1',
    resolvedAt: 1_000_000,
    local: { value: 'mine' },
    remote: { value: 'theirs' },
    winner: 'local' as const,
  })

  it('keeps the losing side until the window closes', () => {
    expect(CONFLICT_KEEP_DAYS).toBe(14)
    expect(conflictExpiresAt(conflict)).toBe(1_000_000 + 14 * DAY_MS)
    expect(isConflictKept(conflict, 1_000_000 + 13 * DAY_MS)).toBe(true)
    expect(isConflictKept(conflict, 1_000_000 + 14 * DAY_MS)).toBe(false)
  })

  it('restores either side while it is kept, and purges what is not', () => {
    const local = restoreConflictSide([conflict], 'c1', 'local', 1_000_000)
    const remote = restoreConflictSide([conflict], 'c1', 'remote', 1_000_000)
    expect(local.ok && local.value.value).toBe('mine')
    expect(remote.ok && remote.value.value).toBe('theirs')
    expect(restoreConflictSide([conflict], 'c1', 'local', 1_000_000 + 15 * DAY_MS).ok).toBe(false)
    expect(listResolvedConflicts([conflict], 1_000_000)).toHaveLength(1)
    expect(purgeExpiredConflicts([conflict], 1_000_000 + 15 * DAY_MS).purged).toHaveLength(1)
  })
})

describe('the edge model', () => {
  it('collapses two edges that describe one connection and counts them by kind', () => {
    const link = makeEdge({ kind: 'link', sourceId: 'a', targetId: 'b' })
    const sameLink = makeEdge({ kind: 'link', sourceId: 'a', targetId: 'b' })
    const relation = makeEdge({
      kind: 'relation',
      sourceId: 'a',
      targetId: 'c',
      propertyName: 'supports',
    })
    const edges = dedupeEdges([link, sameLink, relation])
    expect(edges).toHaveLength(2)
    expect(countByKind(edges)).toEqual({ link: 1, relation: 1, embed: 0 })
    expect(filterByKind(edges, 'relation')).toHaveLength(1)
    expect(filterByKind(edges, null)).toHaveLength(2)
  })
})
