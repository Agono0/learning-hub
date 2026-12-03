/**
 * The printed stack of a page and its sub-pages (DSG-9500 to DSG-9501, DSG-2803, DSG-2804).
 *
 * #1729 and #1742 put the header line on the first sheet and the footer line on the last, and #1742
 * added the stored footer, the stored header day and the rule that a body which opens with its own
 * title does not print the name twice. This file pins all of that while the sheets are planned rather
 * than laid out by one tall page: four pages, so sheet 1, two middles and a last sheet are distinct.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PrintSheets, loadedFromStored, type Loaded } from '@/components/pages/PrintSheets'

const page = (
  id: string,
  title: string,
  markdown: string,
  extra: Partial<Loaded> = {},
): Loaded => ({
  id,
  title,
  markdown,
  ...extra,
})

const links = [
  { id: 'root', parentId: null, title: 'Chapter three' },
  { id: 'a', parentId: 'root', title: 'Fractions' },
  { id: 'b', parentId: 'root', title: 'Decimals' },
  { id: 'c', parentId: 'root', title: 'Percentages' },
]

// The root's body does NOT open with its own title, so #1729's header line is the one that prints.
const pages = [
  page('root', 'Chapter three', 'A short introduction, in prose.\n', {
    footer: 'Draft - not for circulation',
    headerDate: '3 December 2026',
  }),
  page('a', 'Fractions', '# Fractions\n\nOne half is written 1/2.\n'),
  page('b', 'Decimals', '# Decimals\n\nOne half is written 0.5.\n'),
  page('c', 'Percentages', '# Percentages\n\nOne half is written 50%.\n'),
]

const html = renderToStaticMarkup(
  createElement(PrintSheets, { pages, locale: 'en', links, numerals: 'latn' }),
)
const sheets = html.split('data-testid="print-sheet"').slice(1)

describe('a planned multi-sheet printout', () => {
  it('prints one sheet per page of the stack', () => {
    expect(sheets).toHaveLength(4)
  })

  it('carries the header line on the first sheet and on no other', () => {
    const withHeader = sheets.filter((s) => s.includes('data-page-header'))
    expect(withHeader).toHaveLength(1)
    expect(sheets[0]).toBe(withHeader[0])
    expect(sheets[0]).toContain('Chapter three')
  })

  it('carries the footer line on the last sheet and on no other', () => {
    const withFooter = sheets.filter((s) => s.includes('data-page-footer'))
    expect(withFooter).toHaveLength(1)
    expect(sheets[3]).toBe(withFooter[0])
    expect(sheets[3]).toContain('Draft - not for circulation')
  })

  it('numbers the sheets through the document, one named page per sheet', () => {
    const named = html.match(/\.lh-psheet--\d+ \{ page: lhsheet-\d+; \}/g) ?? []
    expect(named).toHaveLength(4)
    expect(html).toContain('counter(pages)')
    expect(html).toContain('counter(page)')
  })

  it('gives each sub-page its own address at the foot of its sheets', () => {
    expect(html).toContain('Chapter three / Fractions')
    expect(html).toContain('Chapter three / Percentages')
  })
})

describe('a body that opens with its own title (DSG-2803 rule 5)', () => {
  const titled = [
    page('root', 'Chapter three', '# Chapter three\n\nA short introduction.\n', {
      headerDate: '3 December 2026',
      footer: 'Draft - not for circulation',
    }),
    page('a', 'Fractions', '# Fractions\n\nOne half is written 1/2.\n'),
    page('b', 'Decimals', '# Decimals\n\nOne half is written 0.5.\n'),
    page('c', 'Percentages', '# Percentages\n\nOne half is written 50%.\n'),
  ]
  const titledHtml = renderToStaticMarkup(
    createElement(PrintSheets, { pages: titled, locale: 'en', links, numerals: 'latn' }),
  )
  const titledSheets = titledHtml.split('data-testid="print-sheet"').slice(1)

  it('prints the day in the header and never the title twice from it', () => {
    expect(titledSheets[0]).toContain('data-name-in-body')
    // The day prints in the header, formatted by headerLineView, so its presence is the assertion.
    expect(titledSheets[0]).toContain('data-page-header-date')
    expect(titledSheets[0]).not.toMatch(/data-page-header-title/)
  })
})

describe('what a stored page contributes (#1742)', () => {
  it('keeps the stored footer line and header day', () => {
    const loaded = loadedFromStored('p1', {
      page: { title: 'Chapter three', footer: 'Draft', headerDate: '3 December 2026' },
      markdown: 'A short introduction.\n',
    })
    expect(loaded).toEqual({
      id: 'p1',
      title: 'Chapter three',
      markdown: 'A short introduction.\n',
      footer: 'Draft',
      headerDate: '3 December 2026',
    })
  })

  it('leaves them null when the page stores neither', () => {
    const loaded = loadedFromStored('p2', { page: { title: 'Untitled' }, markdown: '' })
    expect(loaded.footer).toBeNull()
    expect(loaded.headerDate).toBeNull()
  })
})
