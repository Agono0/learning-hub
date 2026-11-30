/**
 * Footnote references, definitions and numbering (PR-A, lane IDE).
 */
import { describe, expect, it } from 'vitest'
import {
  collectFootnotes,
  findFootnoteRefs,
  parseFootnoteDefinitionLine,
} from '../src/blocks/footnotes'

describe('parseFootnoteDefinitionLine', () => {
  it('reads a definition with up to three leading spaces', () => {
    expect(parseFootnoteDefinitionLine('[^a]: first')).toEqual({ label: 'a', body: 'first' })
    expect(parseFootnoteDefinitionLine('   [^a]: indented')).toEqual({
      label: 'a',
      body: 'indented',
    })
    expect(parseFootnoteDefinitionLine('    [^a]: code block')).toBeNull()
  })

  it('keeps an empty body and Arabic labels', () => {
    expect(parseFootnoteDefinitionLine('[^a]:')).toEqual({ label: 'a', body: '' })
    expect(parseFootnoteDefinitionLine('[^هامش]: ملاحظة')).toEqual({
      label: 'هامش',
      body: 'ملاحظة',
    })
  })

  it('rejects references (no colon) and labels with spaces', () => {
    expect(parseFootnoteDefinitionLine('[^a]')).toBeNull()
    expect(parseFootnoteDefinitionLine('[^a b]: no')).toBeNull()
  })
})

describe('findFootnoteRefs', () => {
  it('finds refs in order with their offsets', () => {
    const refs = findFootnoteRefs('one [^a] two [^b]')
    expect(refs).toEqual([
      { label: 'a', index: 4 },
      { label: 'b', index: 13 },
    ])
  })

  it('skips an escaped ref but keeps a doubly escaped one', () => {
    expect(findFootnoteRefs('a \\[^x] b')).toEqual([])
    expect(findFootnoteRefs('a \\\\[^x] b')).toEqual([{ label: 'x', index: 4 }])
  })
})

describe('collectFootnotes', () => {
  it('numbers by first reference order, not by label or definition order', () => {
    const entries = collectFootnotes('see [^b] then [^a]\n\n[^a]: A\n[^b]: B')
    expect(entries.map((e) => [e.label, e.n])).toEqual([
      ['b', 1],
      ['a', 2],
    ])
    expect(entries[0].body).toBe('B')
  })

  it('counts repeat references and reports undefined labels', () => {
    const entries = collectFootnotes('x [^a] y [^a] z [^ghost]')
    expect(entries).toEqual([
      { label: 'a', n: 1, refCount: 2, body: null, defLine: null },
      { label: 'ghost', n: 2, refCount: 1, body: null, defLine: null },
    ])
  })

  it('appends unreferenced definitions in document order', () => {
    const entries = collectFootnotes('[^used]: u\n[^lonely]: l\n\ntext [^used]')
    expect(entries.map((e) => e.label)).toEqual(['used', 'lonely'])
    expect(entries[1].refCount).toBe(0)
  })

  it('ignores refs and definitions inside fenced code', () => {
    const md = '```\n[^a]: not a def\nand [^b] not a ref\n```\n\nreal [^c]\n\n[^c]: yes'
    const entries = collectFootnotes(md)
    expect(entries.map((e) => e.label)).toEqual(['c'])
  })

  it('lets the first duplicate definition win', () => {
    const entries = collectFootnotes('[^a]: first\n[^a]: second\n\nref [^a]')
    expect(entries).toEqual([{ label: 'a', n: 1, refCount: 1, body: 'first', defLine: 0 }])
  })

  it('handles CRLF documents', () => {
    const entries = collectFootnotes('text [^a]\r\n\r\n[^a]: body')
    expect(entries[0]).toMatchObject({ label: 'a', n: 1, body: 'body', defLine: 2 })
  })
})
