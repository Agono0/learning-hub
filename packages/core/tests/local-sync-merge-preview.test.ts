/**
 * Merge preview (spec 26 LSYN-006, LSYN-033).
 *
 * The preview is a prediction, so what it must never do is disagree with the merge in a way that
 * misleads: an insert is a row the peer has and this device does not, a conflict is a prose field
 * changed on both sides inside the window, and a row with no clock is never guessed into one.
 */
import { describe, expect, it } from 'vitest'
import {
  previewMerge,
  previewRowClock,
  previewRowId,
  summarizeChangeSet,
  PREVIEW_WINDOW_MS,
} from '../src/local-sync/merge-preview'

const T = Date.parse('2026-12-02T00:00:00.000Z')

function set(tables: Record<string, Record<string, unknown>[]>) {
  return { tables }
}

describe('previewRowId and previewRowClock', () => {
  it('reads the id from id, uuid or key and nothing else', () => {
    expect(previewRowId({ id: 'a' })).toBe('a')
    expect(previewRowId({ uuid: 'b' })).toBe('b')
    expect(previewRowId({ key: 'c' })).toBe('c')
    expect(previewRowId({ id: 7 })).toBe('7')
    expect(previewRowId({ name: 'no identity' })).toBeNull()
  })

  it('reads a clock from the known columns, numbers or ISO strings', () => {
    expect(previewRowClock({ hlc: T })).toBe(T)
    expect(previewRowClock({ updated_at: new Date(T).toISOString() })).toBe(T)
    expect(previewRowClock({ created_at: 'not a date' })).toBeNull()
    expect(previewRowClock({ title: 'x' })).toBeNull()
  })
})

describe('previewMerge', () => {
  it('counts a peer row this device does not have as an insert', () => {
    const preview = previewMerge(set({}), set({ notes: [{ id: 'n1', title: 'x' }] }))
    expect(preview.totals).toEqual({ inserts: 1, updates: 0, unchanged: 0, conflicts: 0 })
    expect(preview.needsAttention).toBe(false)
  })

  it('counts an identical row as unchanged and a differing one as an update', () => {
    const local = set({
      notes: [
        { id: 'n1', title: 'same' },
        { id: 'n2', title: 'mine' },
      ],
    })
    const incoming = set({
      notes: [
        { id: 'n1', title: 'same' },
        { id: 'n2', title: 'theirs' },
      ],
    })
    const preview = previewMerge(local, incoming)
    expect(preview.totals).toMatchObject({ inserts: 0, updates: 1, unchanged: 1 })
  })

  it('surfaces a same-window prose conflict and leaves a wider one as a plain update', () => {
    const local = set({
      notes: [{ id: 'n1', title: 'mine', updated_at: new Date(T).toISOString() }],
    })
    const close = previewMerge(
      local,
      set({
        notes: [
          {
            id: 'n1',
            title: 'theirs',
            updated_at: new Date(T + PREVIEW_WINDOW_MS - 1).toISOString(),
          },
        ],
      }),
    )
    expect(close.totals.conflicts).toBe(1)
    expect(close.needsAttention).toBe(true)
    expect(close.tables[0].conflicts[0]).toMatchObject({ field: 'title', sameWindow: true })

    const far = previewMerge(
      local,
      set({
        notes: [
          {
            id: 'n1',
            title: 'theirs',
            updated_at: new Date(T + PREVIEW_WINDOW_MS * 4).toISOString(),
          },
        ],
      }),
    )
    expect(far.totals.conflicts).toBe(1)
    expect(far.needsAttention).toBe(false)
  })

  it('never calls a non-prose field a conflict', () => {
    const local = set({ notes: [{ id: 'n1', pinned: 0, updated_at: T }] })
    const incoming = set({ notes: [{ id: 'n1', pinned: 1, updated_at: T }] })
    const preview = previewMerge(local, incoming)
    expect(preview.totals.conflicts).toBe(0)
    expect(preview.totals.updates).toBe(1)
  })

  it('does not invent a same-window conflict when a side has no clock', () => {
    const local = set({ notes: [{ id: 'n1', title: 'mine' }] })
    const incoming = set({ notes: [{ id: 'n1', title: 'theirs', updated_at: T }] })
    const preview = previewMerge(local, incoming)
    expect(preview.tables[0].conflicts[0]).toMatchObject({ localAt: null, sameWindow: false })
    expect(preview.needsAttention).toBe(false)
  })

  it('reports nothing for a change set with no tables', () => {
    expect(previewMerge(null, undefined)).toEqual({
      tables: [],
      totals: { inserts: 0, updates: 0, unchanged: 0, conflicts: 0 },
      needsAttention: false,
    })
  })
})

describe('summarizeChangeSet', () => {
  it('counts rows per table and in total', () => {
    const summary = summarizeChangeSet(
      set({ notes: [{ id: 'a' }, { id: 'b' }], cards: [{ id: 'c' }] }),
    )
    expect(summary.totals).toEqual({ tables: 2, rows: 3 })
    expect(summary.tables).toEqual([
      { table: 'cards', rows: 1 },
      { table: 'notes', rows: 2 },
    ])
  })
})
