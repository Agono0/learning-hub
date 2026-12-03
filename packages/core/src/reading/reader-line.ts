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

export interface SourceLine {
  text: string
  kind: LineKind
  /** Heading level when `kind` is `heading`. */
  level: 1 | 2 | 3 | null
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

/** A chapter as the lines the reader draws. Markdown syntax that carries no text is not shown as text. */
export function linesOf(markdown: string): SourceLine[] {
  const out: SourceLine[] = []
  for (const raw of markdown.split(/\r?\n/)) {
    if (raw.trim() === '') {
      out.push({ text: '', kind: 'blank', level: null })
      continue
    }
    const heading = HEADING.exec(raw)
    if (heading) {
      const level = Math.min(3, Math.max(1, heading[1]?.length ?? 1)) as 1 | 2 | 3
      out.push({ text: heading[2]?.trim() ?? '', kind: 'heading', level })
      continue
    }
    out.push({ text: raw.replace(LIST_ITEM, '').trim(), kind: 'text', level: null })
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
