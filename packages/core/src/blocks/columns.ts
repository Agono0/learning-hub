/**
 * Columns block rules for the live-preview editor (BLK-060.1, BLK-060.3, BLK-060.4, BLK-268).
 *
 * In Markdown a column list is a carrier line `<!--lh:block {"type":"column_list","props":{}}-->`
 * with `column` carrier lines one level in (`props.ratio`), and each column's blocks one more
 * level in. Ratios are fractions that sum to 1. Reading order is source order; only the visual
 * order mirrors in RTL, so nothing here knows about direction.
 */

export const COLUMNS_MIN = 2
export const COLUMNS_MAX = 6
/** BLK-060 acceptance: resizing never takes a column below 15 percent. */
export const COLUMN_MIN_RATIO = 0.15
/** Below this width in CSS pixels the columns stack in reading order (BLK-060.4). */
export const COLUMNS_STACK_BREAKPOINT_PX = 600

export interface ColumnPart {
  ratio: number
  /** The column's blocks as Markdown, dedented to the column's own level. */
  body: string
}

export interface ColumnsParts {
  columns: ColumnPart[]
}

const LIST_RE = /^<!--lh:block (\{.*?\})-->\s*$/
const COLUMN_RE = /^ {2}<!--lh:block (\{.*?\})-->\s*$/

function carrierProps(json: string, type: string): Record<string, unknown> | null {
  try {
    const o = JSON.parse(json) as { type?: unknown; props?: Record<string, unknown> }
    return o.type === type ? (o.props ?? {}) : null
  } catch {
    return null
  }
}

/** True for a `column_list` carrier line. */
export function isColumnListLine(line: string): boolean {
  const m = LIST_RE.exec(line)
  return !!m && carrierProps(m[1]!, 'column_list') !== null
}

/** `n` equal ratios that sum to 1 (the last one absorbs the rounding). */
export function equalRatios(n: number): number[] {
  const count = Math.max(1, Math.floor(n))
  const each = Math.round((1 / count) * 1000) / 1000
  const out = Array.from({ length: count }, () => each)
  out[count - 1] = Math.round((1 - each * (count - 1)) * 1000) / 1000
  return out
}

/**
 * Make any list of ratios safe: finite, at least the minimum, summing to 1. Bad input falls
 * back to equal widths, so a hand edited file never draws a zero-width column.
 */
export function normalizeRatios(ratios: readonly number[]): number[] {
  const n = ratios.length
  if (n === 0) return []
  const usable = ratios.map((r) => (Number.isFinite(r) && r > 0 ? r : 0))
  const total = usable.reduce((a, b) => a + b, 0)
  if (total <= 0 || n * COLUMN_MIN_RATIO > 1) return equalRatios(n)
  let out = usable.map((r) => r / total)
  // Lift small columns to the minimum and take the difference from the wider ones.
  for (let pass = 0; pass < n; pass++) {
    const low = out.map((r) => r < COLUMN_MIN_RATIO)
    if (!low.some(Boolean)) break
    const fixed = low.reduce((a, l) => a + (l ? COLUMN_MIN_RATIO : 0), 0)
    const free = out.reduce((a, r, i) => a + (low[i] ? 0 : r), 0)
    out = out.map((r, i) => (low[i] ? COLUMN_MIN_RATIO : (r / free) * (1 - fixed)))
  }
  const rounded = out.map((r) => Math.round(r * 1000) / 1000)
  const drift = Math.round((1 - rounded.reduce((a, b) => a + b, 0)) * 1000) / 1000
  let widest = 0
  rounded.forEach((r, i) => {
    if (r > rounded[widest]!) widest = i
  })
  rounded[widest] = Math.round((rounded[widest]! + drift) * 1000) / 1000
  return rounded
}

/**
 * Move the divider after column `index` by `delta` (a fraction of the list width). The two
 * neighbours trade width and neither goes below the minimum; other columns are untouched.
 */
export function resizeColumns(ratios: readonly number[], index: number, delta: number): number[] {
  if (index < 0 || index >= ratios.length - 1 || !Number.isFinite(delta)) return [...ratios]
  const a = ratios[index]!
  const b = ratios[index + 1]!
  const pair = a + b
  const nextA = Math.min(pair - COLUMN_MIN_RATIO, Math.max(COLUMN_MIN_RATIO, a + delta))
  const out = [...ratios]
  out[index] = Math.round(nextA * 1000) / 1000
  out[index + 1] = Math.round((pair - nextA) * 1000) / 1000
  return out
}

/** BLK-060 acceptance: a list with fewer than two columns dissolves back to plain blocks. */
export function shouldDissolve(columnCount: number): boolean {
  return columnCount < COLUMNS_MIN
}

/** Parse a `columns` segment. Null when the first line is not a column list carrier. */
export function parseColumns(source: string): ColumnsParts | null {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  if (!isColumnListLine(lines[0] ?? '')) return null
  const found: { ratio: number; lines: string[] }[] = []
  for (const line of lines.slice(1)) {
    const m = COLUMN_RE.exec(line)
    const props = m ? carrierProps(m[1]!, 'column') : null
    if (props) {
      const ratio = typeof props.ratio === 'number' ? props.ratio : NaN
      found.push({ ratio, lines: [] })
    } else if (found.length > 0) {
      found[found.length - 1]!.lines.push(line.replace(/^ {2}/, ''))
    }
  }
  const capped = found.slice(0, COLUMNS_MAX)
  const ratios = normalizeRatios(capped.map((c) => c.ratio))
  return {
    columns: capped.map((c, i) => ({
      ratio: ratios[i]!,
      body: c.lines
        .map((l) => l.replace(/^ {2}/, ''))
        .join('\n')
        .replace(/^\s+|\s+$/g, ''),
    })),
  }
}

/** Rewrite the `ratio` of each column carrier in `source`; all other lines are kept as they are. */
export function setColumnRatios(source: string, ratios: readonly number[]): string {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  let n = 0
  return lines
    .map((line) => {
      const m = COLUMN_RE.exec(line)
      if (!m || carrierProps(m[1]!, 'column') === null || n >= ratios.length) return line
      const obj = JSON.parse(m[1]!) as { props?: Record<string, unknown> }
      obj.props = { ...(obj.props ?? {}), ratio: ratios[n++] }
      return `  <!--lh:block ${JSON.stringify(obj)}-->`
    })
    .join('\n')
}

/** Markdown for a new column list with `n` empty equal columns (the slash menu inserts this). */
export function newColumnsMarkdown(n: number): string {
  const count = Math.min(COLUMNS_MAX, Math.max(COLUMNS_MIN, Math.floor(n)))
  const ratios = equalRatios(count)
  const head = '<!--lh:block {"type":"column_list","props":{}}-->'
  const cols = ratios.map((r) => `  <!--lh:block {"type":"column","props":{"ratio":${r}}}-->\n    `)
  return [head, ...cols].join('\n')
}
