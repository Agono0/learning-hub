import { describe, expect, it } from 'vitest'
import {
  addItem,
  createList,
  listsWithDoc,
  mergeLists,
  reorder,
  setItemNote,
} from '../src/lists/create'

const AT = new Date('2026-12-02T09:00:00Z')

describe('a list (RLE-001 rules 1 to 4)', () => {
  it('starts with a trimmed title and note and no items', () => {
    const list = createList('l1', '  Week 1  ', '  read twice  ', AT)
    expect(list.title).toBe('Week 1')
    expect(list.notes).toBe('read twice')
    expect(list.items).toEqual([])
  })

  it('adds a document once, not twice', () => {
    const once = addItem(createList('l1', 'A', '', AT), 'doc1', AT)
    expect(addItem(once, 'doc1', AT).items).toHaveLength(1)
  })

  it('keeps a document in as many lists as the reader put it in', () => {
    const a = addItem(createList('l1', 'A', '', AT), 'doc1', AT)
    const b = addItem(createList('l2', 'B', '', AT), 'doc1', AT)
    expect(listsWithDoc([a, b], 'doc1')).toEqual(['l1', 'l2'])
  })

  it('reorders one entry and leaves the rest in order', () => {
    let list = createList('l1', 'A', '', AT)
    for (const id of ['d1', 'd2', 'd3']) list = addItem(list, id, AT)
    expect(reorder(list, 'd3', 0, AT).items.map((item) => item.docId)).toEqual(['d3', 'd1', 'd2'])
    expect(reorder(list, 'd1', 99, AT).items.map((item) => item.docId)).toEqual(['d2', 'd3', 'd1'])
  })

  it('stores an emptied note as an empty string', () => {
    let list = addItem(createList('l1', 'A', '', AT), 'd1', AT)
    list = setItemNote(list, 'd1', '  a line  ', AT)
    expect(list.items[0]!.note).toBe('a line')
    expect(setItemNote(list, 'd1', '   ', AT).items[0]!.note).toBe('')
  })
})

describe('two devices (RLE-001 rule 5)', () => {
  it('keeps the later list whole', () => {
    const early = addItem(createList('l1', 'A', '', AT), 'd1', AT)
    const late = addItem(
      createList('l1', 'A', '', new Date('2026-12-02T10:00:00Z')),
      'd2',
      new Date('2026-12-02T10:00:00Z'),
    )
    expect(mergeLists(early, late)).toBe(late)
    expect(mergeLists(late, early)).toBe(late)
  })
})
