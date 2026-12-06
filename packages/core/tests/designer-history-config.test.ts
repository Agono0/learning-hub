import { describe, expect, it } from 'vitest'
import {
  HISTORY_LIMIT,
  emptyHistory,
  entryLabel,
  makeConfigEntry,
  pushEntry,
  redoEntry,
  refetchOnUndo,
  undoAnnouncement,
  undoEntry,
  type ConfigEntry,
} from '../src/designer/history-config'

const before = { title: 'Reading list', columns: 3, density: 'calm', source: 'none' }
const after = { title: 'Read later', columns: 5, density: 'calm', source: 'none' }

function entry(overrides: Partial<Parameters<typeof makeConfigEntry>[0]> = {}): ConfigEntry {
  const made = makeConfigEntry({
    widgetId: 'w-1',
    widgetTitle: 'Due cards',
    before,
    after,
    bindingKeys: ['source'],
    ...overrides,
  })
  if (!made) throw new Error('expected an entry')
  return made
}

describe('settings history (DSG-607)', () => {
  it('makes one entry per save covering every field that moved', () => {
    const made = entry()
    expect(made.fields).toEqual(['title', 'columns'])
    expect(made.kind).toBe('config')
  })

  it('makes no entry when nothing moved', () => {
    expect(
      makeConfigEntry({ widgetId: 'w-1', widgetTitle: 'Due cards', before, after: { ...before } }),
    ).toBeNull()
  })

  it('restores the earlier config exactly on undo, and the later one on redo', () => {
    const stack = pushEntry(emptyHistory(), entry())
    const undone = undoEntry(stack)
    expect(undone.config).toEqual(before)
    expect(undone.stack.entries).toHaveLength(0)
    const redone = redoEntry(undone.stack)
    expect(redone.config).toEqual(after)
    expect(redone.stack.entries).toHaveLength(1)
  })

  it('clears the redo branch when a later save lands', () => {
    const first = entry()
    const undone = undoEntry(pushEntry(emptyHistory(), first))
    expect(undone.stack.redo).toHaveLength(1)
    const second = pushEntry(undone.stack, entry({ after: { ...before, columns: 6 } }))
    expect(second.redo).toHaveLength(0)
  })

  it('keeps fifty entries', () => {
    let stack = emptyHistory()
    for (let index = 0; index < HISTORY_LIMIT + 5; index += 1)
      stack = pushEntry(stack, entry({ after: { ...before, title: `list ${index}` } }))
    expect(stack.entries).toHaveLength(HISTORY_LIMIT)
  })

  it('labels the entry with the widget and the field count', () => {
    // The count is a number, not "2": both keys are plural blocks in Arabic, and a plural block
    // selects its form from a number (a string throws in packages/core/src/i18n/plural.ts).
    expect(entryLabel(entry())).toEqual({
      key: 'designer.history.config',
      params: { widget: 'Due cards', count: 2 },
    })
    expect(undoAnnouncement(entry())).toEqual({
      key: 'designer.history.undid',
      params: { widget: 'Due cards', count: 2 },
    })
  })

  it('refetches only a binding whose value changed', () => {
    expect(refetchOnUndo(entry())).toEqual([])
    expect(refetchOnUndo(entry({ after: { ...before, source: 'tasks-db' } }))).toEqual(['source'])
  })

  it('does nothing when there is nothing to undo or redo', () => {
    expect(undoEntry(emptyHistory()).config).toBeNull()
    expect(redoEntry(emptyHistory()).config).toBeNull()
  })
})
