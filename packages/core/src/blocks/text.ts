/**
 * Rich text run model (BLK-020, BLK-021).
 *
 * A block's text is `Run[]`. A run is `{ t, m?, ref? }`: a piece of text plus the
 * marks that apply to all of it. Adjacent runs with the same marks are merged, so
 * the array is a canonical form and two arrays that read the same compare equal
 * after `normalizeRuns`.
 *
 * An inline object (page mention, date, equation, emoji...) is a run whose text is
 * the single placeholder character U+FFFC and which carries a `ref`. Cursor
 * movement and selection therefore treat it as one character, and Backspace
 * removes it in one press.
 *
 * Offsets in this module are UTF-16 code unit offsets, the unit the DOM uses for
 * selections. Storage code that needs code point offsets converts with
 * `utf16ToCodePoint` and `codePointToUtf16`.
 *
 * Everything here is pure: functions return new arrays and never mutate input.
 */
import { z } from 'zod'

/** Placeholder character for an inline object run. */
export const OBJECT_CHAR = '\uFFFC'

export const MARK_KEYS = [
  'b',
  'i',
  'u',
  's',
  'code',
  'sup',
  'sub',
  'color',
  'bg',
  'href',
  'lang',
] as const
export type MarkKey = (typeof MARK_KEYS)[number]

const BOOLEAN_MARKS = new Set<MarkKey>(['b', 'i', 'u', 's', 'code', 'sup', 'sub'])
const STRING_MARKS = new Set<MarkKey>(['color', 'bg', 'href', 'lang'])

export interface Marks {
  b?: true
  i?: true
  u?: true
  s?: true
  code?: true
  sup?: true
  sub?: true
  color?: string
  bg?: string
  href?: string
  /** Language hint for the run, for mixed Arabic and English text (for example `ar`). */
  lang?: string
}

export type InlineRef =
  | {
      kind: 'page'
      pageId?: string
      title?: string
      alias?: string
      /** `[[Page#Heading]]`: the heading text the link points into. */
      heading?: string
      /** `[[Page#^ID]]`: a block on the target page, by its 26 character block id. */
      blockId?: string
      /** `![[Page]]`: show the target inline instead of linking to it. */
      embed?: true
    }
  | { kind: 'block'; blockId: string; pageId?: string }
  | { kind: 'date'; iso: string; end?: string }
  | { kind: 'person'; userId: string; name?: string }
  | { kind: 'equation'; tex: string }
  | { kind: 'reminder'; iso: string }
  | { kind: 'emoji'; char: string; shortcode?: string }
  | { kind: 'footnote'; id: string }

export interface Run {
  t: string
  m?: Marks
  ref?: InlineRef
}

export type Runs = Run[]

const marksSchema = z
  .object({
    b: z.literal(true).optional(),
    i: z.literal(true).optional(),
    u: z.literal(true).optional(),
    s: z.literal(true).optional(),
    code: z.literal(true).optional(),
    sup: z.literal(true).optional(),
    sub: z.literal(true).optional(),
    color: z.string().max(64).optional(),
    bg: z.string().max(64).optional(),
    href: z.string().max(4096).optional(),
    lang: z.string().max(35).optional(),
  })
  .strict()

const refSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('page'),
    pageId: z.string().optional(),
    title: z.string().optional(),
    alias: z.string().optional(),
    heading: z.string().optional(),
    blockId: z.string().optional(),
    embed: z.literal(true).optional(),
  }),
  z.object({ kind: z.literal('block'), blockId: z.string(), pageId: z.string().optional() }),
  z.object({ kind: z.literal('date'), iso: z.string(), end: z.string().optional() }),
  z.object({ kind: z.literal('person'), userId: z.string(), name: z.string().optional() }),
  z.object({ kind: z.literal('equation'), tex: z.string() }),
  z.object({ kind: z.literal('reminder'), iso: z.string() }),
  z.object({ kind: z.literal('emoji'), char: z.string(), shortcode: z.string().optional() }),
  z.object({ kind: z.literal('footnote'), id: z.string() }),
])

export const runSchema = z.object({
  t: z.string(),
  m: marksSchema.optional(),
  ref: refSchema.optional(),
})
export const runsSchema = z.array(runSchema)

/** Canonical mark object: only truthy keys, in the fixed `MARK_KEYS` order, with code exclusivity applied. */
function canonicalMarks(m: Marks | undefined): Marks | undefined {
  if (!m) return undefined
  const out: Record<string, unknown> = {}
  for (const key of MARK_KEYS) {
    const v = (m as Record<string, unknown>)[key]
    if (BOOLEAN_MARKS.has(key)) {
      if (v === true) out[key] = true
    } else if (STRING_MARKS.has(key)) {
      if (typeof v === 'string' && v.length > 0) out[key] = v
    }
  }
  // Inline code clears color and highlight: code spans have their own look (BLK-021.3).
  if (out.code) {
    delete out.color
    delete out.bg
  }
  return Object.keys(out).length > 0 ? (out as Marks) : undefined
}

function sameMarks(a: Marks | undefined, b: Marks | undefined): boolean {
  const ka = a ? Object.keys(a) : []
  const kb = b ? Object.keys(b) : []
  if (ka.length !== kb.length) return false
  for (const k of ka) {
    if ((a as Record<string, unknown>)[k] !== (b as Record<string, unknown> | undefined)?.[k])
      return false
  }
  return true
}

function cloneRef(ref: InlineRef): InlineRef {
  return { ...ref }
}

/**
 * Canonical form: marks cleaned and ordered, empty runs dropped, adjacent runs with
 * equal marks merged. Inline object runs are never merged or split. Idempotent.
 */
export function normalizeRuns(runs: readonly Run[]): Runs {
  const out: Runs = []
  for (const run of runs) {
    if (run.t.length === 0) continue
    const marks = canonicalMarks(run.m)
    if (run.ref) {
      const r: Run = { t: OBJECT_CHAR, ref: cloneRef(run.ref) }
      if (marks) r.m = marks
      out.push(r)
      continue
    }
    const prev = out[out.length - 1]
    if (prev && !prev.ref && sameMarks(prev.m, marks)) {
      prev.t += run.t
    } else {
      const r: Run = { t: run.t }
      if (marks) r.m = marks
      out.push(r)
    }
  }
  return out
}

/** Total length in UTF-16 code units. An inline object counts as 1. */
export function runsLength(runs: readonly Run[]): number {
  let n = 0
  for (const r of runs) n += r.t.length
  return n
}

/** A single plain run, or no runs for the empty string. */
export function textToRuns(text: string, marks?: Marks): Runs {
  return normalizeRuns([{ t: text, m: marks }])
}

/**
 * Plain text for search indexing, previews and aria labels (BLK-020.4). Inline objects
 * read as their visible label: page title, person name, date, equation source, emoji.
 */
export function toPlainText(runs: readonly Run[]): string {
  let out = ''
  for (const r of runs) {
    if (!r.ref) {
      out += r.t
      continue
    }
    switch (r.ref.kind) {
      case 'page':
        out += r.ref.alias ?? r.ref.title ?? ''
        break
      case 'person':
        out += r.ref.name ?? ''
        break
      case 'date':
      case 'reminder':
        out += r.ref.iso
        break
      case 'equation':
        out += r.ref.tex
        break
      case 'emoji':
        out += r.ref.char
        break
      default:
        break
    }
  }
  return out
}

function clampRange(runs: readonly Run[], from: number, to: number): [number, number] {
  const len = runsLength(runs)
  const a = Math.max(0, Math.min(from, len))
  const b = Math.max(0, Math.min(to, len))
  return a <= b ? [a, b] : [b, a]
}

/** The runs covering `[from, to)`. */
export function sliceRuns(runs: readonly Run[], from: number, to: number): Runs {
  const [a, b] = clampRange(runs, from, to)
  const out: Runs = []
  let pos = 0
  for (const r of runs) {
    const start = pos
    const end = pos + r.t.length
    pos = end
    if (end <= a || start >= b) continue
    if (r.ref) {
      out.push({ ...r, m: r.m ? { ...r.m } : undefined, ref: cloneRef(r.ref) })
      continue
    }
    const piece = r.t.slice(Math.max(a, start) - start, Math.min(b, end) - start)
    out.push({ t: piece, m: r.m ? { ...r.m } : undefined })
  }
  return normalizeRuns(out)
}

/** Split into the runs before and after `offset`. `joinRuns` of the two gives the original back. */
export function splitAt(runs: readonly Run[], offset: number): [Runs, Runs] {
  const len = runsLength(runs)
  const at = Math.max(0, Math.min(offset, len))
  return [sliceRuns(runs, 0, at), sliceRuns(runs, at, len)]
}

export function joinRuns(a: readonly Run[], b: readonly Run[]): Runs {
  return normalizeRuns([...a, ...b])
}

/** Marks in effect at `offset` for typing: those of the character before it, or of the first character at 0. */
export function marksAt(runs: readonly Run[], offset: number): Marks | undefined {
  const len = runsLength(runs)
  if (len === 0) return undefined
  const probe = offset > 0 ? Math.min(offset, len) - 1 : 0
  let pos = 0
  for (const r of runs) {
    if (probe < pos + r.t.length) return r.ref || !r.m ? undefined : { ...r.m }
    pos += r.t.length
  }
  return undefined
}

/**
 * Insert plain text at `offset`. Without explicit `marks` the text takes the marks of
 * the character before the cursor, so typing inside a bold word stays bold. Typing
 * next to an inline object never inherits the object's marks into plain text.
 */
export function insertText(
  runs: readonly Run[],
  offset: number,
  text: string,
  marks?: Marks,
): Runs {
  if (text.length === 0) return normalizeRuns(runs)
  const at = Math.max(0, Math.min(offset, runsLength(runs)))
  const [left, right] = splitAt(runs, at)
  const inherited = marks ?? marksAt(runs, at)
  return normalizeRuns([...left, { t: text, m: inherited }, ...right])
}

/**
 * A whole-block text edit, with the runs kept. The editor hands back plain text; the difference
 * against the stored plain text is one replaced span, so the runs outside it survive (bold, links,
 * inline objects) and the typed text takes the marks of the character before the caret. An inline
 * object survives whole when the edit sits beside it, and is dropped when the edit covers it.
 */
export function editRuns(runs: readonly Run[], next: string): Runs {
  const plain = toPlainText(runs)
  if (next === plain) return normalizeRuns([...runs])
  const max = Math.min(plain.length, next.length)
  let p = 0
  while (p < max && plain[p] === next[p]) p += 1
  let s = 0
  while (s < max - p && plain[plain.length - 1 - s] === next[next.length - 1 - s]) s += 1
  const tailStart = plain.length - s
  const head: Runs = []
  const tail: Runs = []
  let pos = 0
  for (const run of runs) {
    const start = pos
    const end = pos + (run.ref ? toPlainText([run]).length : run.t.length)
    pos = end
    if (run.ref) {
      if (end <= p) head.push({ ...run, ref: cloneRef(run.ref) })
      else if (start >= tailStart) tail.push({ ...run, ref: cloneRef(run.ref) })
      continue
    }
    const headEnd = Math.min(end, p)
    if (headEnd > start)
      head.push({ t: run.t.slice(0, headEnd - start), m: run.m ? { ...run.m } : undefined })
    const tailFrom = Math.max(start, tailStart)
    if (end > tailFrom)
      tail.push({ t: run.t.slice(tailFrom - start), m: run.m ? { ...run.m } : undefined })
  }
  const inserted = next.slice(p, next.length - s)
  const marks = marksBeforePlain(runs, p)
  return normalizeRuns([...head, ...(inserted ? [{ t: inserted, m: marks }] : []), ...tail])
}

/** The marks of the character before a plain offset; none when it is an inline object. */
function marksBeforePlain(runs: readonly Run[], offset: number): Marks | undefined {
  if (offset <= 0) return undefined
  let pos = 0
  for (const run of runs) {
    const end = pos + (run.ref ? toPlainText([run]).length : run.t.length)
    if (offset - 1 < end) return run.ref || !run.m ? undefined : { ...run.m }
    pos = end
  }
  return undefined
}

export function deleteRange(runs: readonly Run[], from: number, to: number): Runs {
  const [a, b] = clampRange(runs, from, to)
  if (a === b) return normalizeRuns(runs)
  return joinRuns(sliceRuns(runs, 0, a), sliceRuns(runs, b, runsLength(runs)))
}

function mapRange(
  runs: readonly Run[],
  from: number,
  to: number,
  fn: (m: Marks | undefined) => Marks | undefined,
): Runs {
  const [a, b] = clampRange(runs, from, to)
  if (a === b) return normalizeRuns(runs)
  const before = sliceRuns(runs, 0, a)
  const middle = sliceRuns(runs, a, b).map((r) => ({ ...r, m: fn(r.m) }))
  const after = sliceRuns(runs, b, runsLength(runs))
  return normalizeRuns([...before, ...middle, ...after])
}

/** Set a mark on a range. Boolean marks take `true`; string marks take a non-empty string. */
export function applyMark(
  runs: readonly Run[],
  from: number,
  to: number,
  key: MarkKey,
  value: true | string = true,
): Runs {
  return mapRange(runs, from, to, (m) => ({ ...m, [key]: value }) as Marks)
}

export function removeMark(runs: readonly Run[], from: number, to: number, key: MarkKey): Runs {
  return mapRange(runs, from, to, (m) => {
    if (!m) return m
    const next: Record<string, unknown> = { ...m }
    delete next[key]
    return next as Marks
  })
}

/** True when every character in the range carries the mark (and the range is not empty). */
export function rangeHasMark(
  runs: readonly Run[],
  from: number,
  to: number,
  key: MarkKey,
): boolean {
  const [a, b] = clampRange(runs, from, to)
  if (a === b) return false
  const covered = sliceRuns(runs, a, b)
  return (
    covered.length > 0 &&
    covered.every((r) => (r.m as Record<string, unknown> | undefined)?.[key] !== undefined)
  )
}

/**
 * Toggle with the mixed selection rule (BLK-021.1): if the whole range already has the
 * mark it is removed, otherwise it is applied to all of it. So a selection that is
 * partly bold becomes all bold on the first press and plain on the second.
 */
export function toggleMark(
  runs: readonly Run[],
  from: number,
  to: number,
  key: MarkKey,
  value: true | string = true,
): Runs {
  return rangeHasMark(runs, from, to, key)
    ? removeMark(runs, from, to, key)
    : applyMark(runs, from, to, key, value)
}

/** Replace the run list with a single inline object at `offset` (after removing `[offset, offset+removeLen)`). */
export function insertObject(
  runs: readonly Run[],
  offset: number,
  ref: InlineRef,
  marks?: Marks,
  removeLen = 0,
): Runs {
  const base = removeLen > 0 ? deleteRange(runs, offset, offset + removeLen) : normalizeRuns(runs)
  const [left, right] = splitAt(base, offset)
  return normalizeRuns([...left, { t: OBJECT_CHAR, ref, m: marks }, ...right])
}

// ─── Offsets (BLK-020.3) ────────────────────────────────────────────────────

/** Number of code points in `text.slice(0, utf16)`. */
export function utf16ToCodePoint(text: string, utf16: number): number {
  const end = Math.max(0, Math.min(utf16, text.length))
  let n = 0
  for (let i = 0; i < end;) {
    const cp = text.codePointAt(i) as number
    i += cp > 0xffff ? 2 : 1
    n += 1
  }
  return n
}

/** UTF-16 offset of the code point at index `codePoint`. */
export function codePointToUtf16(text: string, codePoint: number): number {
  let i = 0
  for (let n = 0; n < codePoint && i < text.length; n++) {
    const cp = text.codePointAt(i) as number
    i += cp > 0xffff ? 2 : 1
  }
  return i
}

/**
 * Grapheme cluster boundaries as UTF-16 offsets, including 0 and `text.length`.
 * Uses `Intl.Segmenter`, so a family emoji or a letter with Arabic combining marks is
 * one step for the cursor (BLK-020.3.1). Falls back to code points where the engine
 * has no segmenter.
 */
export function graphemeBoundaries(text: string): number[] {
  const out = [0]
  const Seg = (
    Intl as unknown as {
      Segmenter?: new (
        l?: string,
        o?: { granularity: string },
      ) => { segment(s: string): Iterable<{ index: number; segment: string }> }
    }
  ).Segmenter
  if (Seg) {
    const seg = new Seg(undefined, { granularity: 'grapheme' })
    for (const part of seg.segment(text)) {
      const end = part.index + part.segment.length
      if (end > out[out.length - 1]) out.push(end)
    }
  } else {
    let i = 0
    while (i < text.length) {
      const cp = text.codePointAt(i) as number
      i += cp > 0xffff ? 2 : 1
      out.push(i)
    }
  }
  if (out[out.length - 1] !== text.length) out.push(text.length)
  return out
}

/** The nearest grapheme boundary at or before `offset` (`dir` -1) or at or after it (`dir` 1). */
export function snapToGrapheme(text: string, offset: number, dir: -1 | 1): number {
  const bounds = graphemeBoundaries(text)
  const at = Math.max(0, Math.min(offset, text.length))
  if (dir === -1) {
    let best = 0
    for (const b of bounds) if (b <= at) best = b
    return best
  }
  for (const b of bounds) if (b >= at) return b
  return text.length
}

/** Offset after Backspace at `offset`: removes one grapheme (or one inline object). Returns the range to delete. */
export function backspaceRange(runs: readonly Run[], offset: number): [number, number] | null {
  if (offset <= 0) return null
  const text = runs.map((r) => r.t).join('')
  const start = snapToGrapheme(text, offset - 1, -1)
  return [start, Math.min(offset, text.length)]
}
