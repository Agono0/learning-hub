import { describe, expect, it } from 'vitest'
import { ADD_BLOCK_KIND, addBlockCombo, addBlockTarget } from '../src/pages/add-block-shortcut'
import { DEFAULT_SHORTCUTS, detectConflicts, effectiveShortcuts } from '../src/tasks/shortcuts'

const page = (over: Partial<Parameters<typeof addBlockTarget>[0]> = {}) =>
  addBlockTarget({
    editable: true,
    blockCount: 3,
    currentId: 'b2',
    currentIndex: 1,
    focus: 'page',
    ...over,
  })

describe('a shortcut that adds a block (DSG-15300)', () => {
  it('adds a plain text block under the block the person is on', () => {
    expect(page()).toEqual({ kind: ADD_BLOCK_KIND, index: 2, place: 'below', focusNew: true })
    expect(ADD_BLOCK_KIND).toBe('paragraph')
  })

  it('never adds at the end of the page when a block is under the cursor', () => {
    expect(page({ currentIndex: 0, currentId: 'b1' })?.index).toBe(1)
  })

  it('does nothing on a page the person cannot edit', () => {
    expect(page({ editable: false })).toBeNull()
  })

  it('answers to its own combo and shows no conflict by default', () => {
    const effective = effectiveShortcuts({})
    expect(addBlockCombo(effective)).toBe('ctrl+enter')
    expect(detectConflicts({})).toEqual([])
    expect(DEFAULT_SHORTCUTS.some((b) => b.id === 'designer.add-block')).toBe(true)
  })
})

describe('a shortcut pressed inside a block text (DSG-15301)', () => {
  it('adds nothing in the middle of a block text', () => {
    expect(page({ focus: 'text', caretAtStart: false })).toBeNull()
  })

  it('adds a block above when the cursor is at the start of a block', () => {
    expect(page({ focus: 'text', caretAtStart: true })).toEqual({
      kind: ADD_BLOCK_KIND,
      index: 1,
      place: 'above',
      focusNew: true,
    })
  })

  it('takes no key while a letter is being composed', () => {
    expect(page({ focus: 'text', caretAtStart: true, composing: true })).toBeNull()
    expect(page({ composing: true })).toBeNull()
  })

  it('adds nothing in a code block or a table cell', () => {
    expect(page({ focus: 'code' })).toBeNull()
    expect(page({ focus: 'cell' })).toBeNull()
  })
})

describe('a shortcut on a page with no blocks (DSG-15303)', () => {
  it('adds the first block and puts the cursor in it', () => {
    expect(page({ blockCount: 0, currentId: null, currentIndex: -1 })).toEqual({
      kind: ADD_BLOCK_KIND,
      index: 0,
      place: 'first',
      focusNew: true,
    })
  })

  it('adds a second block under the first on a second press', () => {
    expect(page({ blockCount: 1, currentId: 'b1', currentIndex: 0 })?.index).toBe(1)
  })

  it('leaves a page the person cannot edit empty', () => {
    expect(page({ blockCount: 0, currentId: null, currentIndex: -1, editable: false })).toBeNull()
  })
})
