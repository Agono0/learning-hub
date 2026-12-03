import { describe, expect, it } from 'vitest'
import { PageDoc, codePointOffset, diffText, mapOffset, utf16Offset } from '../src/collab-merge'

describe('diffText', () => {
  it('finds the changed middle', () => {
    expect(diffText('hello world', 'hello big world')).toEqual({
      index: 6,
      remove: 0,
      insert: 'big ',
    })
    expect(diffText('hello world', 'hello')).toEqual({ index: 5, remove: 6, insert: '' })
    expect(diffText('abc', 'axc')).toEqual({ index: 1, remove: 1, insert: 'x' })
    expect(diffText('same', 'same')).toBeNull()
  })

  it('counts emoji and Arabic as single code points', () => {
    expect(diffText('a😀b', 'a😀😀b')).toEqual({ index: 2, remove: 0, insert: '😀' })
    expect(diffText('مرحبا', 'مرحبا بك')).toEqual({ index: 5, remove: 0, insert: ' بك' })
  })

  it('applies through a PageDoc as the same text', () => {
    const doc = new PageDoc('A')
    doc.insertBlock(0, 'b')
    doc.insertText('b', 0, 'hello world')
    const next = 'hello 😀 brave world!'
    const c = diffText(doc.textOf('b'), next)!
    if (c.remove) doc.deleteText('b', c.index, c.remove)
    if (c.insert) doc.insertText('b', c.index, c.insert)
    expect(doc.textOf('b')).toBe(next)
  })
})

describe('mapOffset', () => {
  const change = { index: 3, remove: 2, insert: 'xyz' }
  it('keeps a caret before, shifts one after, and lands one inside at the end of the insert', () => {
    expect(mapOffset(1, change)).toBe(1)
    expect(mapOffset(3, change)).toBe(3)
    expect(mapOffset(4, change)).toBe(6)
    expect(mapOffset(5, change)).toBe(6)
    expect(mapOffset(9, change)).toBe(10)
  })
})

describe('offsets', () => {
  it('converts between code points and UTF-16 units', () => {
    expect(utf16Offset('a😀b', 2)).toBe(3)
    expect(codePointOffset('a😀b', 3)).toBe(2)
  })
})
