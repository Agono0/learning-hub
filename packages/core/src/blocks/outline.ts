/**
 * Document outline (PR-A, outline panel).
 *
 * Reads the heading list straight from the Markdown source, with the same line rules
 * `importMarkdown` uses, so the outline never disagrees with the blocks the page saves:
 * only `#`, `##` and `###` followed by a space count (the block model has three levels),
 * fenced code, `$$` equations and `>` quote groups are skipped, a line that ends with an
 * odd run of backslashes continues on the next line, and a `<!--lh:block ...-->` carrier in
 * front of the text is not part of the title (its `level` replaces the marker level, and a
 * carrier of another type makes the line another block). Not covered: a carrier on its own line
 * that declares type heading, and carrier `text` overrides; export never writes either.
 *
 * Offsets are UTF-16 code unit indexes into the string as given (CRLF, CR and LF all count
 * as line breaks and keep their real length), so they work as textarea selection offsets and
 * as editor offsets for Arabic text. Pure; no DOM.
 */
import { markdownToRuns } from './markdown-inline'
import { toPlainText } from './text'

export interface OutlineItem {
  /** Position among the headings of the document, starting at 0. */
  index: number
  level: 1 | 2 | 3
  /** Plain title, whitespace collapsed. Empty when the heading has no text. */
  text: string
  /** 0-based source line of the heading marker. */
  line: number
  /** Indent depth of the line (two spaces per level), as the block tree reads it. */
  depth: number
  /** Offset of the first character of the line. */
  start: number
  /** Offset of the first character of the title text (after the marker and its space). */
  from: number
  /** Offset just after the last character of the heading, continuation lines included. */
  to: number
}

const CARRIER = '<!--lh:block '

interface Line {
  text: string
  start: number
}

function splitLines(md: string): Line[] {
  const lines: Line[] = []
  const breaks = /\r\n|\r|\n/g
  let from = 0
  let m: RegExpExecArray | null
  while ((m = breaks.exec(md)) !== null) {
    lines.push({ text: md.slice(from, m.index), start: from })
    from = m.index + m[0].length
  }
  lines.push({ text: md.slice(from), start: from })
  return lines
}

function oddBackslashes(s: string): boolean {
  let n = 0
  for (let i = s.length - 1; i >= 0 && s[i] === '\\'; i--) n++
  return n % 2 === 1
}

/** The JSON object inside a leading carrier comment, or null when absent or not a typed object. */
function carrierOf(content: string): Record<string, unknown> | null {
  if (!content.startsWith(CARRIER)) return null
  const end = content.indexOf('-->')
  if (end < 0) return null
  try {
    const value = JSON.parse(content.slice(CARRIER.length, end)) as unknown
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return typeof (value as { type?: unknown }).type === 'string'
        ? (value as Record<string, unknown>)
        : null
    }
  } catch {
    // keep the visible text
  }
  return null
}

/** Drop a leading carrier comment; returns the text after it. */
function afterCarrier(content: string): string {
  if (!content.startsWith(CARRIER)) return content
  const end = content.indexOf('-->')
  return end < 0 ? content : content.slice(end + 3)
}

/** The headings of a Markdown document in reading order. Never throws. */
export function extractOutline(md: string): OutlineItem[] {
  const lines = splitLines(md)
  const items: OutlineItem[] = []
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].text
    if (raw.trim() === '') continue
    const spaces = /^ */.exec(raw)![0].length
    const content = raw.slice(spaces)

    // A carrier alone on its line is never a heading.
    if (content.startsWith(CARRIER) && afterCarrier(content).trim() === '') continue

    const fence = /^(`{3,})([^`\s]*)\s*$/.exec(content)
    if (fence) {
      let j = i + 1
      while (j < lines.length) {
        const l = lines[j].text
        if (l.slice(spaces).trimEnd() === fence[1] || l.trim() === fence[1]) break
        j++
      }
      i = j
      continue
    }
    if (content.trim() === '$$') {
      let j = i + 1
      while (j < lines.length && lines[j].text.trim() !== '$$') j++
      i = j
      continue
    }
    if (content.startsWith('>')) {
      let j = i
      while (j < lines.length && lines[j].text.slice(spaces).startsWith('>')) j++
      i = j - 1
      continue
    }

    const heading = /^(#{1,3}) (.*)$/.exec(content)
    // Every logical line (heading, list item or paragraph) may continue on the next line.
    let last = i
    let title = heading ? afterCarrier(heading[2]) : ''
    const continues = oddBackslashes(heading ? title : afterCarrier(content))
    if (continues) {
      while (oddBackslashes(lines[last].text) && last + 1 < lines.length) {
        last++
        if (heading) title += `\n${lines[last].text.trimStart()}`
      }
    }
    // The carrier wins over the line marker when the block is read back: a carrier of another
    // type makes this line a different block, and a carrier level replaces the marker level.
    const carrier = heading ? carrierOf(heading[2]) : null
    const carried = carrier && carrier.type !== 'heading' ? true : false
    if (heading && !carried) {
      const carrierLevel = Number((carrier?.props as { level?: unknown } | undefined)?.level)
      const level = Number.isFinite(carrierLevel)
        ? Math.min(3, Math.max(1, carrierLevel))
        : heading[1].length
      const text = toPlainText(markdownToRuns(title)).replace(/\s+/g, ' ').trim()
      const markerEnd = lines[i].start + spaces + heading[1].length + 1
      items.push({
        index: items.length,
        level: level as 1 | 2 | 3,
        text,
        line: i,
        depth: Math.floor(spaces / 2),
        start: lines[i].start,
        from: markerEnd,
        to: lines[last].start + lines[last].text.length,
      })
    }
    i = last
  }
  return items
}

/**
 * The heading the caret is under: the last heading that starts at or before `caret`.
 * Returns -1 before the first heading or for an empty outline.
 */
export function activeOutlineIndex(items: readonly OutlineItem[], caret: number): number {
  let lo = 0
  let hi = items.length - 1
  let found = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (items[mid].start <= caret) {
      found = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return found
}
