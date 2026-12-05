/**
 * Lines and bidi runs for the page (spec 18/37 VRT-001, VRT-005).
 *
 * Paragraph direction is not enough to render a mixed line correctly. A line that reads right to left and holds a
 * Latin product name, a number or a quotation has to keep those runs in their own direction, or the number reverses
 * and the name jumps to the other end of the line. This module cuts a chapter into the lines the reader draws and each
 * line into runs that carry their own direction, so the renderer places spans and never reverses text itself.
 *
 * The runs always reassemble into the line exactly. That is the invariant the tests hold: a renderer that loses a
 * character is a book that reads wrong, and no styling is worth that.
 */

import { bidiRuns, type Direction, type RunKind } from './bidi'
import type { BookDirection } from './reader-direction'

export type LineKind = 'heading' | 'text' | 'blank'

/** A link inside a line's text: `[start, end)` are offsets in the line's drawn text, `target` is the import's href. */
export interface ProseLink {
  start: number
  end: number
  target: string
}

export interface SourceLine {
  text: string
  kind: LineKind
  /** Heading level when `kind` is `heading`. */
  level: 1 | 2 | 3 | null
  /** Links in the line, present only when there are any. The text carries the label, not the Markdown syntax. */
  links?: ProseLink[]
}

export interface RenderRun {
  text: string
  dir: Direction
  kind: RunKind
}

export interface RenderLine extends SourceLine {
  runs: RenderRun[]
}

const HEADING = /^(#{1,3})\s+(.*)$/
const LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s+/
const NOTE_REFERENCE = /\[\^([^\]]+)\]/g
const NOTE_DEFINITION = /^\[\^([^\]]+)\]:/
const PROSE_LINK = /\[([^\]]*)\]\(([^)\s]+)\)/g

/** Replace `[label](target)` with `label` and say where each label now sits. A link with no label is dropped. */
function extractLinks(text: string): { text: string; links: ProseLink[] } {
  const links: ProseLink[] = []
  let out = ''
  let last = 0
  for (const match of text.matchAll(PROSE_LINK)) {
    out += text.slice(last, match.index)
    last = match.index + match[0].length
    const label = match[1] ?? ''
    if (label === '') continue
    links.push({ start: out.length, end: out.length + label.length, target: match[2] ?? '' })
    out += label
  }
  out += text.slice(last)
  return { text: out, links }
}

/** A chapter as the lines the reader draws. Markdown syntax that carries no text is not shown as text. */
export function linesOf(markdown: string): SourceLine[] {
  const out: SourceLine[] = []
  const raw = markdown.split(/\r?\n/)
  for (let index = 0; index < raw.length; index += 1) {
    const line = raw[index]
    if (line.trim() === '') {
      out.push({ text: '', kind: 'blank', level: null })
      continue
    }
    // A note's definition belongs under the chapter with the notes, not in the prose as a paragraph of its own. It
    // runs to the next blank line, so its wrapped lines go with it rather than being read as body text.
    if (NOTE_DEFINITION.test(line)) {
      while (index + 1 < raw.length) {
        const next = raw[index + 1]
        if (next.trim() === '' || NOTE_DEFINITION.test(next) || HEADING.test(next)) break
        index += 1
      }
      continue
    }
    const heading = HEADING.exec(line)
    if (heading) {
      const level = Math.min(3, Math.max(1, heading[1]?.length ?? 1)) as 1 | 2 | 3
      out.push({ text: heading[2]?.trim() ?? '', kind: 'heading', level })
      continue
    }
    // `[^n1]` is markup, not prose: left in, the reader meets it as literal text inside the sentence. The note itself
    // is listed under the chapter, and this line model has no superscript run to carry a marker, so the reference is
    // removed rather than printed.
    const cleaned = line.replace(LIST_ITEM, '').trim().replace(NOTE_REFERENCE, '')
    const { text, links } = extractLinks(cleaned)
    out.push(
      links.length > 0
        ? { text, kind: 'text', level: null, links }
        : { text, kind: 'text', level: null },
    )
  }
  return out
}

/**
 * One line with its runs. A blank line has no runs; a line with no strong character takes the book's direction, which
 * is why the document direction is passed in rather than defaulted here.
 */
export function renderLine(line: SourceLine, documentDirection: BookDirection): RenderLine {
  if (line.kind === 'blank' || line.text === '') return { ...line, runs: [] }
  const runs: RenderRun[] = bidiRuns(line.text, documentDirection).map((run) => ({
    text: line.text.slice(run.start, run.end),
    dir: run.direction,
    kind: run.kind,
  }))
  return { ...line, runs }
}

/** A whole chapter, ready to render. */
export function renderChapter(markdown: string, documentDirection: BookDirection): RenderLine[] {
  return linesOf(markdown).map((line) => renderLine(line, documentDirection))
}

/** True when the runs reassemble into the line they came from, character for character. */
export function runsAreLossless(line: RenderLine): boolean {
  return line.runs.map((run) => run.text).join('') === line.text
}

/**
 * The plain text of a chapter, for the clipboard and for word counts. Runs are a rendering concern; copied text is the
 * book's own text, in logical order, with the direction marks the author wrote.
 */
export function chapterPlainText(markdown: string): string {
  return linesOf(markdown)
    .map((line) => line.text)
    .join('\n')
}

export interface LinkedPiece {
  text: string
  /** The link this piece belongs to, as an index into the line's `links`; null for plain text. */
  link: number | null
  /** Where the piece starts inside the whole line, so a search mark can be placed in it. */
  start: number
}

/**
 * Cut one run of a line at its link boundaries. `runStart` is where the run begins in the line. The pieces reassemble
 * into the run exactly; only the `link` index differs, so the renderer wraps and never edits text.
 */
export function splitRunByLinks(
  text: string,
  runStart: number,
  links: readonly ProseLink[] | undefined,
): LinkedPiece[] {
  const runEnd = runStart + text.length
  const pieces: LinkedPiece[] = []
  let at = runStart
  const push = (to: number, link: number | null) => {
    if (to > at) pieces.push({ text: text.slice(at - runStart, to - runStart), link, start: at })
    at = Math.max(at, to)
  }
  ;(links ?? []).forEach((link, index) => {
    if (link.end <= at || link.start >= runEnd) return
    push(Math.max(link.start, at), null)
    push(Math.min(link.end, runEnd), index)
  })
  push(runEnd, null)
  return pieces.length > 0 ? pieces : [{ text, link: null, start: runStart }]
}
