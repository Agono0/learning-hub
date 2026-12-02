/**
 * Footnote rules (spec 05.36, KNW-500 and KNW-501).
 *
 * Presentation lives in `../blocks/footnotes`: that module numbers and renders
 * what a document already contains. This one owns the rules a document has to
 * satisfy before it is rendered, and the rewrite inline footnotes need:
 *
 *  - a label is 1 to 30 characters of letters, digits or hyphen (Arabic letters
 *    included, so an Arabic page can label its own notes);
 *  - an inline footnote `^[text]` creates both the marker and the note;
 *  - a footnote inside code is not a footnote (KNW-500 rule 8);
 *  - a page holds at most 500 footnotes (KNW-501 rule 7).
 */

/** Longest label KNW-500 rule 3 allows. */
export const FOOTNOTE_LABEL_MAX_LENGTH = 30

/** Most footnotes one page may hold, KNW-501 rule 7. */
export const FOOTNOTE_MAX_PER_PAGE = 500

const LABEL_RE = /^[\p{L}\p{Nd}-]+$/u

/**
 * True when `label` is a legal footnote label: 1 to 30 characters, each a
 * letter, a decimal digit or a hyphen. Length counts code points, not UTF-16
 * units, so an Arabic label is measured the way a person reads it.
 */
export function isValidFootnoteLabel(label: string): boolean {
  const points = Array.from(label)
  if (points.length < 1 || points.length > FOOTNOTE_LABEL_MAX_LENGTH) return false
  return LABEL_RE.test(label)
}

const FENCE_RE = /^\s*(`{3,}|~{3,})/

/** Mask the inline code spans of one line: same length, backticks replaced by spaces. */
function maskInlineCode(line: string): string {
  let out = line
  let i = 0
  while (i < line.length) {
    if (line[i] !== '`') {
      i++
      continue
    }
    const start = i
    let run = 0
    while (line[i + run] === '`') run++
    let j = i + run
    let close = -1
    while (j < line.length) {
      if (line[j] === '`') {
        let other = 0
        while (line[j + other] === '`') other++
        if (other === run) {
          close = j
          break
        }
        j += other
        continue
      }
      j++
    }
    if (close === -1) {
      // An unmatched run is literal text, so it hides nothing.
      i = start + run
      continue
    }
    const end = close + run
    out = out.slice(0, start) + ' '.repeat(end - start) + out.slice(end)
    i = end
  }
  return out
}

/**
 * Replace fenced blocks and inline code spans with spaces, keeping every other
 * character and every newline where it was. A footnote inside code is not a
 * footnote (KNW-500 rule 8), and masking rather than deleting keeps offsets and
 * line numbers valid against the original document.
 */
export function maskCodeSpans(doc: string): string {
  const lines = doc.split('\n')
  const out: string[] = []
  let inFence = false
  let fenceChar = ''
  for (const line of lines) {
    const fence = FENCE_RE.exec(line)
    if (fence) {
      const char = fence[1][0]
      if (!inFence) {
        inFence = true
        fenceChar = char
      } else if (char === fenceChar) {
        inFence = false
      }
      out.push(' '.repeat(line.length))
      continue
    }
    out.push(inFence ? ' '.repeat(line.length) : maskInlineCode(line))
  }
  return out.join('\n')
}

/** True when the character at `index` is escaped by an odd run of backslashes. */
function escapedAt(text: string, index: number): boolean {
  let backslashes = 0
  for (let i = index - 1; i >= 0 && text[i] === '\\'; i--) backslashes++
  return backslashes % 2 === 1
}

const INLINE_RE = /\^\[([^\]\n]*)\]/g

export interface InlineFootnoteExpansion {
  /** The document with each inline footnote replaced by a generated marker. */
  text: string
  /** Generated labels, in reading order. */
  labels: string[]
  /** Inline footnotes left alone because the page already holds the cap. */
  overflow: number
}

/**
 * Expand inline footnotes `^[text]` into a marker plus a definition at the end of
 * the page (KNW-500 rule 2). An inline footnote inside code, or with a caret
 * escaped by a backslash, is left as literal text. Generated labels never clash
 * with a label the document already uses, and the page cap is honored: footnotes
 * past it are left as literal text and counted in `overflow`.
 */
export function expandInlineFootnotes(
  doc: string,
  existingLabels: Iterable<string> = [],
): InlineFootnoteExpansion {
  const masked = maskCodeSpans(doc)
  const taken = new Set<string>(existingLabels)
  for (const label of documentLabels(masked)) taken.add(label)
  const room = Math.max(0, FOOTNOTE_MAX_PER_PAGE - taken.size)

  const found: { start: number; end: number; body: string }[] = []
  INLINE_RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = INLINE_RE.exec(masked)) !== null) {
    if (escapedAt(masked, m.index)) continue
    if (m[1].trim() === '') continue
    found.push({ start: m.index, end: m.index + m[0].length, body: m[1] })
  }

  const labels: string[] = []
  let overflow = 0
  let counter = 0
  const chosen: { label: string; body: string }[] = []
  for (const hit of found) {
    if (chosen.length >= room) {
      overflow++
      continue
    }
    let label = ''
    do {
      counter++
      label = `inline-${counter}`
    } while (taken.has(label))
    taken.add(label)
    labels.push(label)
    chosen.push({ label, body: hit.body })
  }

  // Replace from the end so earlier offsets stay valid.
  const edits = found.filter((_, i) => i < chosen.length)
  let text = doc
  for (let i = edits.length - 1; i >= 0; i--) {
    const hit = edits[i]
    text = `${text.slice(0, hit.start)}[^${chosen[i].label}]${text.slice(hit.end)}`
  }
  if (chosen.length > 0) {
    const definitions = chosen.map((c) => `[^${c.label}]: ${c.body}`).join('\n')
    const trimmed = text.replace(/\n+$/, '')
    text = `${trimmed}\n\n${definitions}\n`
  }
  return { text, labels, overflow }
}

/** Every footnote label the document already mentions, referenced or defined. */
function documentLabels(maskedDoc: string): string[] {
  const labels = new Set<string>()
  for (const line of maskedDoc.split('\n')) {
    const def = /^ {0,3}\[\^([^\]\s]+)\]:/.exec(line)
    if (def) labels.add(def[1])
  }
  const refs = /\[\^([^\]\s]+)\]/g
  let m: RegExpExecArray | null
  while ((m = refs.exec(maskedDoc)) !== null) {
    if (escapedAt(maskedDoc, m.index)) continue
    labels.add(m[1])
  }
  return [...labels]
}

export interface FootnoteProblem {
  /** What is wrong. */
  code: 'label-invalid' | 'duplicate-definition' | 'unused-definition' | 'too-many-footnotes'
  /** The label the problem is about, or an empty string for a whole page problem. */
  label: string
  /** 1-based line the problem sits on, or null for a whole page problem. */
  line: number | null
  /** How many footnotes the page holds, on `too-many-footnotes` only. */
  count?: number
}

const DEF_LINE_RE = /^ {0,3}\[\^([^\]\s]+)\]:/
const MENTION_RE = /\[\^([^\]\s]+)\]/g

/**
 * Report what is wrong with the footnotes in a document: a label outside the
 * allowed set, a label defined twice, a definition nothing references, or a page
 * over the cap. Code is masked first, so a footnote inside a code span or a fence
 * is neither counted nor reported. A marker with no definition is not a problem:
 * KNW-500 rule 4 renders it as a pending mark.
 */
export function auditFootnotes(doc: string): FootnoteProblem[] {
  const masked = maskCodeSpans(doc)
  const lines = masked.split('\n')
  const problems: FootnoteProblem[] = []
  const definedAt = new Map<string, number>()
  const duplicate: FootnoteProblem[] = []
  const mentioned = new Map<string, number>()

  for (let i = 0; i < lines.length; i++) {
    const def = DEF_LINE_RE.exec(lines[i])
    if (def) {
      if (definedAt.has(def[1])) {
        duplicate.push({ code: 'duplicate-definition', label: def[1], line: i + 1 })
      } else {
        definedAt.set(def[1], i + 1)
      }
      continue
    }
    MENTION_RE.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = MENTION_RE.exec(lines[i])) !== null) {
      if (escapedAt(lines[i], m.index)) continue
      if (!mentioned.has(m[1])) mentioned.set(m[1], i + 1)
    }
  }

  const firstLine = new Map<string, number>(mentioned)
  for (const [label, line] of definedAt) if (!firstLine.has(label)) firstLine.set(label, line)

  for (const [label, line] of firstLine) {
    if (!isValidFootnoteLabel(label)) problems.push({ code: 'label-invalid', label, line })
  }
  for (const [label, line] of definedAt) {
    if (!mentioned.has(label)) problems.push({ code: 'unused-definition', label, line })
  }
  problems.push(...duplicate)
  if (firstLine.size > FOOTNOTE_MAX_PER_PAGE) {
    problems.push({ code: 'too-many-footnotes', label: '', line: null, count: firstLine.size })
  }
  return problems.sort(
    (a, b) => (a.line ?? Number.MAX_SAFE_INTEGER) - (b.line ?? Number.MAX_SAFE_INTEGER),
  )
}
