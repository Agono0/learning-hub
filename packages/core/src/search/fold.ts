/**
 * Arabic folding for search (spec 18/17 LSR-006).
 *
 * The fold itself is not written here: `foldArabicWithMap` in the i18n module is ARB-001's shared normalizer and
 * ARB-002's position map, and a second implementation would be a second answer to "are these the same word". Search
 * calls it with one choice of its own: digit folding is off unless the reader turns it on, because ٢٠٢٠ and 2020 are
 * the same number but someone who wants the exact form should not be silently handed the other one.
 *
 * The fold is never displayed. A match is marked on the reader's own spelling, which is what the map is for: a hit
 * found in the folded text comes back as a range in the original.
 */
import { foldArabicWithMap } from '../i18n/arabic-text'

export interface FoldOptions {
  /** Fold Arabic-Indic and Persian digits to Western ones. Off unless the reader enables it. */
  foldDigits?: boolean
}

export interface FoldedText {
  text: string
  /** For each folded unit, the index of the original unit it came from. */
  map: number[]
}

export function foldWithMap(input: string, opts: FoldOptions = {}): FoldedText {
  return foldArabicWithMap(input, { mapDigits: opts.foldDigits === true })
}

export function foldText(input: string, opts: FoldOptions = {}): string {
  return foldWithMap(input, opts).text
}

/** The range in the original text a folded match covers. */
export function originalRange(
  folded: FoldedText,
  start: number,
  length: number,
): { start: number; end: number } | null {
  if (length <= 0 || start < 0 || start >= folded.map.length) return null
  const from = folded.map[start] as number
  const lastFolded = Math.min(start + length - 1, folded.map.length - 1)
  const to = folded.map[lastFolded] as number
  return { start: from, end: to + 1 }
}

/** Find the first folded occurrence, and say where it sits in the original text. */
export function findFolded(
  haystack: string,
  needle: string,
  opts: FoldOptions = {},
): { start: number; end: number } | null {
  const folded = foldWithMap(haystack, opts)
  const target = foldText(needle, opts)
  if (target === '') return null
  const at = folded.text.indexOf(target)
  if (at < 0) return null
  return originalRange(folded, at, target.length)
}

/** Whether two spellings are the same word under the fold. */
export function sameFolded(a: string, b: string, opts: FoldOptions = {}): boolean {
  return foldText(a, opts) === foldText(b, opts)
}
