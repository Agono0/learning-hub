/**
 * Document outline (PR-A): extraction rules, offsets, the active heading, and parity with
 * the headings `importMarkdown` produces from the same text.
 */
import { describe, expect, it } from 'vitest'
import {
  activeOutlineIndex,
  defaultRegistry,
  extractOutline,
  importMarkdown,
  toPlainText,
} from '../src/blocks'

let n = 0
const importedHeadings = (md: string) => {
  n = 0
  const { blocks } = importMarkdown(defaultRegistry, md, {
    pageId: 'p1',
    newId: () => `b${String(++n).padStart(6, '0')}`,
    now: 1,
  })
  return blocks
    .filter((b) => b.type === 'heading')
    .map((b) => ({
      level: Number((b.props as { level?: number }).level),
      text: toPlainText(b.text).replace(/\s+/g, ' ').trim(),
    }))
}

describe('extractOutline', () => {
  it('returns nothing for empty text and for text without headings', () => {
    expect(extractOutline('')).toEqual([])
    expect(extractOutline('plain\n\n- item\n1. one')).toEqual([])
  })

  it('reads levels 1 to 3 and ignores #### and a marker without a space', () => {
    const items = extractOutline('# One\n## Two\n### Three\n#### Four\n#Five\n####### Six')
    expect(items.map((i) => [i.level, i.text])).toEqual([
      [1, 'One'],
      [2, 'Two'],
      [3, 'Three'],
    ])
    expect(items.map((i) => i.index)).toEqual([0, 1, 2])
  })

  it('gives offsets that select the title text', () => {
    const md = 'intro\n\n## Second part\ntext'
    const [h] = extractOutline(md)
    expect(md.slice(h.from, h.to)).toBe('Second part')
    expect(md.slice(h.start, h.start + 2)).toBe('##')
    expect(h.line).toBe(2)
  })

  it('keeps real offsets with CRLF and CR line breaks', () => {
    const crlf = '# A\r\n\r\n## B\r\nx'
    const items = extractOutline(crlf)
    expect(items.map((i) => crlf.slice(i.from, i.to))).toEqual(['A', 'B'])
    const cr = '# A\r## B'
    expect(extractOutline(cr).map((i) => cr.slice(i.from, i.to))).toEqual(['A', 'B'])
  })

  it('skips fenced code, equations and quote groups', () => {
    const md = [
      '# Real',
      '```',
      '# not a heading',
      '```',
      '$$',
      '# nor this',
      '$$',
      '> # quoted',
      '> text',
      '## After',
    ].join('\n')
    expect(extractOutline(md).map((i) => i.text)).toEqual(['Real', 'After'])
  })

  it('does not end a fence on a shorter fence and handles a fence that never closes', () => {
    expect(extractOutline('````\n```\n# inside\n````\n# out').map((i) => i.text)).toEqual(['out'])
    expect(extractOutline('# a\n```\n# open forever')).toHaveLength(1)
  })

  it('strips inline Markdown and the block carrier from the title', () => {
    const md =
      '# **Bold** and `code` <!--lh:block {"type":"heading"}--> tail\n## <!--lh:block {"type":"heading","props":{"level":2}}-->Titled'
    const items = extractOutline(md)
    expect(items[1].text).toBe('Titled')
    expect(items[0].text.startsWith('Bold and code')).toBe(true)
  })

  it('treats a carrier alone on a line as no heading', () => {
    expect(extractOutline('<!--lh:block {"type":"paragraph"}-->\n# H')).toHaveLength(1)
  })

  it('follows a trailing backslash onto the next line and ends the range there', () => {
    const md = '# Long \\\ntitle\n## Next'
    const items = extractOutline(md)
    expect(items.map((i) => i.text)).toEqual(['Long title', 'Next'])
    expect(md.slice(items[0].from, items[0].to)).toBe('Long \\\ntitle')
  })

  it('does not read a heading that is the continuation of a paragraph line', () => {
    expect(extractOutline('text \\\n# swallowed\n## Seen').map((i) => i.text)).toEqual(['Seen'])
  })

  it('reports indent depth', () => {
    const [a, b] = extractOutline('# top\n    ## nested')
    expect([a.depth, b.depth]).toEqual([0, 2])
  })

  it('keeps empty headings with empty text', () => {
    expect(extractOutline('# \n## x').map((i) => i.text)).toEqual(['', 'x'])
  })

  it('handles Arabic titles and offsets in UTF-16 units', () => {
    const md = '# مرحبا بالعالم\n## الدرس الأول 📚\nنص'
    const items = extractOutline(md)
    expect(items.map((i) => md.slice(i.from, i.to))).toEqual(['مرحبا بالعالم', 'الدرس الأول 📚'])
    expect(items[1].text).toBe('الدرس الأول 📚')
  })

  it('matches the headings importMarkdown reads, in order', () => {
    const corpus = [
      '# A\n\ntext\n\n## B\n- item\n### C',
      '```\n# x\n```\n# y\n$$\n# z\n$$\n## w',
      '> # q\n# after quote',
      'para \\\n# not a heading\n# heading',
      '- bullet\n# H1\n    ## nested\n1. one\n## H2',
      '# مقدمة\n## تفاصيل\n### خاتمة',
      '# \n## empty above',
      '# a \\\nb \\\nc\n## d',
      '# <!--lh:block {"type":"heading","props":{"level":3}}-->carried\n# plain',
      '# <!--lh:block {"type":"paragraph"}-->not a heading\n## real',
      '> [!note] callout\n> # no\n# yes',
    ]
    for (const md of corpus) {
      const mine = extractOutline(md).map((i) => ({ level: i.level, text: i.text }))
      expect(mine, md).toEqual(importedHeadings(md))
    }
  })
})

describe('activeOutlineIndex', () => {
  const md = 'intro\n# A\ntext\n## B\nmore\n# C'
  const items = extractOutline(md)
  it('is -1 before the first heading and for an empty outline', () => {
    expect(activeOutlineIndex(items, 0)).toBe(-1)
    expect(activeOutlineIndex([], 5)).toBe(-1)
  })
  it('picks the last heading that starts at or before the caret', () => {
    expect(activeOutlineIndex(items, items[0].start)).toBe(0)
    expect(activeOutlineIndex(items, items[1].start - 1)).toBe(0)
    expect(activeOutlineIndex(items, items[1].start)).toBe(1)
    expect(activeOutlineIndex(items, md.length)).toBe(2)
  })
})
