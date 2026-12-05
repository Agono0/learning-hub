/**
 * A selection across direction runs (spec 09 COL-1212). A logical range may draw as several visual
 * pieces, each filled with the same color; copying takes the logical range rather than what looks
 * contiguous on screen, and offsets in comments and highlights stay logical. A range that ends at a
 * boundary is drawn on the side the ending character belongs to.
 */
import { firstStrongDirection, type ResolvedDirection } from './direction'

export interface LogicalRange {
  start: number
  end: number
}

export interface VisualPiece {
  start: number
  end: number
  direction: ResolvedDirection
}

function codePoints(text: string): string[] {
  return [...text]
}

/** The pieces a logical range draws as, split where the direction of the text changes. */
export function splitVisualPieces(text: string, range: LogicalRange): VisualPiece[] {
  const points = codePoints(text)
  const start = Math.max(0, Math.min(range.start, points.length))
  const end = Math.max(start, Math.min(range.end, points.length))
  const pieces: VisualPiece[] = []
  let index = start
  while (index < end) {
    const direction = firstStrongDirection(points[index]) ?? pieces.at(-1)?.direction ?? 'ltr'
    let cursor = index
    while (cursor < end) {
      const next = firstStrongDirection(points[cursor])
      if (next !== null && next !== direction) break
      cursor += 1
    }
    pieces.push({ start: index, end: cursor, direction })
    index = cursor
  }
  return pieces
}

/** Copy takes the logical range, so a mixed line copies in reading order. */
export function copyRange(text: string, range: LogicalRange): string {
  const points = codePoints(text)
  const start = Math.max(0, Math.min(range.start, points.length))
  const end = Math.max(start, Math.min(range.end, points.length))
  return points.slice(start, end).join('')
}

/** The side a range ending at a boundary is drawn on: the side of its last character. */
export function rangeEndSide(text: string, range: LogicalRange): ResolvedDirection {
  const points = codePoints(text)
  const last = points[Math.max(0, Math.min(range.end, points.length) - 1)] ?? ''
  return firstStrongDirection(last) ?? 'ltr'
}
