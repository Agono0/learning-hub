// The HIS-029 activity-log tests went with the module in #4859: it was the last reader, and the
// workspace audit log answers the same question on the chained trail. What is left here covers the
// two history-rules modules that do have production readers - snapshot triggers (HIS-020) and
// version attribution (HIS-023).
import { describe, expect, it } from 'vitest'
import {
  attributionLabel,
  collapseWith,
  excludedFromSnapshot,
  inSnapshotScope,
  markedOffline,
  shouldSnapshot,
} from '../src/history-rules/snapshot-triggers'

describe('snapshot triggers (HIS-020)', () => {
  const MIN = 60_000
  it('snapshots after 10 minutes of continuous editing only', () => {
    expect(shouldSnapshot('continuous-edit', { dirty: true, editingSinceMs: 0 }, 9 * MIN)).toBe(
      false,
    )
    expect(shouldSnapshot('continuous-edit', { dirty: true, editingSinceMs: 0 }, 10 * MIN)).toBe(
      true,
    )
    expect(shouldSnapshot('continuous-edit', { dirty: true, editingSinceMs: null }, 99 * MIN)).toBe(
      false,
    )
  })

  it('snapshots on close, bulk, import and restore when there is something to save', () => {
    for (const ev of ['page-close', 'before-bulk-operation', 'before-import'] as const) {
      expect(shouldSnapshot(ev, { dirty: true, editingSinceMs: null }, 0)).toBe(true)
      expect(shouldSnapshot(ev, { dirty: false, editingSinceMs: null }, 0)).toBe(false)
    }
    expect(shouldSnapshot('before-restore', { dirty: false, editingSinceMs: null }, 0)).toBe(true)
  })

  it('collapses a burst within 60 seconds', () => {
    expect(collapseWith(null, 100)).toBe('new')
    expect(collapseWith(0, 59_999)).toBe('collapse')
    expect(collapseWith(0, 60_000)).toBe('new')
  })

  it('covers body and properties and names what is left out', () => {
    expect(inSnapshotScope('body')).toBe(true)
    expect(inSnapshotScope('comments')).toBe(false)
    expect(excludedFromSnapshot()).toEqual([
      'comments',
      'drafts',
      'pending-suggestions',
      'presence',
    ])
  })
})

describe('version attribution (HIS-023)', () => {
  const base = { actors: ['Nour'], source: 'edit' as const, madeOffline: false }

  it('labels one actor, many actors, assistant, import and unknown', () => {
    expect(attributionLabel(base)).toEqual({ key: 'history.author.one', params: { actor: 'Nour' } })
    expect(attributionLabel({ ...base, actors: ['Nour', 'A', 'B'] })).toEqual({
      key: 'history.author.many',
      params: { first: 'Nour', others: 2 },
    })
    expect(attributionLabel({ ...base, source: 'assistant', acceptedBy: 'Nour' })).toEqual({
      key: 'history.author.assistant',
      params: { acceptedBy: 'Nour' },
    })
    expect(attributionLabel({ ...base, source: 'import' })).toEqual({
      key: 'history.author.import',
      params: { actor: 'Nour' },
    })
    expect(attributionLabel({ actors: [], source: 'legacy', madeOffline: false })).toEqual({
      key: 'history.author.unknown',
      params: {},
    })
  })

  it('keeps the offline mark until the device syncs', () => {
    expect(markedOffline({ ...base, madeOffline: true }, false)).toBe(true)
    expect(markedOffline({ ...base, madeOffline: true }, true)).toBe(false)
    expect(markedOffline(base, false)).toBe(false)
  })
})
