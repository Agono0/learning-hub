import { describe, expect, it } from 'vitest'
import {
  PX_PER_MM,
  SHEET_FILL_RATIO,
  SHEET_MAX_CARDS,
  SHEET_PAPER_MM,
  mmFromPx,
  planSheetRows,
  sheetCoverage,
  sheetCss,
  sheetFooter,
  sheetGeometry,
  sheetRowHeights,
  sheetRows,
  sheetSections,
} from '../src/cards/print-sheet'

describe('sheet geometry', () => {
  it('gives A4 a body height that leaves room for the repeated header and the page number', () => {
    const a4 = sheetGeometry('a4')
    expect(a4.pageWidthMm).toBe(210)
    expect(a4.pageHeightMm).toBe(297)
    // 297 less 12mm margins top and bottom, less the 7mm header and 6mm footer.
    expect(a4.bodyHeightMm).toBe(260)
    // 210 less both margins is 186mm of paper; two 91mm columns and a 4mm gutter use it exactly.
    expect(a4.printableWidthMm).toBe(186)
    expect(a4.cellWidthMm).toBe(91)
    expect(a4.cellWidthMm * a4.columns + a4.columnGapMm).toBeCloseTo(a4.printableWidthMm, 5)
  })

  it('gives Letter its own measurements (PLAT-637 rule 3)', () => {
    const letter = sheetGeometry('letter')
    expect(letter.pageWidthMm).toBe(SHEET_PAPER_MM.letter.widthMm)
    expect(letter.bodyHeightMm).toBe(242.4)
    expect(letter.cellWidthMm).toBe(94)
  })

  it('keeps the page element a hair under the paper so rounding adds no blank sheet', () => {
    for (const paper of ['a4', 'letter'] as const) {
      const geometry = sheetGeometry(paper)
      expect(geometry.sheetHeightMm).toBeLessThan(geometry.pageHeightMm)
      expect(geometry.pageHeightMm - geometry.sheetHeightMm).toBeLessThan(0.5)
    }
  })
})

describe('rows', () => {
  it('gives each card a row of its own when front and back sit side by side', () => {
    expect(sheetRows(3, 'pairs')).toEqual([[0], [1], [2]])
  })

  it('pairs two cards to a row for duplex, with a short last row for an odd count', () => {
    expect(sheetRows(5, 'duplex')).toEqual([[0, 1], [2, 3], [4]])
  })

  it('has no rows for an empty or invalid count', () => {
    expect(sheetRows(0, 'pairs')).toEqual([])
    expect(sheetRows(-2, 'duplex')).toEqual([])
    expect(sheetRows(Number.NaN, 'pairs')).toEqual([])
  })

  it('makes a row as tall as its tallest face', () => {
    expect(sheetRowHeights([20, 30], [25, 10], 'pairs')).toEqual([25, 30])
  })

  it('sizes a duplex row by both faces of both cards, so fronts and backs align', () => {
    // Card 0: front 20, back 40. Card 1: front 15, back 12. The row must fit all four.
    expect(sheetRowHeights([20, 15], [40, 12], 'duplex')).toEqual([40])
    expect(sheetRowHeights([20, 15, 9], [40, 12, 11], 'duplex')).toEqual([40, 11])
  })

  it('treats a missing face as no height rather than as a gap', () => {
    expect(sheetRowHeights([18], [], 'pairs')).toEqual([18])
    expect(sheetRowHeights([], [22], 'pairs')).toEqual([22])
  })
})

describe('pagination', () => {
  it('never splits a row, and never leaves a page empty', () => {
    // 100mm of body packs to 98.5mm of rows at the 0.985 fill ratio.
    const plan = planSheetRows([40, 40, 40], 100)
    expect(plan.pages).toEqual([
      { number: 1, rows: [0, 1], tall: false },
      { number: 2, rows: [2], tall: false },
    ])
    expect(plan.tallRows).toEqual([])
  })

  it('packs by height rather than by count', () => {
    // Four short rows and one long one fit together: 4 x 10 + 3 x 3 gaps + 3 + 40 = 92mm.
    const plan = planSheetRows([10, 10, 10, 10, 40], 100)
    expect(plan.pages.map((page) => page.rows)).toEqual([[0, 1, 2, 3, 4]])
    // One card count, two different page counts: a long row pushes the rest to a second page.
    const pushed = planSheetRows([10, 10, 10, 10, 60], 100)
    expect(pushed.pages.map((page) => page.rows)).toEqual([[0, 1, 2, 3], [4]])
  })

  it('accounts for the gap between rows', () => {
    const budget = 100 * SHEET_FILL_RATIO
    // Three 32mm rows plus two 3mm gaps is 102mm, past the budget; two rows and one gap is 67mm.
    expect(planSheetRows([32, 32, 32], 100).pages.map((page) => page.rows)).toEqual([[0, 1], [2]])
    expect(32 + 3 + 32).toBeLessThanOrEqual(budget)
    expect(32 + 3 + 32 + 3 + 32).toBeGreaterThan(budget)
  })

  it('gives a row taller than the page a page of its own instead of cutting it', () => {
    const plan = planSheetRows([30, 300, 30], 100)
    expect(plan.tallRows).toEqual([1])
    expect(plan.pages).toEqual([
      { number: 1, rows: [0], tall: false },
      { number: 2, rows: [1], tall: true },
      { number: 3, rows: [2], tall: false },
    ])
  })

  it('has nothing to print when there are no rows or no body to print into', () => {
    expect(planSheetRows([], 260)).toEqual({ pages: [], tallRows: [] })
    expect(planSheetRows([20, 20], 0)).toEqual({ pages: [], tallRows: [] })
    expect(planSheetRows([20, 20], Number.NaN)).toEqual({ pages: [], tallRows: [] })
  })

  it('treats a nonsensical height as an empty row rather than as an unbounded one', () => {
    const plan = planSheetRows([Number.NaN, -5, 20], 100)
    expect(plan.pages[0]!.rows).toEqual([0, 1, 2])
  })
})

describe('printed order', () => {
  const plan = planSheetRows([40, 40, 40], 100)

  it('prints the pairs layout in page order', () => {
    expect(sheetSections(plan, 'pairs')).toEqual([
      { side: 'single', number: 1, total: 2, sidePage: 1, rows: [0, 1], tall: false },
      { side: 'single', number: 2, total: 2, sidePage: 2, rows: [2], tall: false },
    ])
  })

  it('prints every front page before every back page, numbered in one run (PLAT-899 rule 3)', () => {
    const sections = sheetSections(plan, 'duplex')
    expect(sections.map((section) => [section.side, section.number, section.sidePage])).toEqual([
      ['front', 1, 1],
      ['front', 2, 2],
      ['back', 3, 1],
      ['back', 4, 2],
    ])
    expect(sections.every((section) => section.total === 4)).toBe(true)
    // Back page 1 holds the same cards as front page 1, which is what a flipped stack needs.
    expect(sections[2]!.rows).toEqual(sections[0]!.rows)
  })

  it('has no pages when there is nothing to print', () => {
    expect(sheetSections({ pages: [], tallRows: [] }, 'duplex')).toEqual([])
  })

  it('names the page and the count in the footer', () => {
    expect(sheetFooter(3, 12)).toEqual({
      key: 'l11b.print.page',
      values: { page: 3, total: 12 },
    })
  })
})

describe('coverage', () => {
  it('prints a deck whole when it fits, and says nothing extra', () => {
    expect(sheetCoverage(40)).toEqual({ printedCards: 40, notice: null })
    expect(sheetCoverage(0)).toEqual({ printedCards: 0, notice: null })
  })

  it('stops at the card ceiling and names both numbers when the deck holds more', () => {
    const coverage = sheetCoverage(SHEET_MAX_CARDS + 40)
    expect(coverage.printedCards).toBe(SHEET_MAX_CARDS)
    expect(coverage.notice).toEqual({
      key: 'l11b.print.partial',
      values: { shown: SHEET_MAX_CARDS, total: SHEET_MAX_CARDS + 40 },
    })
  })
})

describe('measurement', () => {
  it('converts what the DOM measured into millimetres of paper', () => {
    expect(PX_PER_MM).toBeCloseTo(3.7795, 3)
    expect(mmFromPx(PX_PER_MM * 25)).toBeCloseTo(25, 5)
    expect(mmFromPx(0)).toBe(0)
    expect(mmFromPx(-4)).toBe(0)
    expect(mmFromPx(Number.NaN)).toBe(0)
  })
})

describe('stylesheet', () => {
  const css = sheetCss(sheetGeometry('a4'))

  it('sets the paper size, so the sheet is not printed at the browser default', () => {
    expect(css).toContain('@page { size: 210mm 297mm; margin: 0; }')
  })

  it('scrolls the paper inside the sheet on a screen narrower than it, keeping its start edge reachable (S6-AG render fix)', () => {
    const screenRules = css.slice(css.indexOf('@media screen'))
    expect(screenRules).toContain('align-items: safe center;')
    expect(screenRules).toContain('max-inline-size: 100%;')
    expect(screenRules).toContain('overflow-x: auto;')
  })

  it('breaks after every page but the last', () => {
    expect(css).toContain('break-after: page;')
    expect(css).toContain('.lh-sheet-page:last-child { break-after: auto;')
  })

  it('keeps print light and keeps borders from being dropped', () => {
    expect(css).toContain('color: #111')
    expect(css).toContain('print-color-adjust: exact;')
    expect(css).not.toContain('prefers-color-scheme')
  })

  it('mirrors with the page instead of assuming a side (I18N-003)', () => {
    expect(css).toContain('padding-block-end')
    expect(css).toContain('border-block-end')
    expect(css).toContain('inline-size')
    expect(css).not.toMatch(/(^|[\s;{])(padding|margin)-(left|right)/)
    expect(css).not.toContain('text-align: left')
  })
})
