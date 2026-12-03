import { describe, expect, it } from 'vitest'
import {
  BULK_CHUNK,
  GLOBAL_UNDO_OFFERED,
  UNDO_DEPTH,
  UNDO_INLINE_MAX_BYTES,
  UNDO_MEMORY_BYTES,
  chunkBulk,
  overlapDecision,
  pushEntry,
  redoBulk,
  replaceToast,
  showsUndoToast,
  toStoredEntry,
  toastDurationMs,
  toastPlacement,
  undoAvailability,
  undoBulk,
  type UndoStack,
} from '../src/history-rules/undo'

const empty: UndoStack = { entries: [], droppedOlder: false }

describe('undo depth and memory (HIS-018)', () => {
  it('drops the oldest entries beyond 50 and says so', () => {
    let s = empty
    for (let i = 0; i < UNDO_DEPTH + 3; i += 1) s = pushEntry(s, { id: `e${i}`, bytes: 10 })
    expect(s.entries).toHaveLength(UNDO_DEPTH)
    expect(s.entries[0]!.id).toBe('e3')
    expect(s.droppedOlder).toBe(true)
  })

  it('drops the oldest entries over the 2 MB cap', () => {
    let s = empty
    const chunk = Math.floor(UNDO_MEMORY_BYTES / 3) + 1
    for (let i = 0; i < 4; i += 1) s = pushEntry(s, { id: `e${i}`, bytes: chunk })
    expect(s.entries.map((e) => e.id)).toEqual(['e2', 'e3'])
    expect(s.droppedOlder).toBe(true)
  })

  it('never drops the only entry, and stays quiet under both caps', () => {
    expect(pushEntry(empty, { id: 'big', bytes: UNDO_MEMORY_BYTES * 2 }).entries).toHaveLength(1)
    expect(pushEntry(empty, { id: 'a', bytes: 1 }).droppedOlder).toBe(false)
  })

  it('stores deletes and large entries as a reference', () => {
    expect(toStoredEntry({ id: 'd', bytes: 10, isDelete: true, refId: 't1' })).toMatchObject({
      ref: 't1',
    })
    expect(
      toStoredEntry({ id: 'l', bytes: UNDO_INLINE_MAX_BYTES + 1, isDelete: false, refId: 'h1' }),
    ).toMatchObject({ ref: 'h1' })
    expect(toStoredEntry({ id: 's', bytes: 10, isDelete: false, refId: 'x' })).toEqual({
      id: 's',
      bytes: 10,
    })
  })
})

describe('bulk undo (HIS-011)', () => {
  const op = {
    opId: 'op',
    pairsWithTrash: true,
    items: [
      { itemId: 'a', changedSince: false },
      { itemId: 'b', changedSince: true },
      { itemId: 'c', changedSince: false },
    ],
  }

  it('reports a partial reversal with counts and the conflicts', () => {
    expect(undoBulk(op)).toEqual({
      reversed: ['a', 'c'],
      conflicts: ['b'],
      summary: { reversed: 2, total: 3 },
    })
  })

  it('redoes the same item list', () => {
    expect(redoBulk(op)).toEqual(['a', 'b', 'c'])
  })

  it('chunks by 1,000 and stays one entry', () => {
    const ids = Array.from({ length: BULK_CHUNK * 2 + 1 }, (_, i) => `i${i}`)
    expect(chunkBulk(ids).map((c) => c.length)).toEqual([BULK_CHUNK, BULK_CHUNK, 1])
    expect(chunkBulk([])).toEqual([])
  })
})

describe('undo toast (HIS-012)', () => {
  it('shows for destructive actions only', () => {
    expect(showsUndoToast('delete')).toBe(true)
    expect(showsUndoToast('clear-history')).toBe(true)
    expect(showsUndoToast('rename')).toBe(false)
  })

  it('lasts 8 seconds, 15 while engaged', () => {
    expect(toastDurationMs(false)).toBe(8000)
    expect(toastDurationMs(true)).toBe(15000)
  })

  it('sits inline-end bottom, lifts for a keyboard and skips the slide under reduced motion', () => {
    expect(toastPlacement(true, true)).toEqual({
      edge: 'inline-end-bottom',
      liftForKeyboard: true,
      slide: false,
    })
    expect(toastPlacement(false, false).slide).toBe(true)
  })

  it('replaces the first toast and says the earlier action is in the trash', () => {
    expect(replaceToast({ actionId: 'a' }, { actionId: 'b' })).toEqual({
      toast: { actionId: 'b' },
      note: 'previous-action-in-trash',
    })
    expect(replaceToast(null, { actionId: 'b' }).note).toBeNull()
  })
})

describe('undo scope (HIS-015)', () => {
  const stacks = new Map([
    ['p1', 2],
    ['p2', 0],
  ])
  const base = { focusedPageId: 'p1', stacks, readOnly: false, nativeTextInputFocused: false }

  it('acts on the focused page only', () => {
    expect(undoAvailability(base)).toEqual({ enabled: true, fallThrough: false })
    expect(undoAvailability({ ...base, focusedPageId: 'p2' })).toEqual({
      enabled: false,
      fallThrough: false,
    })
    expect(undoAvailability({ ...base, focusedPageId: null }).enabled).toBe(false)
  })

  it('falls through in read-only views and native inputs', () => {
    expect(undoAvailability({ ...base, readOnly: true })).toEqual({
      enabled: false,
      fallThrough: true,
    })
    expect(undoAvailability({ ...base, nativeTextInputFocused: true })).toEqual({
      enabled: false,
      fallThrough: true,
    })
  })

  it('offers no global undo', () => {
    expect(GLOBAL_UNDO_OFFERED).toBe(false)
  })
})

describe('remote overlap (HIS-016)', () => {
  const base = {
    localPushedAt: 100,
    remoteArrivedAt: 200,
    collaboratorsActive: true,
    alreadyPromptedForOp: false,
    remoteDeletedBlock: false,
  }

  it('prompts when a remote change arrived after the local push', () => {
    expect(overlapDecision(base)).toEqual({
      prompt: true,
      choices: ['undo-mine-only', 'keep-everything', 'open-block-history'],
      restoreDeletedBlock: false,
    })
  })

  it('stays instant for a single-user page or an older remote change', () => {
    expect(overlapDecision({ ...base, remoteArrivedAt: null, collaboratorsActive: false })).toEqual(
      { prompt: false, reason: 'instant' },
    )
    expect(overlapDecision({ ...base, remoteArrivedAt: 50 })).toEqual({
      prompt: false,
      reason: 'instant',
    })
  })

  it('asks at most once per operation', () => {
    expect(overlapDecision({ ...base, alreadyPromptedForOp: true })).toEqual({
      prompt: false,
      reason: 'already-asked',
    })
  })

  it('restores a block the remote side deleted', () => {
    expect(overlapDecision({ ...base, remoteDeletedBlock: true })).toMatchObject({
      prompt: true,
      restoreDeletedBlock: true,
    })
  })
})
