/** Inbox triage (QCP-003): the keyboard, the order, the batch and the archive window. */
import { describe, expect, it } from 'vitest'
import {
  ARCHIVE_REVERSIBLE_DAYS,
  BATCH_MAX_ITEMS,
  TRIAGE_KEYS,
  archiveUndoable,
  batchAction,
  inboxList,
  taskConversion,
  triageAction,
  type InboxItem,
} from '../src/capture/triage'

function item(
  id: string,
  createdAt: number,
  state: InboxItem['state'] = 'new',
  kind: InboxItem['kind'] = 'text',
): InboxItem {
  return { id, kind, state, createdAt }
}

describe('the keyboard is one map, not two (QCP-003 rule 2)', () => {
  it('moves with the two keys it names', () => {
    expect(triageAction(TRIAGE_KEYS.next)).toEqual({ kind: 'move', delta: 1 })
    expect(triageAction(TRIAGE_KEYS.previous)).toEqual({ kind: 'move', delta: -1 })
    expect(triageAction('J')).toEqual({ kind: 'move', delta: 1 })
  })

  it('opens, archives and deletes, and every destructive action carries its undo', () => {
    expect(triageAction(TRIAGE_KEYS.open)).toEqual({ kind: 'open' })
    expect(triageAction(TRIAGE_KEYS.archive)).toEqual({ kind: 'archive', undo: true })
    expect(triageAction(TRIAGE_KEYS.delete)).toEqual({ kind: 'delete', undo: true })
  })

  it('answers none for a key it does not own, so nothing else is swallowed', () => {
    expect(triageAction('q')).toEqual({ kind: 'none' })
    expect(triageAction('Escape')).toEqual({ kind: 'none' })
    expect(triageAction('')).toEqual({ kind: 'none' })
  })
})

describe('the list is newest first and only what still needs a decision (QCP-003 rule 1)', () => {
  it('orders newest first', () => {
    const listed = inboxList([item('a', 1), item('c', 3), item('b', 2)], null)
    expect(listed.map((row) => row.id)).toEqual(['c', 'b', 'a'])
  })

  it('leaves out what has already been decided', () => {
    const listed = inboxList(
      [item('new', 3), item('done', 2, 'triaged'), item('gone', 1, 'archived')],
      null,
    )
    expect(listed.map((row) => row.id)).toEqual(['new'])
  })

  it('narrows to one kind when a kind is asked for', () => {
    const rows = [item('text', 3), item('link', 2, 'new', 'link'), item('voice', 1, 'new', 'voice')]
    expect(inboxList(rows, 'link').map((row) => row.id)).toEqual(['link'])
    expect(inboxList(rows, null)).toHaveLength(3)
  })
})

describe('a task conversion asks for a due date only when it is wanted (rule 4)', () => {
  it('carries the item and whether the date was asked for', () => {
    expect(taskConversion(item('a', 1), false)).toEqual({ from: 'a', dueDateAsked: false })
    expect(taskConversion(item('a', 1), true)).toEqual({ from: 'a', dueDateAsked: true })
  })
})

describe('a batch is bounded and reversible (rules 5 and 6)', () => {
  it('takes a hundred and reports what it refused', () => {
    const ids = Array.from({ length: BATCH_MAX_ITEMS + 3 }, (_, i) => `i${i}`)
    const batch = batchAction(ids)
    expect(batch.ids).toHaveLength(BATCH_MAX_ITEMS)
    expect(batch.refused).toBe(3)
    expect(batch.undo).toBe(true)
  })

  it('refuses nothing when the batch fits', () => {
    expect(batchAction(['a', 'b']).refused).toBe(0)
  })
})

describe('archive is reversible for thirty days and then it is not (rule 5)', () => {
  const day = 24 * 60 * 60 * 1000

  it('allows undo inside the window, including exactly on the last day', () => {
    expect(archiveUndoable(0, 1)).toBe(true)
    expect(archiveUndoable(0, ARCHIVE_REVERSIBLE_DAYS * day)).toBe(true)
  })

  it('refuses it one millisecond later', () => {
    expect(archiveUndoable(0, ARCHIVE_REVERSIBLE_DAYS * day + 1)).toBe(false)
  })
})
