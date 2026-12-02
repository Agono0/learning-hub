import { describe, expect, it } from 'vitest'
import {
  dismissMergeNotice,
  summarizeMerge,
  type MergeConflict,
  type MergeOp,
} from '../src/collaborative/merge-summary'

const local: MergeOp[] = [
  { blockId: 'b1', authorId: 'me', kind: 'update' },
  { blockId: 'b2', authorId: 'me', kind: 'insert' },
]
const remote: MergeOp[] = [
  { blockId: 'b2', authorId: 'other', kind: 'update' },
  { blockId: 'b3', authorId: 'other', kind: 'update' },
]

describe('summarizeMerge', () => {
  it('shows an informational notice for a clean merge', () => {
    const s = summarizeMerge({
      localOps: local,
      remoteOps: remote,
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1', 'b2']),
      currentVersion: 'v2',
    })
    expect(s.show).toBe(true)
    expect(s.variant).toBe('info')
    expect(s.mergedOps).toBe(4)
    expect(s.touchedBlocks).toBe(3)
    expect(s.conflicts).toBe(0)
  })

  it('does not show when the local side has no unacknowledged ops', () => {
    const s = summarizeMerge({
      localOps: [],
      remoteOps: remote,
      conflicts: [],
      localUserTouchedBlocks: new Set(),
      currentVersion: 'v2',
    })
    expect(s.show).toBe(false)
  })

  it('does not show when the remote side has no ops', () => {
    const s = summarizeMerge({
      localOps: local,
      remoteOps: [],
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1']),
      currentVersion: 'v2',
    })
    expect(s.show).toBe(false)
  })

  it('uses the warning variant when conflicts remain', () => {
    const conflicts: MergeConflict[] = [
      { blockId: 'b2', localValue: 'a', remoteValue: 'b' },
      { blockId: 'b3', localValue: 'c', remoteValue: 'd' },
      { blockId: 'b2', localValue: 'e', remoteValue: 'f' },
    ]
    const s = summarizeMerge({
      localOps: local,
      remoteOps: remote,
      conflicts,
      localUserTouchedBlocks: new Set(['b1', 'b2']),
      currentVersion: 'v2',
    })
    expect(s.variant).toBe('warning')
    expect(s.conflicts).toBe(3)
    expect(s.conflictingBlocks).toEqual(['b2', 'b3'])
  })

  it('suppresses a merge that only touched blocks the local user never edited', () => {
    const s = summarizeMerge({
      localOps: [{ blockId: 'b9', authorId: 'me', kind: 'update' }],
      remoteOps: [{ blockId: 'b8', authorId: 'other', kind: 'update' }],
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1']),
      currentVersion: 'v2',
    })
    expect(s.suppressed).toBe(true)
    expect(s.show).toBe(false)
  })

  it('does not suppress when a touched block was edited locally', () => {
    const s = summarizeMerge({
      localOps: [{ blockId: 'b1', authorId: 'me', kind: 'update' }],
      remoteOps: [{ blockId: 'b8', authorId: 'other', kind: 'update' }],
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1']),
      currentVersion: 'v2',
    })
    expect(s.suppressed).toBe(false)
    expect(s.show).toBe(true)
  })

  it('stays hidden after the same merge is dismissed', () => {
    const s = summarizeMerge({
      localOps: local,
      remoteOps: remote,
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1', 'b2']),
      dismissedVersion: 'v2',
      currentVersion: 'v2',
    })
    expect(s.show).toBe(false)
  })

  it('shows again for a new version', () => {
    const s = summarizeMerge({
      localOps: local,
      remoteOps: remote,
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1', 'b2']),
      dismissedVersion: 'v1',
      currentVersion: 'v2',
    })
    expect(s.show).toBe(true)
  })

  it('queues in focus mode', () => {
    const s = summarizeMerge({
      localOps: local,
      remoteOps: remote,
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1', 'b2']),
      currentVersion: 'v2',
      focusMode: true,
    })
    expect(s.queued).toBe(true)
    expect(s.show).toBe(false)
  })
})

describe('dismissMergeNotice', () => {
  it('records the version when the notice is visible', () => {
    const s = summarizeMerge({
      localOps: local,
      remoteOps: remote,
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1']),
      currentVersion: 'v2',
    })
    expect(dismissMergeNotice(s)).toBe('v2')
  })

  it('records the version when the notice is queued', () => {
    const s = summarizeMerge({
      localOps: local,
      remoteOps: remote,
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1']),
      currentVersion: 'v2',
      focusMode: true,
    })
    expect(dismissMergeNotice(s)).toBe('v2')
  })

  it('records nothing when the notice is suppressed', () => {
    const s = summarizeMerge({
      localOps: [{ blockId: 'b9', authorId: 'me', kind: 'update' }],
      remoteOps: [{ blockId: 'b8', authorId: 'other', kind: 'update' }],
      conflicts: [],
      localUserTouchedBlocks: new Set(['b1']),
      currentVersion: 'v2',
    })
    expect(dismissMergeNotice(s)).toBeUndefined()
  })
})
