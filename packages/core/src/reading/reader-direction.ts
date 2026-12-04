/**
 * Reading direction per book (spec 18/37 VRT-001, 18/25 EPB-005).
 *
 * The reader is Arabic-first, so direction is not a global app setting that happens to look right: it belongs to the
 * book, and a book written in Arabic opens right to left without anyone choosing it. The detection reads the text the
 * book actually contains rather than trusting a language tag, because imported files routinely carry none, and it
 * compares whole-book letter counts so a book with a long English introduction and an Arabic body is still an Arabic
 * book.
 *
 * The stored preference is three-valued. `auto` follows the text, and an explicit `rtl` or `ltr` is the reader's own
 * override that survives the next import, because a person who has told the reader which way the book runs should not
 * have to say it again.
 */

import { MAJORITY_SHARE, scriptShare } from './mixed-lang'
import type { Book } from './reader-book'

export type BookDirection = 'rtl' | 'ltr'
export type DirectionPreference = 'auto' | 'rtl' | 'ltr'

/** How much of each chapter the detector reads. Direction is a property of the book, not of its last page. */
export const SAMPLE_CHARS_PER_CHAPTER = 2000

export function isRtl(direction: BookDirection): boolean {
  return direction === 'rtl'
}

export function opposite(direction: BookDirection): BookDirection {
  return direction === 'rtl' ? 'ltr' : 'rtl'
}

/** The direction the book's own text asks for. Hebrew counts as right to left for the same reason Arabic does. */
export function detectBookDirection(book: Pick<Book, 'title' | 'chapters'>): BookDirection {
  const sample = [
    book.title,
    ...book.chapters.map((c) => c.markdown.slice(0, SAMPLE_CHARS_PER_CHAPTER)),
  ]
    .join('\n')
    .trim()
  const { script, share } = scriptShare(sample)
  if (script === null) return 'ltr'
  if ((script === 'arabic' || script === 'hebrew') && share >= MAJORITY_SHARE) return 'rtl'
  return 'ltr'
}

/** What the reader actually lays the book out in: the override when there is one, the text's own direction otherwise. */
export function resolveBookDirection(
  preference: DirectionPreference,
  detected: BookDirection,
): BookDirection {
  if (preference === 'rtl') return 'rtl'
  if (preference === 'ltr') return 'ltr'
  return detected
}

export function isDirectionPreference(value: unknown): value is DirectionPreference {
  return value === 'auto' || value === 'rtl' || value === 'ltr'
}

/**
 * The value written to the book row. `auto` is stored as null so the row never records a decision the reader did not
 * make, and a later import can detect again.
 */
export function preferenceToStored(preference: DirectionPreference): BookDirection | null {
  return preference === 'auto' ? null : preference
}

export function storedToPreference(stored: string | null | undefined): DirectionPreference {
  return stored === 'rtl' || stored === 'ltr' ? stored : 'auto'
}

/** The i18n key for the direction, so the settings panel says which way the book runs in the reader's language. */
export function directionLabelKey(direction: BookDirection): string {
  return direction === 'rtl' ? 'l6.reader.direction.rtl' : 'l6.reader.direction.ltr'
}

/** The `dir` attribute value for a block of the book. */
export function dirAttribute(direction: BookDirection): 'rtl' | 'ltr' {
  return direction
}
