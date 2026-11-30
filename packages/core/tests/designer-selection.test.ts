import { describe, expect, it } from 'vitest'
import {
  EMPTY_SELECTION,
  clearSelection,
  deleteSelection,
  isSelected,
  onScroll,
  pruneSelection,
  selectBlock,
  toggleBlock,
  undoDelete,
} from '../src/blocks/selection'
import { textToRuns } from '../src/blocks/text'
import type { Block } from '../src/blocks/tree'

function block(id: string, props: Record<string, unknown> = {}): Block {
  return {
    id,
    pageId: 'page-1',
    parentId: null,
    type: 'paragraph',
    props,
    text: textToRuns(`text ${id}`),
    position: id,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }
}
const page = () => ['a', 'b', 'c', 'd', 'e'].map((id) => block(id))
const edit = { editable: true }

describe('selection (DSG-15400)', () => {
  it('grows without clearing the first pick', () => {
    let s = selectBlock(EMPTY_SELECTION, 'a', { ...edit, extend: false })
    s = selectBlock(s, 'c', { ...edit, extend: true })
    expect(s.ids).toEqual(['a', 'c'])
    expect(isSelected(s, 'b')).toBe(false)
  })

  it('never selects on a page that cannot be edited', () => {
    expect(selectBlock(EMPTY_SELECTION, 'a', { editable: false, extend: false }).ids).toEqual([])
    expect(toggleBlock({ ids: ['a'] }, 'b', { editable: false }).ids).toEqual([])
  })

  it('toggles one block and keeps the others', () => {
    const s = toggleBlock({ ids: ['a', 'b'] }, 'a', edit)
    expect(s.ids).toEqual(['b'])
  })

  it('keeps the selection on scroll and clears on empty space', () => {
    const s = { ids: ['a'] }
    expect(onScroll(s)).toBe(s)
    expect(clearSelection().ids).toEqual([])
  })

  it('drops ids that left the page', () => {
    expect(pruneSelection({ ids: ['a', 'zz'] }, page()).ids).toEqual(['a'])
  })
})

describe('deleting a selection (DSG-15401)', () => {
  it('removes every selected block and keeps the one between them', () => {
    const r = deleteSelection(page(), { ids: ['a', 'c', 'e'] })
    expect(r.blocks.map((b) => b.id)).toEqual(['b', 'd'])
    expect(r.deletedIds).toEqual(['a', 'c', 'e'])
    expect(r.noticeKey).toBeNull()
  })

  it('keeps a locked block and gives one line', () => {
    const blocks = [block('a'), block('b', { locked: true }), block('c')]
    const r = deleteSelection(blocks, { ids: ['a', 'b', 'c'] })
    expect(r.blocks.map((b) => b.id)).toEqual(['b'])
    expect(r.keptLockedIds).toEqual(['b'])
    expect(r.noticeKey).toBe('designer.selection.lockedStayed')
    expect(r.selection.ids).toEqual(['b'])
  })

  it('leaves an empty page when every block goes, never deleting the page', () => {
    const r = deleteSelection(page(), { ids: ['a', 'b', 'c', 'd', 'e'] })
    expect(r.blocks).toEqual([])
    expect(r.noticeKey).toBeNull()
  })
})

describe('undo of a bulk delete (DSG-15402)', () => {
  it('puts every block back in its old place with the same id and content', () => {
    const original = page()
    const r = deleteSelection(original, { ids: ['a', 'c', 'e'] })
    const back = undoDelete(r.blocks, r.undo)
    expect(back.map((b) => b.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(back[2]).toBe(original[2])
  })

  it('does not bring back a block deleted in an earlier step', () => {
    const first = deleteSelection(page(), { ids: ['b'] })
    const second = deleteSelection(first.blocks, { ids: ['d'] })
    const back = undoDelete(second.blocks, second.undo)
    expect(back.map((b) => b.id)).toEqual(['a', 'c', 'd', 'e'])
  })

  it('writes nothing twice and changes nothing when there is nothing to restore', () => {
    const r = deleteSelection(page(), { ids: ['a'] })
    const once = undoDelete(r.blocks, r.undo)
    expect(undoDelete(once, r.undo).map((b) => b.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
    const none = deleteSelection(page(), { ids: [] })
    expect(undoDelete(none.blocks, none.undo)).toHaveLength(5)
  })
})
