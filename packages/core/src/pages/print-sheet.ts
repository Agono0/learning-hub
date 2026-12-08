/**
 * The printed sheet: which blocks a page's paper carries, and what a break may cut.
 *
 * Two models live here and both are in use. `printSheetBlocks` turns a designer's blocks into the
 * rows a sheet draws, with each block's printed height and surface (DSG-9500). `planPrintBlocks`
 * takes a page's markdown and marks what a page break may cut, and `pageSheetCss` emits the paper,
 * the keep-whole rule and the footer counters a planned stack prints with (DSG-9500 to DSG-9501,
 * DSG-2803, DSG-2804).
 */
import { compareSiblings } from '../blocks/order'
import { toPlainText } from '../blocks/text'
import type { Block } from '../blocks/tree'
import { blockAppearance, type BlockSurface } from '../design-tokens/block-appearance'
import { splitSegments, type SegmentKind } from '../blocks/live-preview'
import { firstStrongDirection } from '../editor/direction'
import type { Direction } from './direction'

/** A block up to this many printed lines stays on one sheet (DSG-9501.1). */
export const PRINT_SHORT_LINES = 12
/** Characters one printed line holds at the sheet's column width and type size. */
export const PRINT_LINE_CHARS = 78

export interface PrintSheetBlock {
  block: Block
  surface: BlockSurface
  lines: number
  /** True when the block must not be split across two sheets. */
  short: boolean
  children: PrintSheetBlock[]
}

/** Lines a block's words take on the sheet. An empty block still holds one line. */
export function printLineCount(text: string): number {
  return text
    .split('\n')
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / PRINT_LINE_CHARS)), 0)
}

/** A hidden or deleted block never reaches paper (DSG-9500.7). */
export function printedBlock(block: Block): boolean {
  return block.deletedAt === null && block.props.hidden !== true
}

/** The page as the sheet draws it: visible blocks in their own order, children under their parent. */
export function printSheetBlocks(blocks: readonly Block[]): PrintSheetBlock[] {
  const live = blocks.filter(printedBlock)
  const draw = (parentId: string | null): PrintSheetBlock[] =>
    live
      .filter((block) => block.parentId === parentId)
      .sort(compareSiblings)
      .map((block) => {
        const lines = printLineCount(toPlainText(block.text))
        return {
          block,
          surface: blockAppearance(block.props).surface,
          lines,
          short: lines <= PRINT_SHORT_LINES,
          children: draw(block.id),
        }
      })
  return draw(null)
}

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

/**
 * The direction the sheet runs in: the first strong letter of the body, then of the title, then LTR
 * (DSG-9500). The sheet asks the same question the block editor asks, and answers it with the same
 * rule, so a page prints the way its own blocks drew it. Digits and punctuation state no direction,
 * so a body that opens with a number keeps the direction of the words around it, and Latin inside
 * Arabic prose - a command, a filename, an English term - does not turn an Arabic page around.
 */
export function pageSheetDirection(title: string | null, markdown: string): Direction {
  return firstStrongDirection(markdown) ?? firstStrongDirection(title ?? '') ?? 'ltr'
}

/**
 * Which digits a sheet prints (DSG-2803.4). This takes the reader's stored preference as it is -
 * `auto`, `latn`, `arab` or nothing at all - so a surface passes the setting through the one seam
 * instead of deciding a numbering system at the call site. `arab` prints Arabic-Indic digits; every
 * other value, including `auto` and absent, keeps the digits the app has always shown.
 */
export type SheetNumerals = 'latn' | 'arab'
export type SheetNumeralsPreference = SheetNumerals | 'auto' | (string & {}) | null | undefined

/** One page in the printed stack, with the address its own sheets carry and its own direction. */
export interface PageSheetArticle {
  address: string
  dir: Direction
  /** Digits for this page's sheet numbers; the whole document's setting when left out. */
  numerals?: SheetNumeralsPreference
}

/** The counter style a numeral choice asks for. `arab` prints Arabic-Indic digits. */
const COUNTER_STYLE: Record<SheetNumerals, string> = { latn: '', arab: ', arabic-indic' }

/** The counter style for a stored preference: only `arab` asks for Arabic-Indic digits. */
function counterStyle(numerals: SheetNumeralsPreference): string {
  return COUNTER_STYLE[numerals === 'arab' ? 'arab' : 'latn']
}

/**
 * The footer's own value: the translated "page n of m" pattern with its two places filled by the
 * sheet counters, so the numbers run through the whole printed document rather than per page
 * (DSG-2803.2, DSG-2804.6) and use the locale's digits (DSG-2803.4).
 */
export function sheetFooterContent(
  pattern: string,
  numerals: SheetNumeralsPreference = 'latn',
): string {
  const style = counterStyle(numerals)
  const counters = pattern
    .split(/(\{page\}|\{total\})/)
    .filter((part) => part.length > 0)
    .map((part) => {
      if (part === '{page}') return `counter(page${style})`
      if (part === '{total}') return `counter(pages${style})`
      return `"${cssString(part)}"`
    })
    .join(' ')
  // The counters are one isolated run. On a right-to-left sheet - an Arabic page under an English
  // interface, or Arabic-Indic digits beside Latin words - the paragraph direction otherwise
  // reorders the run against the page's address, and "page 3 of 3" prints as "3 of 3 page". An
  // isolate takes its direction from its own first strong character, so the phrase keeps the order
  // its language gives it while the line around it stays the page's direction (DSG-2803.4).
  // A pattern with no places in it prints no counters, so there is no run to isolate.
  if (!/\{page\}|\{total\}/.test(pattern)) return counters
  return `"${FIRST_STRONG_ISOLATE}" ${counters} "${POP_DIRECTIONAL_ISOLATE}"`
}

/** U+2068: starts a run whose direction comes from its own first strong character. */
const FIRST_STRONG_ISOLATE = '\u2068'
/** U+2069: ends the isolated run. */
const POP_DIRECTIONAL_ISOLATE = '\u2069'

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
  numerals?: SheetNumeralsPreference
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
/* A list item is its own block on the sheet: the page sheet plans one block per item, so the
   break falls between items and never inside one (DSG-9501.5). The rule lands on the block element
   the renderer emits - it draws a div per block, so the earlier ".lh-pb--items li" selector could
   never match anything. It is written after .lh-pb--flow so it outranks it: an item long enough to
   be breakable is still never cut. */
.lh-pb--items { break-inside: avoid; page-break-inside: avoid; }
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
