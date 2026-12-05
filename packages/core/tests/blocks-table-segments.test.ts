import { describe, expect, it } from 'vitest'
import { joinSegments, parseTable, splitSegments } from '../src/blocks/index'

const TABLE = ['| Name | Count |', '| :--- | ---: |', '| apples | 3 |', '| pears | 12 |'].join('\n')

describe('table segments', () => {
  it('cuts a header, a delimiter row and body rows into one table segment', () => {
    const md = `# List\n\n${TABLE}\n\nafter`
    const segs = splitSegments(md)
    expect(segs.map((s) => s.kind)).toEqual(['heading', 'blank', 'table', 'blank', 'paragraph'])
    expect(segs[2]!.text).toBe(TABLE)
  })

  it('round trips with the table in place', () => {
    const md = `intro\n${TABLE}\ntail`
    expect(joinSegments(splitSegments(md))).toBe(md)
  })

  it('leaves a pipe line without a delimiter row as a paragraph', () => {
    expect(splitSegments('a | b\nc | d').map((s) => s.kind)).toEqual(['paragraph'])
  })

  it('ends the table at the first line without a pipe', () => {
    const segs = splitSegments(`${TABLE}\nplain`)
    expect(segs[0]!.kind).toBe('table')
    expect(segs[1]!.kind).toBe('paragraph')
  })

  it('reads header, alignment and rows, padding short rows', () => {
    const t = parseTable(`${TABLE}\n| only |`)
    expect(t).not.toBeNull()
    expect(t!.header).toEqual(['Name', 'Count'])
    expect(t!.align).toEqual(['start', 'end'])
    expect(t!.rows).toEqual([
      ['apples', '3'],
      ['pears', '12'],
      ['only', ''],
    ])
  })

  it('centres a column with colons on both sides and leaves a plain column unaligned', () => {
    const t = parseTable(['| a | b | c |', '| :-: | --- | :-- |', '| 1 | 2 | 3 |'].join('\n'))
    expect(t!.align).toEqual(['center', null, 'start'])
  })

  it('keeps an escaped pipe inside a cell', () => {
    const t = parseTable(['| a | b |', '| --- | --- |', '| x \\| y | z |'].join('\n'))
    expect(t!.rows[0]).toEqual(['x | y', 'z'])
  })

  it('accepts a table without outer pipes', () => {
    const t = parseTable(['a | b', '--- | ---', '1 | 2'].join('\n'))
    expect(t!.header).toEqual(['a', 'b'])
    expect(t!.rows).toEqual([['1', '2']])
  })

  it('returns null when there is no delimiter row', () => {
    expect(parseTable('| a | b |')).toBeNull()
    expect(parseTable('plain text')).toBeNull()
  })

  it('still splits a table that sits right under a heading', () => {
    expect(splitSegments(`## T\n${TABLE}`).map((s) => s.kind)).toEqual(['heading', 'table'])
  })
})
