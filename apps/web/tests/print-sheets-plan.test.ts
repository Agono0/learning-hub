/**
 * The printed stack of a page and its sub-pages (DSG-9500 to DSG-9501, DSG-2803, DSG-2804).
 *
 * #1729 put the header line on the first sheet and the footer line on the last. This pins that they
 * stay there when the sheets are planned rather than laid out by one tall page: a four-page stack,
 * so the assertion is about a real multi-sheet case and not a two-sheet edge. It also pins that the
 * total in "page n of m" is the sheet count the plan produced, not a number the view invented.
 */
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PrintSheets, type Loaded } from '@/components/pages/PrintSheets'

const page = (id: string, title: string, markdown: string, footer?: string): Loaded => ({
  id,
  title,
  markdown,
  footer,
})

// A root page with three sub-pages: four sheets, so sheet 1, sheets 2 and 3, and the last sheet are
// all different sheets and a rule that lands on "the first" or "the last" cannot pass by accident.
const links = [
  { id: 'root', parentId: null, title: 'Chapter three' },
  { id: 'a', parentId: 'root', title: 'Fractions' },
  { id: 'b', parentId: 'root', title: 'Decimals' },
  { id: 'c', parentId: 'root', title: 'Percentages' },
]
const pages = [
  page(
    'root',
    'Chapter three',
    '# Chapter three\n\nA short introduction.\n',
    'Draft - not for circulation',
  ),
  page('a', 'Fractions', '# Fractions\n\nOne half is written 1/2.\n'),
  page('b', 'Decimals', '# Decimals\n\nOne half is written 0.5.\n'),
  page('c', 'Percentages', '# Percentages\n\nOne half is written 50%.\n'),
]

const html = renderToStaticMarkup(
  createElement(PrintSheets, { pages, locale: 'en', links, numerals: 'latn' }),
)

/** Each sheet, in order, as its own chunk of markup. */
const sheets = html.split('data-testid="print-sheet"').slice(1)

describe('a planned multi-sheet printout', () => {
  it('prints one sheet per page of the stack', () => {
    expect(sheets).toHaveLength(pages.length)
    expect(pages.length).toBe(4)
  })

  it('carries the header line on the first sheet and on no other', () => {
    const withHeader = sheets.filter((s) => s.includes('data-page-header'))
    expect(withHeader).toHaveLength(1)
    expect(sheets[0]).toBe(withHeader[0])
  })

  it('carries the footer line on the last sheet and on no other', () => {
    const withFooter = sheets.filter((s) => s.includes('data-page-footer'))
    expect(withFooter).toHaveLength(1)
    expect(sheets[sheets.length - 1]).toBe(withFooter[0])
  })

  it('numbers the sheets through the document, one named page per sheet', () => {
    const named = html.match(/\.lh-psheet--\d+ \{ page: lhsheet-\d+; \}/g) ?? []
    expect(named).toHaveLength(pages.length)
    // The total is the sheet counter, so "of m" is the number of sheets the plan produced.
    expect(html).toContain('counter(pages)')
    expect(html).toContain('counter(page)')
  })

  it('gives each sub-page its own address at the foot of its sheets', () => {
    expect(html).toContain('Chapter three / Fractions')
    expect(html).toContain('Chapter three / Percentages')
  })
})
