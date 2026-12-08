import { describe, expect, it } from 'vitest'
import {
  COLUMN_MIN_RATIO,
  columnBodyLineOffset,
  equalRatios,
  newColumnsMarkdown,
  normalizeRatios,
  parseColumns,
  resizeColumns,
  setColumnBody,
  setColumnBodyKeepingShape,
  setColumnRatios,
  shouldDissolve,
} from '../src/blocks/columns'
import { joinSegments, splitSegments } from '../src/blocks/live-preview'
import { ar } from '../src/i18n/catalogs/ar'

const LIST = '<!--lh:block {"type":"column_list","props":{}}-->'
const col = (r: number) => `  <!--lh:block {"type":"column","props":{"ratio":${r}}}-->`
const doc = `${LIST}\n${col(0.4)}\n    - a\n    - b\n${col(0.6)}\n    نص عربي`

describe('columns segments', () => {
  it('keeps the list, its columns and their blocks in one segment', () => {
    const md = `intro\n${doc}\n\nafter`
    const segs = splitSegments(md)
    expect(segs.map((s) => s.kind)).toEqual(['paragraph', 'columns', 'blank', 'paragraph'])
    expect(segs[1]!.text).toBe(doc)
    expect(joinSegments(segs)).toBe(md)
  })

  it('parses ratios and dedents each column body', () => {
    expect(parseColumns(doc)).toEqual({
      columns: [
        { ratio: 0.4, body: '- a\n- b' },
        { ratio: 0.6, body: 'نص عربي' },
      ],
    })
    expect(parseColumns('plain')).toBeNull()
  })

  it('repairs missing or bad ratios and caps the list at six columns', () => {
    const bad = `${LIST}\n  <!--lh:block {"type":"column","props":{}}-->\n    x\n${col(0)}\n    y`
    expect(parseColumns(bad)!.columns.map((c) => c.ratio)).toEqual([0.5, 0.5])
    const seven = [LIST, ...Array.from({ length: 7 }, () => col(0.14) + '\n    z')].join('\n')
    expect(parseColumns(seven)!.columns).toHaveLength(6)
  })
})

describe('column ratios', () => {
  it('builds equal ratios that sum to 1', () => {
    for (const n of [2, 3, 6]) {
      const r = equalRatios(n)
      expect(r).toHaveLength(n)
      expect(r.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6)
    }
  })

  it('normalizes to the 15 percent floor and a sum of 1', () => {
    const r = normalizeRatios([0.02, 0.5, 0.48])
    expect(Math.min(...r)).toBeGreaterThanOrEqual(COLUMN_MIN_RATIO - 1e-9)
    expect(r.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6)
    expect(normalizeRatios([NaN, -1])).toEqual([0.5, 0.5])
  })

  it('resizes two neighbours and stops at the floor', () => {
    expect(resizeColumns([0.5, 0.5], 0, 0.1)).toEqual([0.6, 0.4])
    expect(resizeColumns([0.5, 0.5], 0, 0.9)).toEqual([0.85, 0.15])
    expect(resizeColumns([0.5, 0.5], 0, -0.9)).toEqual([0.15, 0.85])
    expect(resizeColumns([0.3, 0.3, 0.4], 1, 0.05)).toEqual([0.3, 0.35, 0.35])
    expect(resizeColumns([0.5, 0.5], 1, 0.1)).toEqual([0.5, 0.5])
  })

  it('rewrites only the ratio lines', () => {
    const out = setColumnRatios(doc, [0.25, 0.75])
    expect(parseColumns(out)!.columns.map((c) => c.ratio)).toEqual([0.25, 0.75])
    expect(
      out
        .split('\n')
        .filter((l) => !l.includes('column"'))
        .join('\n'),
    ).toBe(
      doc
        .split('\n')
        .filter((l) => !l.includes('column"'))
        .join('\n'),
    )
  })

  it('dissolves below two columns and inserts a valid new list', () => {
    expect(shouldDissolve(1)).toBe(true)
    expect(shouldDissolve(2)).toBe(false)
    const md = newColumnsMarkdown(3)
    expect(splitSegments(md)[0]!.kind).toBe('columns')
    expect(parseColumns(md)!.columns.map((c) => c.ratio)).toEqual([0.333, 0.333, 0.334])
  })
})

describe('column strings', () => {
  it('has Arabic text for every key', () => {
    for (const k of ['group', 'column', 'resize', 'empty'])
      expect(ar[`editor.render.columns.${k}`]).toMatch(/[\u0600-\u06FF]/)
  })
})

/**
 * A realistic list: a nested callout and a nested task list in the first column, a nested toggle
 * with props on its carrier line and two paragraphs in the second (#4733).
 */
const REAL = [
  LIST,
  col(0.5),
  '    > [!note] Read this',
  '    > quoted body',
  '',
  '    - [ ] first task',
  '    - [x] second task',
  col(0.5),
  '    <!--lh:block {"type":"toggle","props":{"open":true}}-->Details',
  '      child line inside the toggle',
  '',
  '    First paragraph',
  '',
  '    Second paragraph',
].join('\n')

describe('setColumnBody', () => {
  it('returns the source byte-identical for every column whose body is unchanged', () => {
    const parsed = parseColumns(REAL)!
    expect(parsed.columns).toHaveLength(2)
    parsed.columns.forEach((c, i) => {
      expect(setColumnBody(REAL, i, c.body)).toBe(REAL)
    })
  })

  it('changes one character in one column and nothing else', () => {
    const parsed = parseColumns(REAL)!
    const next = setColumnBody(REAL, 0, parsed.columns[0]!.body.replace('[ ]', '[x]'))
    expect(next).toBe(REAL.replace('- [ ] first task', '- [x] first task'))
    expect(next.length).toBe(REAL.length)
    expect(next.split('\n').length).toBe(REAL.split('\n').length)
  })

  it('keeps every carrier line and every other column', () => {
    const parsed = parseColumns(REAL)!
    const next = setColumnBody(
      REAL,
      1,
      parsed.columns[1]!.body.replace('First paragraph', 'Changed'),
    )
    const carriers = (s: string) => s.split('\n').filter((l) => l.includes('"type":"column"'))
    expect(carriers(next)).toEqual(carriers(REAL))
    expect(next).toBe(REAL.replace('First paragraph', 'Changed'))
    expect(parseColumns(next)!.columns[1]!.body).toContain('Changed')
    expect(parseColumns(next)!.columns[0]!.body).toBe(parsed.columns[0]!.body)
  })

  it('ignores an index the list does not have', () => {
    expect(setColumnBody(REAL, 2, 'x')).toBe(REAL)
    expect(setColumnBody(REAL, -1, 'x')).toBe(REAL)
  })
})

describe('setColumnBodyKeepingShape', () => {
  it('writes the one column when the list still parses the same way', () => {
    const parsed = parseColumns(REAL)!
    expect(
      setColumnBodyKeepingShape(REAL, 0, parsed.columns[0]!.body.replace('[ ]', '[x]')),
    ).toBe(REAL.replace('- [ ] first task', '- [x] first task'))
  })

  it('refuses a body that would parse as one column more than the list has', () => {
    // Bodies two spaces in: that is the indent a `column` carrier is read at, so the second line of
    // this write lands where `parseColumns` would see a third column.
    const shallow = [LIST, col(0.5), '  - a', '  - b', col(0.5), '  - c'].join('\n')
    const carrier = '<!--lh:block {"type":"column","props":{"ratio":0.5}}-->'
    expect(parseColumns(shallow)!.columns).toHaveLength(2)
    expect(setColumnBodyKeepingShape(shallow, 0, `- a\n${carrier}`)).toBeNull()
    expect(setColumnBodyKeepingShape(shallow, 0, '- changed\n- b')).toBe(
      shallow.replace('  - a', '  - changed'),
    )
  })

  it('refuses an index the list does not have, and a source that is not a list', () => {
    expect(setColumnBodyKeepingShape(REAL, 2, 'x')).toBeNull()
    expect(setColumnBodyKeepingShape('plain', 0, 'x')).toBeNull()
  })
})

describe('columnBodyLineOffset', () => {
  it('points at the first character of a body line', () => {
    const offset = columnBodyLineOffset(REAL, 0, 0)!
    expect(REAL.slice(offset).startsWith('> [!note] Read this')).toBe(true)
    const last = columnBodyLineOffset(REAL, 1, 3)!
    expect(REAL.slice(last).startsWith('Second paragraph')).toBe(true)
  })

  it('answers null for a line the column does not have, and for a source that is not a list', () => {
    expect(columnBodyLineOffset(REAL, 0, 99)).toBeNull()
    expect(columnBodyLineOffset(REAL, 5, 0)).toBeNull()
    expect(columnBodyLineOffset('plain', 0, 0)).toBeNull()
  })
})
