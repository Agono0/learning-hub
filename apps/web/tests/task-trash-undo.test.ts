/**
 * Trash and undo on the tasks page (S3-12, S3-13, S3-76).
 *
 * Two things to hold: a delete's snapshot reaches the store the trash view reads, and the entry the
 * toast shows is the entry the stack holds, carrying the same snapshot. A second undo path that
 * agreed with the toast today is the failure this guards.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { TrashEntry } from '@learning-hub/core/tasks'

/**
 * The stores are browser code, and this suite runs in the node environment like the rest of the web
 * tests, so the two storage objects are stubbed here rather than the suite being moved to jsdom.
 */
function stubStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => [...map.keys()][index] ?? null,
    removeItem: (key: string) => void map.delete(key),
    setItem: (key: string, value: string) => void map.set(key, value),
  }
}

;(globalThis as { window?: unknown }).window = {
  localStorage: stubStorage(),
  sessionStorage: stubStorage(),
}

const entry: TrashEntry = {
  taskId: 42,
  snapshot: { title: 'Write docs' },
  title: 'Write docs',
  deletedAt: '2026-12-02T00:00:00.000Z',
  deletedVia: 'task-row',
  raw: { task: { id: 42, title: 'Write docs' }, subtasks: [], attachments: [], tagIds: [] },
}

let trash: typeof import('@/lib/task-trash')
let undo: typeof import('@/lib/task-undo')

beforeEach(async () => {
  window.localStorage.clear()
  window.sessionStorage.clear()
  trash = await import('@/lib/task-trash')
  undo = await import('@/lib/task-undo')
})

describe('the trash store', () => {
  it('keeps a delete snapshot and drops it only when asked', () => {
    trash.putTrashEntry(entry, '2026-12-02')
    expect(trash.listTrashEntries('2026-12-02').map((row) => row.taskId)).toEqual([42])
    trash.removeTrashEntry(42)
    expect(trash.listTrashEntries('2026-12-02')).toEqual([])
  })

  it('purges an entry past the 30-day window on read', () => {
    trash.putTrashEntry(entry, '2026-12-02')
    expect(trash.listTrashEntries('2027-02-01')).toEqual([])
  })
})

describe('the undo stack', () => {
  it('holds the delete entry with its snapshot, so the toast and Ctrl+Z agree', () => {
    const stack = undo.pushTaskUndo(
      {
        op: { op: 'delete', taskId: 42, trashRef: '42' },
        label: 'Deleted "Write docs"',
        trash: entry,
      },
      '2026-12-02T00:00:01.000Z',
    )
    expect(stack[0].label).toBe('Deleted "Write docs"')
    expect(stack[0].trash).toEqual(entry)
    expect(undo.peekTaskUndo()?.trash).toEqual(entry)
  })

  it('pops newest first and stops when empty', () => {
    undo.pushTaskUndo(
      { op: { op: 'complete', taskId: 1 }, label: 'Completed "a"' },
      '2026-12-02T00:00:01.000Z',
    )
    undo.pushTaskUndo(
      { op: { op: 'reopen', taskId: 2 }, label: 'Reopened "b"' },
      '2026-12-02T00:00:02.000Z',
    )
    expect(undo.popTaskUndo()?.op).toEqual({ op: 'reopen', taskId: 2 })
    expect(undo.popTaskUndo()?.op).toEqual({ op: 'complete', taskId: 1 })
    expect(undo.popTaskUndo()).toBeNull()
  })

  it('ignores a stored entry with no op instead of crashing on it', () => {
    window.sessionStorage.setItem('lh:task-undo', JSON.stringify([{ label: 'broken' }]))
    expect(undo.listTaskUndo()).toEqual([])
  })
})
