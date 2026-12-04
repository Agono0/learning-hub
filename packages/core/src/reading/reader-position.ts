/**
 * Where the reader left off, and how that survives a second device (spec 18/30 RDM-006).
 *
 * A position is a spine ordinal plus a character offset inside that chapter, never a scroll pixel. Pixels depend on
 * the window, the font and the line height, so a pixel saved on a phone lands in the middle of a sentence on a
 * desktop; an ordinal and an offset land on the same word in both. The percent is derived for display only and is
 * never the source of truth.
 *
 * Two devices can both write. The later write wins, and a write from a device whose clock is behind does not overwrite
 * a newer one: the row carries `updatedAt` so the merge is a comparison rather than a guess.
 */

import type { Book } from './reader-book'

export interface ReadingPosition {
  ordinal: number
  charOffset: number
  /** 0-100, derived from the book's own chapter lengths. */
  percent: number
  /** Which device wrote this position, so a sync can say where it came from. */
  device: string | null
  /** ISO timestamp of the write. */
  updatedAt: string
}

export interface PositionStop {
  ordinal: number
  charOffset: number
}

/** A stored stop that no longer exists in this copy of the book, pulled to the nearest page that does. */
export function clampStop(book: Book, stop: PositionStop): PositionStop {
  if (book.chapters.length === 0) return { ordinal: 0, charOffset: 0 }
  const ordinal = Math.max(0, Math.min(book.chapters.length - 1, Math.trunc(stop.ordinal) || 0))
  const chapter = book.chapters[ordinal]!
  const charOffset = Math.max(
    0,
    Math.min(chapter.markdown.length, Math.trunc(stop.charOffset) || 0),
  )
  return { ordinal, charOffset }
}

export function makePosition(
  book: Book,
  stop: PositionStop,
  device: string | null,
  now: Date = new Date(),
): ReadingPosition {
  const clamped = clampStop(book, stop)
  return {
    ...clamped,
    percent: percentFor(book, clamped),
    device,
    updatedAt: now.toISOString(),
  }
}

function percentFor(book: Book, stop: PositionStop): number {
  const total = book.chapters.reduce((sum, chapter) => sum + chapter.markdown.length, 0)
  if (total === 0) return 0
  let read = 0
  for (const chapter of book.chapters) {
    if (chapter.ordinal < stop.ordinal) {
      read += chapter.markdown.length
    } else if (chapter.ordinal === stop.ordinal) {
      read += Math.min(stop.charOffset, chapter.markdown.length)
      break
    } else break
  }
  return Math.max(0, Math.min(100, Math.round((read / total) * 1000) / 10))
}

/**
 * The percent to paint before any scroll event has fired. A stored position is the first paint's
 * answer: scroll mode used to open at 0% whatever the reader had saved, because the percent only
 * ever came from a scroll event. Null when there is nothing stored to show, so a caller can tell
 * "no position yet" from "the position is zero".
 */
export function initialScrollPercent(
  position: { percent?: number } | null | undefined,
): number | null {
  const percent = position?.percent
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return null
  return Math.max(0, Math.min(100, Math.round(percent * 10) / 10))
}

/**
 * The position to show when two devices have both written. The newer write wins; when the timestamps are equal the
 * one that is further through the book wins, because a reader who has moved forward has moved forward.
 */
export function latestPosition(
  a: ReadingPosition | null | undefined,
  b: ReadingPosition | null | undefined,
): ReadingPosition | null {
  if (!a) return b ?? null
  if (!b) return a
  const at = Date.parse(a.updatedAt)
  const bt = Date.parse(b.updatedAt)
  if (Number.isFinite(at) && Number.isFinite(bt) && at !== bt) return at > bt ? a : b
  return a.percent >= b.percent ? a : b
}

export function isAtStart(position: ReadingPosition | null | undefined): boolean {
  return !position || (position.ordinal === 0 && position.charOffset === 0)
}

/** A one-line description of where the reader is, for the contents row and the resume prompt. */
export function positionSummary(book: Book, position: ReadingPosition): string {
  const chapter = book.chapters[position.ordinal]
  if (!chapter) return `${position.percent}%`
  return `${chapter.title} · ${Math.round(position.percent)}%`
}
