/**
 * Selection handles and highlight ends on bidirectional lines (spec 18/37 VRT-002).
 *
 * A selection is two logical offsets. The handles sit on the visual ends of those offsets, and a highlight that
 * crosses a direction change is drawn as more than one rectangle, because one rectangle over an RTL run and an LTR
 * run at once is a shape that covers text the reader did not select. Copy always returns the logical slice: the
 * clipboard is the text, not what the screen looked like.
 */

import { bidiRuns, isStrongRtl, type Direction } from './bidi'

export interface Segment {
  start: number
  end: number
  direction: Direction
}

/**
 * Where the two handles sit, given a logical selection. In Arabic the logical start is the right edge, so dragging
 * from the end of a line back to its start puts the start handle on the right.
 */
export function handleSides(
  text: string,
  start: number,
  end: number,
): { startSide: 'left' | 'right'; endSide: 'left' | 'right' } {
  const first = text.slice(start, end).charAt(0)
  const last = text.slice(Math.max(start, end - 1), end).charAt(0)
  const startRtl =
    first === '' ? isStrongRtl(text.charAt(Math.max(0, start - 1))) : isStrongRtl(first)
  const endRtl = last === '' ? startRtl : isStrongRtl(last)
  return { startSide: startRtl ? 'right' : 'left', endSide: endRtl ? 'left' : 'right' }
}

/**
 * Splits a selection into drawable pieces: one per direction run, and one per layout break (a wrap point), because a
 * single rectangle cannot follow text across a line wrap either.
 */
export function selectionSegments(
  text: string,
  start: number,
  end: number,
  breaks: readonly number[] = [],
): Segment[] {
  const from = Math.max(0, Math.min(start, end))
  const to = Math.min(text.length, Math.max(start, end))
  if (from === to) return []
  const cuts = [from, ...breaks.filter((b) => b > from && b < to).sort((a, b) => a - b), to]
  const out: Segment[] = []
  for (let i = 0; i < cuts.length - 1; i += 1) {
    const segStart = cuts[i]!
    const segEnd = cuts[i + 1]!
    for (const run of bidiRuns(text.slice(segStart, segEnd))) {
      if (run.kind === 'neutral') continue
      out.push({
        start: segStart + run.start,
        end: segStart + run.end,
        direction: run.direction,
      })
    }
  }
  return out
}

/** The clipboard is the logical text between the offsets, never a visual reversal. */
export function copySelection(text: string, start: number, end: number): string {
  return text.slice(Math.min(start, end), Math.max(start, end))
}

export interface LogicalAnchor {
  start: number
  end: number
}

/**
 * Anchors store logical offsets. A selection dragged right to left and the same selection dragged left to right
 * produce the same anchor, which is the whole reason the offsets are not screen positions.
 */
export function anchorFromSelection(a: number, b: number): LogicalAnchor {
  return { start: Math.min(a, b), end: Math.max(a, b) }
}

export function sameAnchor(a: LogicalAnchor, b: LogicalAnchor): boolean {
  return a.start === b.start && a.end === b.end
}
