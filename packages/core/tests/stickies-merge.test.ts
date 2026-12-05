/** Sticky sync and merge (COL-1014). */
import { describe, expect, it } from 'vitest'
import { changedFields, mergeRecords, splitByKnownBlocks, type StickyRecord } from '../src/stickies/merge'

const a: StickyRecord = {
  id: 's1',
  pageId: 'p1',
  fields: {
    text: { value: 'phone', at: 10, author: 'u1' },
    colorIndex: { value: 1, at: 50, author: 'u1' },
  },
}
const b: StickyRecord = {
  id: 's1',
  pageId: 'p1',
  fields: {
    text: { value: 'laptop', at: 20, author: 'u2' },
    resolved: { value: true, at: 5, author: 'u2' },
  },
}

describe('COL 1014 sticky sync and merge', () => {
  it('fields merge per field by last writer', () => {
    const m = mergeRecords(a, b)
    expect(m.fields.text?.value).toBe('laptop')
    expect(m.fields.colorIndex?.value).toBe(1)
    expect(m.fields.resolved?.value).toBe(true)
  })

  it('text merges as one field, so the later text wins whole', () => {
    const m = mergeRecords(b, a)
    expect(m.fields.text?.value).toBe('laptop')
  })

  it('the payload carries changed fields only', () => {
    const after: StickyRecord = { ...a, fields: { ...a.fields, colorIndex: { value: 3, at: 60, author: 'u1' } } }
    expect(Object.keys(changedFields(a, after))).toEqual(['colorIndex'])
  })

  it('a sticky on an unknown block waits until the block arrives', () => {
    const pending = [
      { stickyId: 's1', blockId: 'b1' },
      { stickyId: 's2', blockId: 'b9' },
    ]
    const split = splitByKnownBlocks(pending, new Set(['b1']))
    expect(split.ready.map((p) => p.stickyId)).toEqual(['s1'])
    expect(split.waiting.map((p) => p.stickyId)).toEqual(['s2'])
  })

  it('records with different ids cannot be merged', () => {
    expect(() => mergeRecords(a, { ...b, id: 'other' })).toThrow()
  })
})
