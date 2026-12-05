/**
 * CNV-004: a table becomes a Markdown table with a header line and a separator, a headerless table
 * guesses its first row and says so, spans repeat their text, a very large table falls back to text
 * lines, and a layout table is flattened without a loss (spec 17.09).
 */
import { findOpen, findRegion, nextTag, plainText } from './html'
import { addLoss, mergeLosses, type LossList } from './loss'

export const MAX_TABLE_COLUMNS = 12
export const MAX_TABLE_ROWS = 200

export type CellConverter = (html: string) => { markdown: string; losses: LossList }

export interface Cell {
  text: string
  raw?: string
  header: boolean
  colspan: number
  rowspan: number
}

export interface ParsedTable {
  rows: Cell[][]
  headerRow: boolean
  layout: boolean
  nested: number
  losses: LossList
}

function cellsIn(
  rowInner: string,
  convert: CellConverter,
): { cells: Cell[]; losses: LossList; nested: number } {
  const cells: Cell[] = []
  let losses: LossList = {}
  let nested = 0
  let cursor = 0
  for (;;) {
    const tag = nextTag(rowInner, cursor)
    if (tag === null) break
    cursor = tag.end
    if (tag.closing) continue
    if (tag.name !== 'td' && tag.name !== 'th') continue
    const region = findRegion(rowInner, tag.name, tag.end)
    const inner = region === null ? '' : region.inner
    cursor = region === null ? tag.end : region.end
    if (/<table[\s>]/i.test(inner)) {
      nested += 1
      losses = addLoss(losses, 'nested_table')
    }
    const markdown = convert(inner.replace(/<table[\s\S]*?<\/table>/gi, ' ')).markdown
    const text = markdown.replace(/\n+/g, ' ').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim()
    const colspan = Math.max(1, Number.parseInt(tag.attrs.colspan ?? '1', 10) || 1)
    const rowspan = Math.max(1, Number.parseInt(tag.attrs.rowspan ?? '1', 10) || 1)
    if (colspan > 1 || rowspan > 1) losses = addLoss(losses, 'table_span')
    cells.push({ text, raw: markdown.trim(), header: tag.name === 'th', colspan, rowspan })
  }
  return { cells, losses, nested }
}

export function parseTable(inner: string, convert: CellConverter): ParsedTable {
  const rows: Cell[][] = []
  let losses: LossList = {}
  let nested = 0
  let headerRow = /<thead[\s>]/i.test(inner)
  let cursor = 0
  for (;;) {
    const rowOpen = findOpen(inner, 'tr', cursor)
    if (rowOpen === null) break
    const region = findRegion(inner, 'tr', rowOpen.end)
    const rowInner = region === null ? '' : region.inner
    cursor = region === null ? rowOpen.end : region.end
    const parsed = cellsIn(rowInner, convert)
    losses = mergeLosses(losses, parsed.losses)
    nested += parsed.nested
    if (parsed.cells.length === 0) continue
    if (rows.length === 0 && !headerRow && parsed.cells.every((cell) => cell.header))
      headerRow = true
    rows.push(parsed.cells)
  }
  const width = rows.reduce(
    (max, row) =>
      Math.max(
        max,
        row.reduce((sum, cell) => sum + cell.colspan, 0),
      ),
    0,
  )
  const nestedBlocks = rows.some((row) =>
    row.some((cell) => /<(p|div|h[1-6]|ul|ol|blockquote|section|table)\b/i.test(cell.raw ?? '')),
  )
  const layout = rows.length <= 1 || (width <= 1 && nestedBlocks)
  return { rows, headerRow, layout, nested, losses }
}

/** Rules 5: a spanning cell repeats its text in each covered cell. */
export function expandGrid(rows: Cell[][]): string[][] {
  const grid: string[][] = []
  const pending = new Map<number, { text: string; remaining: number }>()
  for (const row of rows) {
    const line: string[] = []
    for (const [col, held] of [...pending.entries()].sort((a, b) => a[0] - b[0])) {
      line[col] = held.text
      if (held.remaining <= 1) pending.delete(col)
      else pending.set(col, { text: held.text, remaining: held.remaining - 1 })
    }
    let col = 0
    for (const cell of row) {
      while (line[col] !== undefined) col += 1
      line[col] = cell.text
      for (let extra = 1; extra < cell.colspan; extra += 1) line[col + extra] = cell.text
      if (cell.rowspan > 1) pending.set(col, { text: cell.text, remaining: cell.rowspan - 1 })
      col += cell.colspan
    }
    grid.push(line)
  }
  return grid
}

function pad(line: string[], width: number): string[] {
  const out = [...line]
  while (out.length < width) out.push('')
  return out.map((cell) => cell ?? '')
}

export interface TableResult {
  markdown: string
  losses: LossList
}

export function tableToMarkdown(inner: string, convert: CellConverter): TableResult {
  const parsed = parseTable(inner, convert)
  let losses = parsed.losses
  const grid = expandGrid(parsed.rows)
  const width = grid.reduce((max, row) => Math.max(max, row.length), 0)
  if (parsed.layout) {
    const paragraphs = parsed.rows
      .map((row) =>
        row
          .map((cell) => cell.raw ?? cell.text)
          .filter((text) => text !== '')
          .join('\n\n'),
      )
      .filter((line) => line !== '')
    return { markdown: paragraphs.join('\n\n'), losses }
  }
  if (width > MAX_TABLE_COLUMNS || grid.length > MAX_TABLE_ROWS) {
    losses = addLoss(losses, 'table_too_large')
    return {
      markdown: grid.map((row) => pad(row, width).join(' | ')).join('\n'),
      losses,
    }
  }
  let header = parsed.headerRow
  if (!header) {
    header = true
    losses = addLoss(losses, 'table_header_guess')
  }
  const lines: string[] = []
  const headerCells = pad(grid[0] ?? [], width)
  lines.push(headerCells.join(' | '))
  lines.push(headerCells.map(() => '---').join(' | '))
  for (const row of grid.slice(1)) lines.push(pad(row, width).join(' | '))
  return { markdown: lines.join('\n'), losses }
}

/** Rule 7: a layout table becomes its paragraphs, and its text is never counted as a loss. */
export function layoutTableText(inner: string, convert: CellConverter): string {
  const parsed = parseTable(inner, convert)
  return parsed.rows
    .map((row) =>
      row
        .map((cell) => cell.raw ?? cell.text)
        .filter((text) => text !== '')
        .join('\n\n'),
    )
    .filter((line) => line !== '')
    .join('\n\n')
}

export function tableCellText(html: string): string {
  return plainText(html).replace(/\s+/g, ' ').trim()
}
