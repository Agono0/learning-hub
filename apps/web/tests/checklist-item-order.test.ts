/**
 * A checklist block draws its items in page order (spec 06.97, DSG-9700 rule 3).
 *
 * The body order is `compareSiblings`: base-62 positions compared as plain strings, so a key past
 * 'Z' ('a01') sorts after 'I'. A collator orders those two the other way, which would draw the
 * checklist in an order the body it belongs to never shows.
 */
import { describe, expect, it } from 'vitest'
import { toItems } from '@/components/pages/designer/use-checklist-block'

const item = (id: string, position: string, over: Record<string, unknown> = {}) => ({
  id,
  type: 'to_do',
  parentId: 'list',
  props: {},
  text: [{ t: id }],
  position,
  deletedAt: null,
  ...over,
})

describe('checklist item order', () => {
  it('draws the items in page order, where a01 comes after I', () => {
    const items = toItems([item('late', 'a01'), item('early', 'I')], 'list')
    expect(items.map((row) => row.id)).toEqual(['early', 'late'])
  })

  it('draws two items that share a position in id order, not the order they were added', () => {
    // A merge can leave two items at one key (BLK-004). The tie-break is the item id, so the list
    // does not reorder itself depending on which item arrived first.
    const items = toItems([item('b-second', 'a0'), item('a-first', 'a0')], 'list')
    expect(items.map((row) => row.id)).toEqual(['a-first', 'b-second'])
  })

  it('draws only the items of this checklist, and none that were deleted', () => {
    const items = toItems(
      [
        item('kept', 'I'),
        item('elsewhere', 'J', { parentId: 'other' }),
        item('heading', 'K', { type: 'heading' }),
        item('gone', 'L', { deletedAt: 5 }),
      ],
      'list',
    )
    expect(items.map((row) => row.id)).toEqual(['kept'])
  })
})
