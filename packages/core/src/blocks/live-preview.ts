/**
 * Live-preview editor logic (PR-A, editor core). Pure and DOM free.
 *
 * Markdown stays the source of truth. `splitSegments` cuts the document into
 * segments, one per visual block: a heading line, a list item, a fenced code
 * block, a callout, a paragraph and so on. Segments are joined with exactly one
 * "\n", so `joinSegments(splitSegments(md)) === md` for any input. The editor
 * shows the segment holding the caret as raw Markdown and draws the others.
 *
 * Offsets are UTF-16 code unit indexes into the whole document, the unit the DOM
 * selection uses, so Arabic and emoji text map correctly.
 */
import { parseKnownCalloutLine } from './callouts'

import { isBookmarkLine } from './bookmark'
import { isColumnListLine } from './columns'
import { isEmbedLine } from './embeds'
import { isTabsLine } from './tabs'
import { isDateLine } from './date-line'
import { mediaLineCount } from './media'

export type SegmentKind =
  | 'blank'
  | 'heading'
  | 'hr'
  | 'list'
  | 'task'
  | 'quote'
  | 'callout'
  | 'code'
  | 'mermaid'
  | 'math'
  | 'footnote'
  | 'toggle'
  | 'columns'
  | 'bookmark'
  | 'embed'
  | 'tabs'
  | 'date'
  | 'media'
  | 'table'
  | 'paragraph'

export interface Segment {
  index: number
  /** Offset of the first character in the document. */
  start: number
  /** Offset after the last character, excluding the separating newline. */
  end: number
  kind: SegmentKind
  /** Raw Markdown of the segment. */
  text: string
}

const FENCE_RE = /^(\s{0,3})(`{3,}|~{3,})\s*([^`\s]*)/
const HEADING_RE = /^(#{1,6})\s+\S/
const HR_RE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/
const LIST_RE = /^(\s*)([-*+]|\d{1,9}[.)])\s+(\[[ xX]\]\s+)?(.*)$/
/** A toggle's carrier line (blocks/markdown.ts): `<!--lh:block {"type":"toggle",...}-->Title`. */
const TOGGLE_RE = /^<!--lh:block (\{.*?\})-->(.*)$/
const FOOTNOTE_RE = /^\[\^([^\]\s]+)\]:\s?(.*)$/
/** The row under a table header: dashes with optional colons, split by pipes. */
const TABLE_DELIM_RE = /^\s{0,3}\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/

function normalize(md: string): string {
  return md.replace(/\r\n?/g, '\n')
}

/** True when `lines[j]` is a header row and `lines[j + 1]` is the delimiter row under it. */
function isTableStart(lines: readonly string[], j: number): boolean {
  const head = lines[j]
  const delim = lines[j + 1]
  if (head === undefined || delim === undefined) return false
  if (!head.includes('|') || !delim.includes('|')) return false
  if (!delim.includes('-')) return false
  return TABLE_DELIM_RE.test(delim)
}

function isToggleLine(line: string): boolean {
  const m = TOGGLE_RE.exec(line)
  if (!m) return false
  try {
    return (JSON.parse(m[1]!) as { type?: unknown }).type === 'toggle'
  } catch {
    return false
  }
}

/** An image carrier line: it starts a media block only when an image line follows, so alone it is special. */
function isMediaCarrier(line: string): boolean {
  return /^<!--lh:block \{"type":"image"/.test(line)
}

function isSpecialStart(line: string): boolean {
  return (
    line.trim() === '' ||
    FENCE_RE.test(line) ||
    line.trimStart().startsWith('$$') ||
    line.startsWith('>') ||
    HEADING_RE.test(line) ||
    HR_RE.test(line) ||
    LIST_RE.test(line) ||
    FOOTNOTE_RE.test(line) ||
    isToggleLine(line) ||
    isColumnListLine(line) ||
    isBookmarkLine(line) ||
    isEmbedLine(line) ||
    isTabsLine(line) ||
    isDateLine(line) ||
    mediaLineCount([line], 0) > 0 ||
    isMediaCarrier(line)
  )
}

/** Split a document into editor segments. Never throws; round-trips with `joinSegments`. */
export function splitSegments(md: string): Segment[] {
  const lines = normalize(md).split('\n')
  const out: Segment[] = []
  let offset = 0
  let i = 0
  const push = (n: number, kind: SegmentKind) => {
    const text = lines.slice(i, i + n).join('\n')
    out.push({ index: out.length, start: offset, end: offset + text.length, kind, text })
    offset += text.length + 1
    i += n
  }
  while (i < lines.length) {
    const line = lines[i]!
    if (line.trim() === '') {
      push(1, 'blank')
      continue
    }
    const fence = FENCE_RE.exec(line)
    if (fence) {
      const mark = fence[2]!
      let j = i + 1
      while (j < lines.length) {
        const l = lines[j]!.trim()
        if (l.startsWith(mark[0]!.repeat(mark.length)) && /^[`~]+$/.test(l)) {
          j++
          break
        }
        j++
      }
      push(j - i, (fence[3] ?? '').toLowerCase() === 'mermaid' ? 'mermaid' : 'code')
      continue
    }
    if (line.trimStart().startsWith('$$')) {
      const t = line.trim()
      if (t.length > 2 && t.endsWith('$$')) {
        push(1, 'math')
        continue
      }
      let j = i + 1
      while (j < lines.length) {
        const closes = lines[j]!.trim().endsWith('$$')
        j++
        if (closes) break
      }
      push(j - i, 'math')
      continue
    }
    if (line.startsWith('>')) {
      let j = i + 1
      while (j < lines.length && lines[j]!.startsWith('>')) j++
      push(j - i, parseKnownCalloutLine(line) ? 'callout' : 'quote')
      continue
    }
    const mediaLines = mediaLineCount(lines, i)
    if (mediaLines > 0) {
      push(mediaLines, 'media')
      continue
    }
    if (isDateLine(line)) {
      push(1, 'date')
      continue
    }
    if (isBookmarkLine(line)) {
      push(1, 'bookmark')
      continue
    }
    if (isEmbedLine(line)) {
      push(1, 'embed')
      continue
    }
    if (isTabsLine(line)) {
      // The carrier plus every following line indented by two spaces or more, like columns.
      let j = i + 1
      let last = j
      while (j < lines.length) {
        const l = lines[j]!
        if (/^(?: {2,}|\t)\S/.test(l)) {
          j++
          last = j
        } else if (l.trim() === '') j++
        else break
      }
      push(last - i, 'tabs')
      continue
    }
    if (isColumnListLine(line)) {
      // The carrier plus every following line indented by two spaces or more; blank lines stay
      // inside only when more indented text follows them.
      let j = i + 1
      let last = j
      while (j < lines.length) {
        const l = lines[j]!
        if (/^(?: {2,}|\t)\S/.test(l)) {
          j++
          last = j
        } else if (l.trim() === '') j++
        else break
      }
      push(last - i, 'columns')
      continue
    }
    if (isToggleLine(line)) {
      // The carrier line plus every following line indented by two spaces or more, blank
      // lines inside the body included when more indented text follows them.
      let j = i + 1
      let last = j
      while (j < lines.length) {
        const l = lines[j]!
        if (/^(?: {2,}|\t)\S/.test(l)) {
          j++
          last = j
        } else if (l.trim() === '') j++
        else break
      }
      push(last - i, 'toggle')
      continue
    }
    if (FOOTNOTE_RE.test(line)) {
      let j = i + 1
      while (j < lines.length && /^( {4}|\t)\S/.test(lines[j]!)) j++
      push(j - i, 'footnote')
      continue
    }
    if (HEADING_RE.test(line)) {
      push(1, 'heading')
      continue
    }
    if (HR_RE.test(line)) {
      push(1, 'hr')
      continue
    }
    const list = LIST_RE.exec(line)
    if (list) {
      push(1, list[3] ? 'task' : 'list')
      continue
    }
    if (isTableStart(lines, i)) {
      let j = i + 1
      while (j < lines.length && lines[j]!.includes('|') && lines[j]!.trim() !== '') j++
      push(j - i, 'table')
      continue
    }
    let j = i + 1
    while (j < lines.length && !isSpecialStart(lines[j]!) && !isTableStart(lines, j)) j++
    push(j - i, 'paragraph')
  }
  return out
}

/** Join segments back into the document. */
export function joinSegments(segments: readonly Segment[]): string {
  return segments.map((s) => s.text).join('\n')
}

/**
 * Replace one segment's raw text inside `body` and rejoin the rest as it was. `index` is a segment
 * index from `splitSegments(body)`; any other index returns `body` unchanged.
 *
 * This is the write half of drawing a block nested inside a column or a tab: those segments are cut
 * from the parent block's dedented body, so an edit there has to go back through the body rather
 * than through the document. A carrier line is ordinary segment text here and is never rebuilt, so
 * a write cannot drop one and delete a block.
 */
export function replaceSegmentText(body: string, index: number, text: string): string {
  const segments = splitSegments(body)
  if (!segments.some((s) => s.index === index)) return body
  return joinSegments(segments.map((s) => (s.index === index ? { ...s, text } : s)))
}

/** Index of the segment that holds `offset` (a caret at a boundary belongs to the earlier one). */
export function segmentIndexAt(segments: readonly Segment[], offset: number): number {
  if (segments.length === 0) return -1
  for (const s of segments) if (offset >= s.start && offset <= s.end) return s.index
  return offset < 0 ? 0 : segments.length - 1
}

/** Replace [start, end) of the document with `text`. Offsets are clamped. */
export function replaceRange(md: string, start: number, end: number, text: string): string {
  const a = Math.max(0, Math.min(start, md.length))
  const b = Math.max(a, Math.min(end, md.length))
  return md.slice(0, a) + text + md.slice(b)
}

// ─── Direction ──────────────────────────────────────────────────────────────

const RTL_CHAR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/
const LTR_CHAR = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/

/** Direction from the first strong letter, ignoring Markdown markers and digits. Null when none. */
export function textDirection(text: string): 'ltr' | 'rtl' | null {
  for (const ch of text) {
    if (RTL_CHAR.test(ch)) return 'rtl'
    if (LTR_CHAR.test(ch)) return 'ltr'
  }
  return null
}

// ─── Segment meta ───────────────────────────────────────────────────────────

export interface CalloutParts {
  calloutKind: string
  title: string
  body: string
  /** '+' open, '-' closed, '' not foldable. */
  fold: '+' | '-' | ''
}

/** Parse "> [!note] Title" plus quoted body lines. Null when the source is not a callout. */
export function parseCallout(source: string): CalloutParts | null {
  const lines = normalize(source).split('\n')
  const head = parseKnownCalloutLine(lines[0] ?? '')
  if (!head) return null
  const body = lines
    .slice(1)
    .map((l) => l.replace(/^>\s?/, ''))
    .join('\n')
  return {
    calloutKind: head.kind,
    title: head.title.trim(),
    body,
    fold: head.fold,
  }
}

/** TeX and display mode from a math segment. */
export function parseMath(source: string): { display: boolean; tex: string } {
  const t = source.trim()
  const inner = t.replace(/^\$\$/, '').replace(/\$\$$/, '')
  return { display: true, tex: inner.trim() }
}

/** Label and body of a footnote definition. */
export function parseFootnote(source: string): { label: string; body: string } | null {
  const lines = normalize(source).split('\n')
  const m = FOOTNOTE_RE.exec(lines[0] ?? '')
  if (!m) return null
  const rest = lines.slice(1).map((l) => l.replace(/^( {4}|\t)/, ''))
  return { label: m[1]!, body: [m[2]!, ...rest].join('\n').trim() }
}

/** Code of a fenced block, without the fence lines. */
export interface ToggleParts {
  /** The shared open state stored on the block (`props.open`). */
  open: boolean
  /** The toggle's own line of text. */
  title: string
  /** Child Markdown, dedented by one nesting level (two spaces or a tab). */
  body: string
}

/** Parse a `toggle` segment. Null when the first line is not a toggle carrier. */
export function parseToggle(source: string): ToggleParts | null {
  const lines = normalize(source).split('\n')
  const m = TOGGLE_RE.exec(lines[0] ?? '')
  if (!m) return null
  let props: { type?: unknown; props?: { open?: unknown } }
  try {
    props = JSON.parse(m[1]!)
  } catch {
    return null
  }
  if (props.type !== 'toggle') return null
  const body = lines
    .slice(1)
    .map((l) => l.replace(/^( {2}|\t)/, ''))
    .join('\n')
    .replace(/\s+$/, '')
  return { open: props.props?.open === true, title: m[2]!.trim(), body }
}

/** Source text of the toggle with `props.open` set; every other prop and line is kept. */
export function setToggleOpen(source: string, open: boolean): string {
  const lines = normalize(source).split('\n')
  const m = TOGGLE_RE.exec(lines[0] ?? '')
  if (!m) return source
  try {
    const obj = JSON.parse(m[1]!) as { props?: Record<string, unknown> }
    obj.props = { ...(obj.props ?? {}), open }
    lines[0] = `<!--lh:block ${JSON.stringify(obj)}-->${m[2]}`
    return lines.join('\n')
  } catch {
    return source
  }
}

/**
 * Per-user view state key (BLK-044.3): the title plus how many toggles with the same
 * title came earlier, so two "Notes" toggles on one page keep separate overrides.
 */
export function toggleViewKey(title: string, earlierSameTitle: number): string {
  return `${earlierSameTitle}:${title.trim().toLowerCase()}`
}

/**
 * Per-user view state key for a tabs block (BLK-270): its labels, in order, lower-cased. The active
 * tab is view state and is never written into the document, so it is remembered per reader the same
 * way a toggle's open state is. Two tabs blocks with the same labels on one page share a key, which
 * is the one case where remembering the wrong index cannot show the wrong content.
 */
export function tabsViewKey(labels: readonly string[]): string {
  return labels.map((label) => label.trim().toLowerCase()).join('\u0000')
}

/** The override wins when present, so reading a shared page never rewrites the shared state. */
export function resolveToggleOpen(shared: boolean, override: boolean | undefined): boolean {
  return override ?? shared
}

export function parseFence(source: string): { info: string; code: string } {
  const lines = normalize(source).split('\n')
  const open = FENCE_RE.exec(lines[0] ?? '')
  const info = open?.[3] ?? ''
  const rest = lines.slice(1)
  const last = rest[rest.length - 1]?.trim() ?? ''
  if (rest.length > 0 && /^[`~]{3,}$/.test(last)) rest.pop()
  return { info, code: rest.join('\n') }
}

/** Column alignment as written in the delimiter row; null when the column has no colon. */
export type TableAlign = 'start' | 'center' | 'end' | null

export interface TableParts {
  header: string[]
  align: TableAlign[]
  rows: string[][]
}

/** Split one table line into cells, dropping the outer pipes and keeping escaped ones. */
function tableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  const cells: string[] = []
  let cell = ''
  for (let k = 0; k < trimmed.length; k++) {
    const ch = trimmed[k]!
    if (ch === '\\' && trimmed[k + 1] === '|') {
      cell += '|'
      k++
      continue
    }
    if (ch === '|') {
      cells.push(cell.trim())
      cell = ''
      continue
    }
    cell += ch
  }
  cells.push(cell.trim())
  return cells
}

/**
 * Header, alignment and body rows of a Markdown table segment. Null when the segment is not a table
 * (no delimiter row). Rows shorter than the header are padded, longer rows are cut, so the drawing
 * never shifts a column.
 */
export function parseTable(source: string): TableParts | null {
  const lines = normalize(source)
    .split('\n')
    .filter((l) => l.trim() !== '')
  if (lines.length < 2) return null
  const delim = lines[1]!
  if (!TABLE_DELIM_RE.test(delim) || !delim.includes('-')) return null
  const header = tableCells(lines[0]!)
  const align = tableCells(delim).map((c): TableAlign => {
    const start = c.startsWith(':')
    const end = c.endsWith(':')
    if (start && end) return 'center'
    if (end) return 'end'
    if (start) return 'start'
    return null
  })
  const width = Math.max(header.length, align.length)
  const rows = lines.slice(2).map((l) => {
    const cells = tableCells(l)
    return Array.from({ length: width }, (_, k) => cells[k] ?? '')
  })
  return {
    header: Array.from({ length: width }, (_, k) => header[k] ?? ''),
    align: Array.from({ length: width }, (_, k) => align[k] ?? null),
    rows,
  }
}

// ─── Triggers ───────────────────────────────────────────────────────────────

export interface TriggerMatch {
  kind: 'slash' | 'wikilink'
  query: string
  /** Document range of the trigger characters plus the query. */
  start: number
  end: number
}

const SLASH_QUERY = /^[^\s/[\]]*$/

/**
 * The "/" or "[[" trigger active at `caret`, or null. Code, math and mermaid
 * segments never trigger. A wikilink ends at "]]" or a newline; a slash needs the
 * start of a line or whitespace before it.
 */
export function detectTrigger(md: string, caret: number): TriggerMatch | null {
  const text = normalize(md)
  if (caret < 0 || caret > text.length) return null
  const segs = splitSegments(text)
  const seg = segs[segmentIndexAt(segs, caret)]
  if (!seg || seg.kind === 'code' || seg.kind === 'mermaid' || seg.kind === 'math') return null
  const lineStart = text.lastIndexOf('\n', caret - 1) + 1
  const before = text.slice(lineStart, caret)
  const wl = before.lastIndexOf('[[')
  if (wl >= 0 && !before.slice(wl + 2).includes(']]')) {
    const query = before.slice(wl + 2)
    if (!query.includes('[')) return { kind: 'wikilink', query, start: lineStart + wl, end: caret }
  }
  const sl = before.lastIndexOf('/')
  if (sl >= 0 && (sl === 0 || /\s/.test(before[sl - 1]!))) {
    const query = before.slice(sl + 1)
    if (SLASH_QUERY.test(query)) return { kind: 'slash', query, start: lineStart + sl, end: caret }
  }
  return null
}

// ─── Typing helpers ─────────────────────────────────────────────────────────

export type EnterAction = { kind: 'continue'; prefix: string } | { kind: 'exit' } | null

/**
 * What Enter should do at the end of a list or task line. `continue` gives the
 * prefix of the next line (numbers count up, tasks reset to unchecked); `exit`
 * means the item was empty, so remove the marker. Null for a non-list line.
 */
export function listEnter(line: string): EnterAction {
  const m = LIST_RE.exec(line)
  if (!m) return null
  const indent = m[1]!
  const marker = m[2]!
  const task = m[3]
  if ((m[4] ?? '').trim() === '') return { kind: 'exit' }
  const num = /^(\d{1,9})([.)])$/.exec(marker)
  const next = num ? `${Number(num[1]) + 1}${num[2]}` : marker
  return { kind: 'continue', prefix: `${indent}${next} ${task ? '[ ] ' : ''}` }
}

/**
 * Toggle an inline marker (`**`, `*`, `~~`, `` ` ``) around [start, end). Wraps when
 * absent and unwraps when the selection is already wrapped. Returns the new
 * document and the new selection.
 */
export function toggleWrap(
  md: string,
  start: number,
  end: number,
  marker: string,
): { text: string; start: number; end: number } {
  const n = marker.length
  const a = Math.max(0, Math.min(start, end))
  const b = Math.min(md.length, Math.max(start, end))
  if (md.slice(a - n, a) === marker && md.slice(b, b + n) === marker && a >= n) {
    return { text: md.slice(0, a - n) + md.slice(a, b) + md.slice(b + n), start: a - n, end: b - n }
  }
  const sel = md.slice(a, b)
  if (sel.length >= 2 * n && sel.startsWith(marker) && sel.endsWith(marker)) {
    return {
      text: md.slice(0, a) + sel.slice(n, sel.length - n) + md.slice(b),
      start: a,
      end: b - 2 * n,
    }
  }
  return { text: md.slice(0, a) + marker + sel + marker + md.slice(b), start: a + n, end: b + n }
}
