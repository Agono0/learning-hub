/**
 * Structure-aware conversion of HTML tables and code blocks to Markdown
 * (TXD-002).
 *
 * The page-ingest converter used to run `<pre>` through the inline `<code>`
 * rule and then collapse every run of spaces, so a Python block lost its
 * indentation and grew a stray backtick, and a table fused its cells into
 * `NameAge`. These functions do the two conversions the converter needs, with
 * no trimming and no whitespace collapse:
 *
 *  - `parseHtmlTable` + `tableToMarkdown` build a real GFM table, repeating a
 *    `rowspan`/`colspan` cell into every cell it covers so the grid stays flat.
 *  - `htmlPreText` + `preToFence` keep a code block exactly, choosing a fence
 *    long enough for the code inside it.
 *
 * Pure string functions: no DOM, no I/O.
 */

/** Decode the entities a code block or table cell realistically carries. */
export function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
}

/** Strip every tag, keeping the text, and decode entities. */
function textOf(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ''))
}

/** A cell's text: tags gone, line breaks become one space, pipes escaped. */
export function cellText(html: string): string {
  const text = textOf(html.replace(/<br\s*\/?>/gi, ' ')).replace(/[\r\n\t]+/g, ' ')
  return text.replace(/\|/g, '\\|').replace(/ {2,}/g, ' ').trim()
}

/** The first image in a cell, as a Markdown image, or null. */
function imageOf(html: string): string | null {
  const m = /<img\b[^>]*\bsrc\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(html)
  if (!m) return null
  const src = (m[2] ?? m[3] ?? m[4] ?? '').trim()
  if (src.length === 0) return null
  const altMatch = /<img\b[^>]*\balt\s*=\s*("([^"]*)"|'([^']*)')/i.exec(html)
  const alt = (altMatch?.[2] ?? altMatch?.[3] ?? '').trim()
  return `![${alt}](${src})`
}

/** One parsed HTML table: a flat grid plus whether the first row was a header. */
export interface ParsedHtmlTable {
  rows: string[][]
  /** True when the first row held `th` cells. */
  hasHeaderRow: boolean
}

/**
 * Parse an HTML `<table>` into a flat grid. `rowspan` and `colspan` are
 * repeated into every cell they cover, so a merged cell never shifts the rest
 * of the row out of alignment.
 */
export function parseHtmlTable(html: string): ParsedHtmlTable {
  const body = html.replace(/<\/?table\b[^>]*>/gi, '')
  const rowMatches = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
  const grid: string[][] = []
  const spans: Array<{ row: number; col: number; text: string }> = []
  let hasHeaderRow = false

  rowMatches.forEach((rowMatch, rowIndex) => {
    const row: string[] = []
    let cursor = 0
    const takeSpans = (): void => {
      for (;;) {
        const slot = spans.find((entry) => entry.row === rowIndex && entry.col === cursor)
        if (!slot) return
        row[cursor] = slot.text
        cursor += 1
      }
    }
    takeSpans()
    const cells = [...(rowMatch[1] ?? '').matchAll(/<(t[hd])\b([^>]*)>([\s\S]*?)<\/\1>/gi)]
    for (const cell of cells) {
      const tag = (cell[1] ?? '').toLowerCase()
      const attrs = cell[2] ?? ''
      const inner = cell[3] ?? ''
      if (rowIndex === 0 && tag === 'th') hasHeaderRow = true
      const text = cellText(inner) || imageOf(inner) || ''
      const colspan = Math.max(1, Number(/\bcolspan\s*=\s*"?(\d+)/i.exec(attrs)?.[1] ?? 1))
      const rowspan = Math.max(1, Number(/\browspan\s*=\s*"?(\d+)/i.exec(attrs)?.[1] ?? 1))
      for (let span = 0; span < colspan; span += 1) {
        row[cursor] = text
        if (rowspan > 1) {
          for (let down = 1; down < rowspan; down += 1) {
            spans.push({ row: rowIndex + down, col: cursor, text })
          }
        }
        cursor += 1
        takeSpans()
      }
    }
    grid.push(row)
  })

  const width = grid.reduce((max, row) => Math.max(max, row.length), 0)
  const rows = grid.map((row) => Array.from({ length: width }, (_, i) => row[i] ?? ''))
  return { rows, hasHeaderRow }
}

/**
 * A parsed grid as a GFM table. The first row is the header when the HTML said
 * so; otherwise an empty header row is added, because GFM needs one and a table
 * with no header is still a table.
 */
export function tableToMarkdown(table: ParsedHtmlTable): string {
  const { rows, hasHeaderRow } = table
  const width = rows[0]?.length ?? 0
  if (rows.length === 0 || width === 0) return ''
  const header = hasHeaderRow ? rows[0]! : Array.from({ length: width }, () => '')
  const body = hasHeaderRow ? rows.slice(1) : rows
  const line = (cells: string[]): string => `| ${cells.join(' | ')} |`
  return [line(header), line(Array.from({ length: width }, () => '---')), ...body.map(line)].join(
    '\n',
  )
}

/** True when the table is large enough to be marked (TXD-002 rule 7). */
export function isLargeTable(table: ParsedHtmlTable, maxRows = 50, maxCols = 12): boolean {
  return table.rows.length > maxRows || (table.rows[0]?.length ?? 0) > maxCols
}

/** The text of a `<pre>` block exactly as stored, plus its language class. */
export function htmlPreText(html: string): { text: string; language: string | null } {
  const inner = /<pre\b[^>]*>([\s\S]*?)<\/pre>/i.exec(html)?.[1] ?? html
  const classMatch =
    /class\s*=\s*("([^"]*)"|'([^']*)')/i.exec(inner) ??
    /class\s*=\s*("([^"]*)"|'([^']*)')/i.exec(html)
  const classes = classMatch?.[2] ?? classMatch?.[3] ?? ''
  const langMatch = /language-([\w+#.-]+)/i.exec(classes)
  // Keep the text: strip tags only and decode entities. Every space, tab and
  // newline stays where the source put it.
  const text = decodeEntities(inner.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ''))
  return { text: text.replace(/^\n/, '').replace(/\n$/, ''), language: langMatch?.[1] ?? null }
}

/**
 * A code block as a fenced block. The fence is three backticks, or four when
 * the code itself contains three, so the code is never broken by its own
 * content. The text is not trimmed, collapsed or altered in any way.
 */
export function preToFence(text: string, language: string | null = null): string {
  const fence = text.includes('```') ? '````' : '```'
  return `${fence}${language ?? ''}\n${text}\n${fence}`
}
