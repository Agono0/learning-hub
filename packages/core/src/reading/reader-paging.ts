/**
 * Turning pages in a book that may run either way (spec 18/30 RDM-004, 18/37 VRT-001).
 *
 * In a right-to-left book the next page is the one on the left: the spine is on the right and pages are turned from
 * left to right, so the forward control sits on the left, the left arrow goes forward, and a rightward drag goes
 * forward. Getting that backwards is the single most noticeable bug for an Arabic reader, because every page turn
 * disagrees with the hand.
 *
 * This module is the one place that mapping lives, so the button, the keyboard and the swipe cannot drift apart.
 */

import type { Book } from './reader-book'
import type { BookDirection } from './reader-direction'

export type TurnAction = 'next' | 'prev'
export type TurnEdge = 'left' | 'right'
export type TurnKey = 'ArrowLeft' | 'ArrowRight' | 'PageDown' | 'PageUp' | ' '

/** A swipe shorter than this is a scroll gesture or a shaky tap, not a page turn. */
export const SWIPE_MIN_PX = 48

/**
 * Which page control sits on which edge. In RTL the forward control is on the left, mirrored from LTR, so the layout
 * can place it with a logical property instead of swapping two buttons by hand.
 */
export function turnEdge(direction: BookDirection, action: TurnAction): TurnEdge {
  const rtl = direction === 'rtl'
  if (action === 'next') return rtl ? 'left' : 'right'
  return rtl ? 'right' : 'left'
}

/**
 * The action a key stands for. Page Down and Page Up mean the same thing in every script because they name the page,
 * not a side; the arrow keys follow the layout, so the arrow that points at the next page is the one that goes there.
 */
export function turnForKey(direction: BookDirection, key: TurnKey): TurnAction | null {
  switch (key) {
    case 'PageDown':
    case ' ':
      return 'next'
    case 'PageUp':
      return 'prev'
    case 'ArrowLeft':
      return direction === 'rtl' ? 'next' : 'prev'
    case 'ArrowRight':
      return direction === 'rtl' ? 'prev' : 'next'
    default:
      return null
  }
}

/**
 * The action a horizontal drag stands for, in pixels of movement (positive is rightward). A right-to-left book is
 * turned by dragging the page rightward, the way the paper moves.
 */
export function swipeTurn(
  direction: BookDirection,
  dxPx: number,
  minPx: number = SWIPE_MIN_PX,
): TurnAction | null {
  if (!Number.isFinite(dxPx)) return null
  if (Math.abs(dxPx) < minPx) return null
  const rightward = dxPx > 0
  if (direction === 'rtl') return rightward ? 'next' : 'prev'
  return rightward ? 'prev' : 'next'
}

/**
 * How far through the book the reader is, in percent, from the spine position and the character offset inside the
 * chapter. Chapter lengths differ by an order of magnitude, so counting chapters instead of characters would tell a
 * reader on the last page of a long chapter that they are halfway through the book.
 */
export function progressPercent(book: Book, ordinal: number, charOffset: number): number {
  const total = book.chapters.reduce((sum, chapter) => sum + chapter.markdown.length, 0)
  if (total === 0) return 0
  let read = 0
  for (const chapter of book.chapters) {
    if (chapter.ordinal < ordinal) {
      read += chapter.markdown.length
      continue
    }
    if (chapter.ordinal === ordinal) {
      read += Math.max(0, Math.min(charOffset, chapter.markdown.length))
      break
    }
    break
  }
  const percent = (read / total) * 100
  return Math.max(0, Math.min(100, Math.round(percent * 10) / 10))
}

/** Where the reader lands when the page turns past the end of a chapter: the start of the next one. */
export function nextStop(
  book: Book,
  ordinal: number,
  charOffset: number,
): { ordinal: number; charOffset: number } | null {
  const chapter = book.chapters[ordinal]
  if (!chapter) return null
  if (charOffset < chapter.markdown.length) return { ordinal, charOffset: chapter.markdown.length }
  const after = book.chapters[ordinal + 1]
  return after ? { ordinal: after.ordinal, charOffset: 0 } : null
}

/** The same, backwards: the previous chapter's end when the reader is at the top of this one. */
export function previousStop(
  book: Book,
  ordinal: number,
  charOffset: number,
): { ordinal: number; charOffset: number } | null {
  if (charOffset > 0) return { ordinal, charOffset: 0 }
  const before = book.chapters[ordinal - 1]
  return before ? { ordinal: before.ordinal, charOffset: 0 } : null
}
