/**
 * A deck's sheet, planned before it is drawn (spec 10.104 PRK-001, spec 25 PLAT-250, PLAT-253,
 * PLAT-637, PLAT-899).
 *
 * The print view used to lay cards out as one flowing grid and let the browser break it. That
 * leaves a learner with a stack of paper that has no page numbers, no repeated line saying which
 * deck it is, and no way to tell that the stack is missing a page; a card taller than the space
 * left gets split across two sheets; and in the duplex layout the backs stop lining up with the
 * fronts as soon as the fronts run past one page, so a flipped stack no longer matches.
 *
 * So the sheet is paginated here instead of in the browser: the caller measures each card's face
 * once at the exact width it will print at, this module packs the faces into pages of the chosen
 * paper, and the caller draws exactly those pages. Everything a sheet needs to survive being
 * dropped and reassembled - the header line, the side of a duplex stack, the page number - is part
 * of the plan, so the printed page and the page on screen cannot disagree.
 *
 * Pure, no I/O, no DOM. Distances are millimetres because paper is measured in millimetres; the
 * caller converts what it measured in pixels with {@link mmFromPx}.
 */

import type { PaperSize } from '../platform-print/layout'
import type { HeaderPart, PrintLayout } from './print'

/** Sheet dimensions in millimetres, portrait. Letter is 8.5in x 11in exactly (PLAT-637 rule 3). */
export const SHEET_PAPER_MM: Record<PaperSize, { widthMm: number; heightMm: number }> = {
  a4: { widthMm: 210, heightMm: 297 },
  letter: { widthMm: 215.9, heightMm: 279.4 },
}

/** The page's own margins: 12mm is inside every printer's hard margin, so nothing is clipped. */
export const SHEET_MARGIN_MM = 12

/** The header line repeats on every sheet, and the footer carries the page number (PLAT-253 r2). */
export const SHEET_HEADER_MM = 7
export const SHEET_FOOTER_MM = 6

/** Space between rows and between the two columns of a row. */
export const SHEET_ROW_GAP_MM = 3
export const SHEET_COLUMN_GAP_MM = 4

/**
 * A page is filled to this share of its body height. The last row on a page then always has a few
 * millimetres of slack, so a rounding difference between what was measured and what the printer
 * lays out cannot push content onto a page of its own.
 */
export const SHEET_FILL_RATIO = 0.985

/**
 * A sheet stops at this many cards. A deck larger than this still prints its first cards, and the
 * sheet says so in its header line rather than silently dropping the rest.
 */
export const SHEET_MAX_CARDS = 600

/** CSS pixels per millimetre at the 96dpi the layout is measured at. */
export const PX_PER_MM = 96 / 25.4

/** A height the caller measured in the DOM, in millimetres of paper. */
export function mmFromPx(px: number): number {
  return Number.isFinite(px) && px > 0 ? px / PX_PER_MM : 0
}

/** Everything the sheet's stylesheet and its pages need to know about the paper. */
export interface SheetGeometry {
  paper: PaperSize
  pageWidthMm: number
  pageHeightMm: number
  /** The page element is this tall: the paper less a hair, so rounding adds no blank sheet. */
  sheetHeightMm: number
  marginMm: number
  headerMm: number
  footerMm: number
  /** Room between the header rule and the footer, where rows go. */
  bodyHeightMm: number
  /** Width the rows may use, inside the page margins. */
  printableWidthMm: number
  columns: number
  columnGapMm: number
  rowGapMm: number
  /** Width of one card's cell: what a face is measured at. */
  cellWidthMm: number
}

/**
 * The sheet's measurements for a paper. Both layouts are two columns wide - `pairs` puts one
 * card's front and back side by side, `duplex` puts two cards' fronts side by side - so the
 * columns and the cell width are the same for either, and only what a row holds differs
 * ({@link sheetRows}).
 */
export function sheetGeometry(paper: PaperSize): SheetGeometry {
  const { widthMm, heightMm } = SHEET_PAPER_MM[paper]
  const printableWidthMm = widthMm - SHEET_MARGIN_MM * 2
  const bodyHeightMm = heightMm - SHEET_MARGIN_MM * 2 - SHEET_HEADER_MM - SHEET_FOOTER_MM
  const columns = 2
  return {
    paper,
    pageWidthMm: widthMm,
    pageHeightMm: heightMm,
    sheetHeightMm: Number((heightMm - 0.2).toFixed(1)),
    marginMm: SHEET_MARGIN_MM,
    headerMm: SHEET_HEADER_MM,
    footerMm: SHEET_FOOTER_MM,
    bodyHeightMm: Number(bodyHeightMm.toFixed(1)),
    printableWidthMm: Number(printableWidthMm.toFixed(1)),
    columns,
    columnGapMm: SHEET_COLUMN_GAP_MM,
    rowGapMm: SHEET_ROW_GAP_MM,
    cellWidthMm: Number(
      ((printableWidthMm - SHEET_COLUMN_GAP_MM * (columns - 1)) / columns).toFixed(1),
    ),
  }
}

/**
 * Which cards share a row. `pairs` gives each card a row of its own, because its front and back
 * sit side by side; `duplex` pairs two cards per row, because only one face of each prints on a
 * side.
 */
export function sheetRows(cardCount: number, layout: PrintLayout): number[][] {
  const rows: number[][] = []
  if (!Number.isInteger(cardCount) || cardCount <= 0) return rows
  const perRow = layout === 'duplex' ? 2 : 1
  for (let i = 0; i < cardCount; i += perRow) {
    rows.push(Array.from({ length: Math.min(perRow, cardCount - i) }, (_, k) => i + k))
  }
  return rows
}

/**
 * How tall each row is, from the height of every face. A row is as tall as its tallest face, which
 * is what the layout does; for `duplex` the height takes both faces of both cards, so the page a
 * front lands on and the page its back lands on hold the same cards and a flipped stack matches
 * card for card.
 */
export function sheetRowHeights(
  frontHeightsMm: readonly number[],
  backHeightsMm: readonly number[],
  layout: PrintLayout,
): number[] {
  const cardCount = Math.max(frontHeightsMm.length, backHeightsMm.length)
  const tallest = (index: number) => Math.max(frontHeightsMm[index] ?? 0, backHeightsMm[index] ?? 0)
  return sheetRows(cardCount, layout).map((row) => Math.max(...row.map(tallest), 0))
}

export interface SheetPagePlan {
  /** 1-based page number inside its own side of the sheet. */
  number: number
  /** Row indices on this page, in order. */
  rows: number[]
  /** The page holds a row taller than the page itself, so it prints at its own height. */
  tall: boolean
}

export interface SheetPlan {
  pages: SheetPagePlan[]
  /** Rows that do not fit on a page: each prints alone, and the sheet says so. */
  tallRows: number[]
}

/**
 * Pack rows into pages, in order, never splitting a row (PLAT-250 rule 3). A row taller than the
 * whole page still gets a page to itself instead of being cut or dropped; the caller prints that
 * page at its natural height, so nothing is lost and the sheet can name the card.
 */
export function planSheetRows(
  rowHeightsMm: readonly number[],
  bodyHeightMm: number,
  rowGapMm: number = SHEET_ROW_GAP_MM,
): SheetPlan {
  const pages: SheetPagePlan[] = []
  const tallRows: number[] = []
  if (!Number.isFinite(bodyHeightMm) || bodyHeightMm <= 0) return { pages, tallRows }
  const budget = bodyHeightMm * SHEET_FILL_RATIO
  const gap = Number.isFinite(rowGapMm) && rowGapMm > 0 ? rowGapMm : 0
  let rows: number[] = []
  let used = 0
  const flush = (tall: boolean) => {
    if (rows.length === 0) return
    pages.push({ number: pages.length + 1, rows, tall })
    rows = []
    used = 0
  }
  rowHeightsMm.forEach((rawHeight, index) => {
    const height = Number.isFinite(rawHeight) && rawHeight > 0 ? rawHeight : 0
    if (height > budget) {
      flush(false)
      tallRows.push(index)
      pages.push({ number: pages.length + 1, rows: [index], tall: true })
      return
    }
    const needed = rows.length === 0 ? height : height + gap
    if (used + needed > budget) {
      flush(false)
      rows = [index]
      used = height
      return
    }
    rows.push(index)
    used += needed
  })
  flush(false)
  return { pages, tallRows }
}

/** Which side of the paper a page prints on. `single` is the `pairs` layout, which has no sides. */
export type SheetSide = 'single' | 'front' | 'back'

export interface SheetSection {
  side: SheetSide
  /** 1-based position in the printed stack. */
  number: number
  /** Pages in the whole stack, so a page can say "3 of 12". */
  total: number
  /** Page within this side, 1-based; a back page pairs with the front page of the same number. */
  sidePage: number
  rows: number[]
  tall: boolean
}

/**
 * The printed order of the pages. `pairs` prints its pages in order. `duplex` prints every front
 * page, then every back page, so the stack can be flipped and printed again on the other side;
 * front page 2 and back page 2 hold the same cards in the same places (PLAT-899 rule 3).
 */
export function sheetSections(plan: SheetPlan, layout: PrintLayout): SheetSection[] {
  if (plan.pages.length === 0) return []
  if (layout === 'pairs') {
    return plan.pages.map((page) => ({
      side: 'single' as const,
      number: page.number,
      total: plan.pages.length,
      sidePage: page.number,
      rows: page.rows,
      tall: page.tall,
    }))
  }
  const total = plan.pages.length * 2
  const fronts = plan.pages.map((page) => ({
    side: 'front' as const,
    number: page.number,
    total,
    sidePage: page.number,
    rows: page.rows,
    tall: page.tall,
  }))
  const backs = plan.pages.map((page) => ({
    side: 'back' as const,
    number: page.number + plan.pages.length,
    total,
    sidePage: page.number,
    rows: page.rows,
    tall: page.tall,
  }))
  return [...fronts, ...backs]
}

/** The footer line: which page this is, and how many the stack has (PLAT-253 rule 2). */
export function sheetFooter(pageNumber: number, pageCount: number): HeaderPart {
  return { key: 'l11b.print.page', values: { page: pageNumber, total: pageCount } }
}

/**
 * How many cards a sheet carries and what to say when the deck holds more. Printing the first
 * cards and staying quiet about the rest is how a learner ends up studying half a deck from
 * paper, so the header line names both numbers.
 */
export function sheetCoverage(cardCount: number): {
  printedCards: number
  notice: HeaderPart | null
} {
  const total = Number.isFinite(cardCount) && cardCount > 0 ? Math.floor(cardCount) : 0
  const printedCards = Math.min(total, SHEET_MAX_CARDS)
  if (total <= printedCards) return { printedCards, notice: null }
  return {
    printedCards,
    notice: {
      key: 'l11b.print.partial',
      values: { shown: printedCards, total },
    },
  }
}

/**
 * The sheet's stylesheet. It is generated from the geometry rather than written in Tailwind,
 * because `@page` cannot come from a utility class and the page height has to be the paper's own.
 *
 * Logical properties throughout, so an Arabic sheet mirrors without a second stylesheet
 * (PLAT-250, I18N-003). Print is always a light surface (PLAT-253 rule 4). Colours and borders are
 * marked for exact printing, or a printer's "background graphics" default would drop the card
 * borders that tell one card from the next.
 */
export function sheetCss(geometry: SheetGeometry): string {
  const {
    pageWidthMm,
    pageHeightMm,
    sheetHeightMm,
    marginMm,
    headerMm,
    footerMm,
    columns,
    columnGapMm,
    rowGapMm,
  } = geometry
  return `@page { size: ${pageWidthMm}mm ${pageHeightMm}mm; margin: 0; }

.lh-sheet { color: #111; background: #fff; }

.lh-sheet-page {
  box-sizing: border-box;
  inline-size: ${pageWidthMm}mm;
  block-size: ${sheetHeightMm}mm;
  padding: ${marginMm}mm;
  display: flex;
  flex-direction: column;
  background: #fff;
  color: #111;
  overflow: hidden;
  break-after: page;
  page-break-after: always;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}

/* A card taller than the page prints at its own height rather than being cut (PLAT-250 r3). */
.lh-sheet-page--tall { block-size: auto; min-block-size: ${sheetHeightMm}mm; overflow: visible; }

.lh-sheet-page:last-child { break-after: auto; page-break-after: auto; }

.lh-sheet-head {
  box-sizing: border-box;
  block-size: ${headerMm}mm;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 4mm;
  padding-block-end: 1mm;
  border-block-end: 0.4pt solid #8a8a8a;
  font-size: 8pt;
  line-height: 1.2;
  color: #444;
}

.lh-sheet-head-line { min-inline-size: 0; overflow-wrap: anywhere; }
.lh-sheet-head-side { font-variant-numeric: tabular-nums; }

.lh-sheet-body {
  display: flex;
  flex-direction: column;
  gap: ${rowGapMm}mm;
  flex: 1 1 auto;
  min-block-size: 0;
}

.lh-sheet-row {
  display: grid;
  grid-template-columns: repeat(${columns}, minmax(0, 1fr));
  gap: ${columnGapMm}mm;
  break-inside: avoid;
  page-break-inside: avoid;
}

.lh-sheet-cell {
  box-sizing: border-box;
  border: 0.4pt solid #8a8a8a;
  border-radius: 1mm;
  padding: 2mm;
  background: #fff;
  color: #111;
  font-size: 10pt;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

/* The empty half of a duplex row: paper, no card, nothing to read into it. */
.lh-sheet-cell--blank { border-style: dashed; border-color: #d4d4d4; }

.lh-sheet-text { display: block; white-space: pre-wrap; }

.lh-sheet-img {
  display: block;
  max-inline-size: 100%;
  max-block-size: 45mm;
  block-size: auto;
  margin-block-end: 1.5mm;
}

/* A face whose image did not load says what it was, never a broken-image icon (PLAT-253 r3). */
.lh-sheet-img-fallback {
  display: block;
  margin-block-end: 1.5mm;
  padding: 1.5mm;
  border: 0.4pt dashed #8a8a8a;
  font-size: 8pt;
  color: #555;
}

.lh-sheet-audio { display: block; font-size: 8pt; color: #555; }

.lh-sheet-foot {
  block-size: ${footerMm}mm;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  font-size: 8pt;
  color: #444;
  font-variant-numeric: tabular-nums;
}

@media screen {
  /* A phone is narrower than the paper: the sheet scrolls inside itself instead of widening the page.
     'safe center' keeps the paper's start edge reachable when it is wider than the screen. */
  .lh-sheet {
    display: flex;
    flex-direction: column;
    align-items: safe center;
    max-inline-size: 100%;
    overflow-x: auto;
  }
  .lh-sheet-page {
    margin-block-end: 6mm;
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.18);
  }
  .lh-sheet-page--tall { block-size: auto; }
}
`
}
