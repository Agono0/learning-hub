/**
 * TXM-002: known terms underlined lightly in the text. Matching folds Arabic
 * diacritics and letter variants (rule 5) and maps every hit back to the
 * original offsets, so the underline lands on the word the reader sees.
 */
import { foldArabicWithMap } from '../i18n/arabic-text'
import { termKey, type Term } from './types'

export interface TermMatch {
  termId: string
  start: number
  end: number
}

export interface HighlightOptions {
  /** Rule 4: a long document with many terms stops at this many hits. */
  maxMatches?: number
  /** A one letter term matches half the page; two is the floor. */
  minLength?: number
}

const DEFAULT_MAX_MATCHES = 500
const DEFAULT_MIN_LENGTH = 2

export function findTermMatches(
  text: string,
  terms: Term[],
  options: HighlightOptions = {},
): TermMatch[] {
  const maxMatches = options.maxMatches ?? DEFAULT_MAX_MATCHES
  const minLength = options.minLength ?? DEFAULT_MIN_LENGTH
  if (maxMatches <= 0 || text === '' || terms.length === 0) return []

  const folded = foldArabicWithMap(text, {
    stripMarks: true,
    foldAlef: true,
    foldYa: true,
    foldTaMarbuta: true,
  })
  const haystack = folded.text.toLowerCase()

  const wanted = terms
    .map((t) => ({ id: t.id, key: termKey(t.term) }))
    .filter((t) => t.key.length >= minLength)
    // Longest first, so `retrieval practice` wins over `practice`.
    .sort((a, b) => b.key.length - a.key.length)

  const taken: TermMatch[] = []
  const overlaps = (start: number, end: number) => taken.some((m) => start < m.end && end > m.start)

  for (const want of wanted) {
    let from = 0
    while (from <= haystack.length - want.key.length) {
      const at = haystack.indexOf(want.key, from)
      if (at === -1) break
      const start = folded.map[at] ?? 0
      const lastFolded = at + want.key.length - 1
      const end = (folded.map[lastFolded] ?? start) + 1
      if (!overlaps(start, end)) {
        taken.push({ termId: want.id, start, end })
        if (taken.length >= maxMatches) return taken.sort((a, b) => a.start - b.start)
      }
      from = at + 1
    }
  }
  return taken.sort((a, b) => a.start - b.start)
}
