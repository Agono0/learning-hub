/**
 * A stack where one page has blocks and the others only have Markdown.
 *
 * PrintView prints a page with blocks from its block tree and a page with only Markdown from the
 * planned sheet, in the same stack (DSG-9500 to DSG-9501, DSG-2803). Two things can go wrong there
 * and neither shows up on a document where every page is the same kind: the planned sheet can take
 * its number from the place it has among the Markdown-only pages instead of the whole stack, and a
 * sheet that breaks the page itself can add a blank sheet inside a stack that already breaks.
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PrintSheets, type Loaded } from '@/components/pages/PrintSheets'
import { PagePrintSheet } from '@/components/pages/PagePrintSheet'
import { pageSheetAddress, pageSheetDirection } from '@learning-hub/core/pages/index'

const links = [
  { id: 'root', parentId: null, title: 'Chapter three' },
  { id: 'a', parentId: 'root', title: 'Fractions' },
  { id: 'b', parentId: 'root', title: 'Decimals' },
]

const pages: Loaded[] = [
  { id: 'root', title: 'Chapter three', markdown: 'A page whose paper comes from its blocks.' },
  { id: 'a', title: 'Fractions', markdown: '# Fractions\n\nOne half is written 1/2.' },
  { id: 'b', title: 'Decimals', markdown: '# Decimals\n\nOne half is written 0.5.' },
]

/** The body PrintView gives PrintSheets: blocks for a page that has them, the planned sheet else. */
const renderBody = (p: Loaded) =>
  p.id === 'root'
    ? createElement('div', { 'data-testid': 'block-body' }, 'blocks')
    : createElement(PagePrintSheet, {
        bare: true,
        index: pages.findIndex((entry) => entry.id === p.id),
        title: '',
        address: pageSheetAddress(links, p.id),
        dir: pageSheetDirection(p.title, p.markdown),
        markdown: p.markdown,
      })

const html = renderToStaticMarkup(
  createElement(PrintSheets, { pages, links, locale: 'en', numerals: 'latn', renderBody }),
)
const body = html.replace(/<style>[\s\S]*?<\/style>/g, '')
const sheets = body.split('data-testid="print-sheet"').slice(1)

describe('a stack of block pages and Markdown pages', () => {
  it('prints one sheet per page, and never two for one page', () => {
    expect(sheets).toHaveLength(3)
  })

  it('draws the block page from its own body', () => {
    expect(sheets[0]).toContain('data-testid="block-body"')
    expect(sheets[0]).not.toContain('lh-pb')
  })

  it('gives the Markdown page the number of its place in the whole stack', () => {
    // Fractions is page 2 of the stack and page 1 of the Markdown-only pages; the sheet must say 1.
    expect(sheets[1]).toContain('lh-psheet--1')
    expect(sheets[1]).not.toContain('lh-psheet--0')
    expect(sheets[2]).toContain('lh-psheet--2')
  })

  it('breaks the page once per page, so no blank sheet lands between two pages', () => {
    expect((body.match(/lh-psheet--next/g) ?? []).length).toBe(2)
  })

  it('names every sheet of the stack in the stylesheet, in order', () => {
    const named = html.match(/\.lh-psheet--\d+ \{ page: lhsheet-\d+; \}/g) ?? []
    expect(named).toHaveLength(3)
    expect(html).toContain('counter(pages)')
  })

  it('carries each Markdown page its own address at the foot', () => {
    expect(html).toContain('Chapter three / Fractions')
    expect(html).toContain('Chapter three / Decimals')
  })
})
