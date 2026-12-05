import { describe, expect, it } from 'vitest'
import { OUTLINE_MAX_DEPTH, buildOutline, pageLabel, virtualWindow } from '../src/outline/build'
import { EPUB_NAV, HTML_HEADINGS, MALFORMED_PDF, PDF_ITEMS } from '../src/outline/fixtures'

describe('outline from the document (OTL-001)', () => {
  it('reads a PDF outline with its pages and parents', () => {
    const built = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
    expect(built.kind).toBe('outline')
    if (built.kind !== 'outline') return
    expect(built.source).toBe('pdf')
    expect(built.entries[0]?.title).toBe('Contents')
    const chapterOne = built.entries.find((e) => e.title === 'Chapter one')
    expect(chapterOne?.page).toBe(12)
    expect(chapterOne?.parentId).toBe(built.entries.find((e) => e.title === 'Part one')?.id)
    expect(pageLabel(chapterOne?.page ?? null)).toBe('p. 12')
    expect(pageLabel(null)).toBeNull()
  })

  it('keeps a deep outline readable by flattening past six levels', () => {
    const built = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
    if (built.kind !== 'outline') throw new Error('outline')
    const deepest = built.entries.find((e) => e.title === 'Deepest')
    expect(deepest?.depth).toBe(OUTLINE_MAX_DEPTH)
    expect(Math.max(...built.entries.map((e) => e.depth))).toBe(OUTLINE_MAX_DEPTH)
  })

  it('reads an EPUB navigation document and drops the blank label', () => {
    const built = buildOutline({ kind: 'epub', nav: EPUB_NAV })
    if (built.kind !== 'outline') throw new Error('outline')
    expect(built.source).toBe('epub')
    expect(built.entries.map((e) => e.title)).toEqual([
      'Cover',
      'Chapter 1',
      'Section 1.1',
      'Chapter 2',
    ])
    expect(built.entries.find((e) => e.title === 'Section 1.1')?.href).toBe('text/ch1.xhtml#')
  })

  it('reads HTML headings that start at level three, without inventing depth above them', () => {
    const built = buildOutline({ kind: 'html', headings: HTML_HEADINGS })
    if (built.kind !== 'outline') throw new Error('outline')
    expect(built.entries[0]).toMatchObject({ title: 'Introduction', depth: 0 })
    expect(built.entries[1]).toMatchObject({ title: 'Why this matters', depth: 1 })
    expect(built.entries[2]).toMatchObject({ title: 'Methods', depth: 0 })
    expect(built.entries[3]).toMatchObject({ title: 'Participants', depth: 2 })
    expect(built.entries[0]?.href).toBe('#intro')
    expect(built.entries[1]?.href).toBeNull()
  })

  it('answers empty with the message to show, never a blank pane', () => {
    expect(buildOutline({ kind: 'pdf', items: [] })).toEqual({
      kind: 'empty',
      messageKey: 'l6.outline.empty',
    })
  })

  it('reads what it can from a malformed outline and drops the rest', () => {
    const built = buildOutline({ kind: 'pdf', items: MALFORMED_PDF })
    if (built.kind !== 'outline') throw new Error('outline')
    expect(built.entries.map((e) => e.title)).toEqual(['Real heading', 'Second'])
    expect(built.entries[0]?.page).toBeNull()
    expect(built.entries[1]?.page).toBeNull()
  })

  it('a long outline is drawn as a window of rows', () => {
    const built = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
    if (built.kind !== 'outline') throw new Error('outline')
    const window = virtualWindow(built.entries, { offset: 1, limit: 2 })
    expect(window.total).toBe(built.entries.length)
    expect(window.rows).toHaveLength(2)
    expect(window.start).toBe(1)
    expect(window.end).toBe(3)
    expect(virtualWindow(built.entries, { offset: 999, limit: 5 }).rows).toEqual([])
  })
})
