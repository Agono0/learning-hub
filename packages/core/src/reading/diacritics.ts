/**
 * Diacritics and tatweel in search, highlight and copy (spec 18/37 VRT-003).
 *
 * The reader folds for matching and never for display. A vocalized word keeps its marks on screen and in the
 * clipboard, while a search for the bare word still finds it, and a highlight that matches the bare word grows to
 * cover the marks of the letters it matched instead of cutting a letter away from its own harakat.
 *
 * The fold itself is the platform's (`normalizeArabic`), not a second one written here: the reading lane and the
 * search lane must agree on what "the same word" means.
 */

import { findArabic, normalizeArabic, type ArabicNormalizeOptions } from '../i18n/arabic-text'

export interface Highlight {
  start: number
  end: number
}

/** The key a search compares: marks and tatweel dropped, digits and alef forms folded. */
export function foldForSearch(text: string, options: ArabicNormalizeOptions = {}): string {
  return normalizeArabic(text, options)
}

/** Display keeps every mark the author wrote. */
export function displayText(text: string): string {
  return text
}

/** Copy keeps the original text, marks included. */
export function copyText(text: string): string {
  return text
}

/**
 * The range to highlight in the original text for a query, grown to include the marks that belong to the matched
 * letters. Null when the query is not there, which is the caller's cue to say so rather than highlight nothing.
 */
export function highlightFor(
  original: string,
  query: string,
  options: ArabicNormalizeOptions = {},
): Highlight | null {
  return findArabic(original, query, options)
}

export interface FontRun {
  text: string
  /** The font family this run will be rendered with. */
  font: string
}

/**
 * A mark at the start of a fallback run renders detached from its letter, which is how a vocalized word turns into a
 * word with a floating accent. Marks that begin a run move back to the run before it, so a base letter and its
 * diacritics always share a font.
 */
export function attachMarks(runs: readonly FontRun[]): FontRun[] {
  const out: FontRun[] = []
  for (const run of runs) {
    if (out.length === 0) {
      out.push({ ...run })
      continue
    }
    const marks = run.text.match(/^[\u064b-\u065f\u0670\u0640]+/u)?.[0] ?? ''
    if (marks === '') {
      out.push({ ...run })
      continue
    }
    const previous = out[out.length - 1]!
    previous.text += marks
    out.push({ ...run, text: run.text.slice(marks.length) })
  }
  return out.filter((run) => run.text !== '')
}

/** Tatweel is a visible stretch, so a string of nothing but tatweel is not blank. */
export function isBlank(text: string): boolean {
  return text.trim() === ''
}
