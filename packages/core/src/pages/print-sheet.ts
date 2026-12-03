/**
 * A page on paper (DSG-9500 to DSG-9501).
 *
 * The browser breaks the sheets; this module decides what a break may cut. A page prints in one
 * column whatever its width on screen (DSG-9500.6), its name stands at the top of the first sheet
 * and its address at the foot of every sheet (DSG-9500.3, DSG-10103), and a block of up to twelve
 * lines moves to the next sheet whole rather than being cut in half (DSG-9501.1). A longer block
 * breaks between its lines and never inside a word (DSG-9501.2), and a heading never stands alone
 * at the foot of a sheet (DSG-9501.3).
 *
 * The lines a block takes are counted, not measured: a block's own line breaks plus the wrapping
 * of each line at the sheet's measure. The count decides only whether a break may fall inside the
 * block, so an estimate that is a line out costs a gap on the sheet and never a lost word.
 */
import { splitSegments, type SegmentKind } from '../blocks/live-preview'
import { detectDirection, type Direction } from './direction'

/** DSG-9501.1: a block of up to twelve lines stays on one sheet. */
export const PRINT_KEEP_WHOLE_LINES = 12

/** Characters one line of the sheet holds at the sheet's own size and margins. */
export const PRINT_COLUMN_CHARS = 78

/** The sheet's margins, in millimetres: top, sides, and the band the address sits in. */
export const PRINT_MARGIN_MM = { blockStart: 16, inline: 14, blockEnd: 22 } as const

/** Blocks that keep their own line breaks on paper, so wrapping never adds lines to them. */
const NO_WRAP: ReadonlySet<SegmentKind> = new Set<SegmentKind>(['code', 'mermaid', 'table'])

/** Blocks that draw a surface on screen, which paper shows as a hairline edge (DSG-9500.4). */
const SURFACE: ReadonlySet<SegmentKind> = new Set<SegmentKind>([
  'quote',
  'callout',
  'code',
  'table',
  'math',
  'mermaid',
])

/** Blocks whose items break one from another, never inside an item (DSG-9501.5). */
const ITEM_BREAKS: ReadonlySet<SegmentKind> = new Set<SegmentKind>(['list', 'task'])

/** One block of a page, as the sheet has to treat it. */
export interface PrintBlock {
  /** The segment's index in the page's own document, so a renderer can pair the two. */
  index: number
  kind: SegmentKind
  /** Lines the block takes on the sheet. */
  lines: number
  /** The block moves to the next sheet rather than being broken (DSG-9501.1). */
  keepWhole: boolean
  /** A heading, which travels with the block under it (DSG-9501.3). */
  heading: boolean
  /** The block draws a surface, so paper gets a hairline edge (DSG-9500.4). */
  surface: boolean
  /** The block breaks between its items (DSG-9501.5). */
  itemBreaks: boolean
}

function measure(columnChars: number): number {
  return Number.isFinite(columnChars) && columnChars >= 20
    ? Math.floor(columnChars)
    : PRINT_COLUMN_CHARS
}

/**
 * Lines the block takes on the sheet. A code, mermaid or table block keeps its own line breaks and
 * is never rewrapped; every other block wraps at the sheet's measure.
 */
export function blockLines(
  kind: SegmentKind,
  text: string,
  columnChars: number = PRINT_COLUMN_CHARS,
): number {
  const authored = text.split('\n')
  if (NO_WRAP.has(kind)) return Math.max(1, authored.length)
  const width = measure(columnChars)
  return authored.reduce(
    (total, line) => total + Math.max(1, Math.ceil(line.trim().length / width)),
    0,
  )
}

/** How every block of a page's document has to be treated on paper, in reading order. */
export function planPrintBlocks(
  markdown: string,
  columnChars: number = PRINT_COLUMN_CHARS,
): PrintBlock[] {
  return splitSegments(markdown).map((segment) => {
    const lines = blockLines(segment.kind, segment.text, columnChars)
    return {
      index: segment.index,
      kind: segment.kind,
      lines,
      keepWhole: lines <= PRINT_KEEP_WHOLE_LINES,
      heading: segment.kind === 'heading',
      surface: SURFACE.has(segment.kind),
      itemBreaks: ITEM_BREAKS.has(segment.kind),
    }
  })
}

/** The page's name for the top of the first sheet, or null when the page has none (DSG-9500.3). */
export function pageSheetName(title: string | null | undefined): string | null {
  const name = (title ?? '').trim()
  return name.length > 0 ? name : null
}

interface PageLink {
  id: string
  parentId: string | null
  title: string
}

/**
 * The page's address: its name under the names of the pages it sits inside, outermost first, so a
 * reader can find it again from paper (DSG-9500.3, DSG-10103). A page with no name is left out of
 * the address rather than printed as an empty step, and a chain that loops stops instead of
 * hanging.
 */
export function pageSheetAddress(
  pages: readonly PageLink[],
  id: string,
  separator = ' / ',
): string {
  const byId = new Map(pages.map((page) => [page.id, page]))
  const titles: string[] = []
  const seen = new Set<string>()
  let at: string | null = id
  while (at !== null && !seen.has(at) && seen.size < 32) {
    seen.add(at)
    const page = byId.get(at)
    if (!page) break
    const name = pageSheetName(page.title)
    if (name !== null) titles.push(name)
    at = page.parentId
  }
  return titles.reverse().join(separator)
}

/** The direction the sheet runs in: the page's own, from the words it is written in (DSG-9500). */
export function pageSheetDirection(title: string | null, markdown: string): Direction {
  return detectDirection(`${title ?? ''}\n${markdown}`)
}

/** Which digits a sheet prints: the setting's own values, `latn` or `arab` (DSG-2803.4). */
export type SheetNumerals = 'latn' | 'arab'

/** One page in the printed stack, with the address its own sheets carry and its own direction. */
export interface PageSheetArticle {
  address: string
  dir: Direction
  /** Digits for this page's sheet numbers; the whole document's setting when left out. */
  numerals?: SheetNumerals
}

/** The counter style a numeral choice asks for. `arab` prints Arabic-Indic digits. */
const COUNTER_STYLE: Record<SheetNumerals, string> = { latn: '', arab: ', arabic-indic' }

/**
 * The footer's own value: the translated "page n of m" pattern with its two places filled by the
 * sheet counters, so the numbers run through the whole printed document rather than per page
 * (DSG-2803.2, DSG-2804.6) and use the locale's digits (DSG-2803.4).
 */
export function sheetFooterContent(pattern: string, numerals: SheetNumerals = 'latn'): string {
  const style = COUNTER_STYLE[numerals] ?? ''
  return pattern
    .split(/(\{page\}|\{total\})/)
    .filter((part) => part.length > 0)
    .map((part) => {
      if (part === '{page}') return `counter(page${style})`
      if (part === '{total}') return `counter(pages${style})`
      return `"${cssString(part)}"`
    })
    .join(' ')
}

/**
 * Whether the page's name is printed above its first block (DSG-9500.3), or left off because the
 * page already starts with its own title block and would print the title twice (DSG-2803.5).
 */
export function pageSheetShowsName(
  name: string | null,
  first: { kind: SegmentKind; text: string } | null,
): boolean {
  if (name === null) return false
  if (first === null || first.kind !== 'heading') return true
  const heading = first.text.replace(/^\s{0,3}#{1,6}\s*/, '').trim()
  return heading.toLowerCase() !== name.toLowerCase()
}

/** A CSS string literal's inside, escaped so a quote or a backslash in an address cannot break out. */
export function cssString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\A ')
}

/**
 * The sheet's stylesheet: the paper, the shared type, the address at the foot of every sheet, and
 * the break rules of DSG-9501. Each page in the stack gets its own named page, so a stack of a page
 * and its sub-pages carries each page's own address on that page's sheets.
 */
export interface PageSheetOptions {
  /** The translated "page n of m" pattern; `{page}` and `{total}` become the sheet counters. */
  pattern?: string
  /** Digits for the sheet numbers when an article does not choose its own (DSG-2803.4). */
  numerals?: SheetNumerals
  marginsMm?: { blockStart: number; inline: number; blockEnd: number }
}

/** The footer's default wording, used when a caller has no translation to hand. */
export const PAGE_SHEET_PATTERN = 'page {page} of {total}'

export function pageSheetCss(
  articles: readonly PageSheetArticle[],
  options: PageSheetOptions = {},
): string {
  const marginsMm = options.marginsMm ?? PRINT_MARGIN_MM
  const pattern = options.pattern ?? PAGE_SHEET_PATTERN
  const named = articles
    .map((article, index) => {
      const counters = sheetFooterContent(pattern, article.numerals ?? options.numerals ?? 'latn')
      const address = article.address.trim()
      const content = address.length > 0 ? `"${cssString(address)} · " ${counters}` : counters
      return `@page lhsheet-${index} {
  @bottom-center {
    content: ${content};
    font-size: 8pt;
    color: #555;
    direction: ${article.dir};
  }
}

.lh-psheet--${index} { page: lhsheet-${index}; }`
    })
    .join('\n\n')
  return `@page { margin: ${marginsMm.blockStart}mm ${marginsMm.inline}mm ${marginsMm.blockEnd}mm; }

${named}

.lh-psheet {
  color: #111;
  background: #fff;
  font-size: 11pt;
  line-height: 1.45;
  text-align: start;
}

.lh-psheet--next { break-before: page; page-break-before: always; }

.lh-psheet-name {
  font-size: 1.6em;
  font-weight: 700;
  line-height: 1.2;
  margin: 0 0 6mm;
  break-after: avoid;
  page-break-after: avoid;
}

.lh-psheet-empty { font-style: italic; }

.lh-pb { margin-block: 0 4mm; }
.lh-pb--keep { break-inside: avoid; page-break-inside: avoid; }
.lh-pb--flow { orphans: 2; widows: 2; }
.lh-pb--head { break-after: avoid; page-break-after: avoid; }
.lh-pb--surface {
  border-inline-start: 0.6pt solid #999;
  padding-inline-start: 3mm;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
.lh-pb--items li { break-inside: avoid; page-break-inside: avoid; }
.lh-pb img { max-inline-size: 100%; block-size: auto; break-inside: avoid; }

/* Paper has no dark mode: the sheet is light and its words dark whatever the screen shows
   (DSG-9500.2, PLAT-253 rule 4). A block keeps its surface as a hairline edge and never a shadow
   (DSG-9500.4). */
.lh-psheet,
.lh-psheet * {
  color: #111 !important;
  background-color: transparent !important;
  box-shadow: none !important;
  text-shadow: none !important;
}
.lh-psheet { background-color: #fff !important; }
.lh-psheet * { border-color: #666 !important; }
.lh-psheet a { text-decoration: underline; }

@media screen {
  .lh-psheet {
    max-inline-size: 180mm;
    margin-inline: auto;
    padding: ${marginsMm.blockStart}mm ${marginsMm.inline}mm;
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.18) !important;
  }
  .lh-psheet + .lh-psheet { margin-block-start: 10mm; }
}
`
}
