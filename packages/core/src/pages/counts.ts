import { copyPlainText } from './clipboard'

/**
 * Word, character and reading time counts (spec 04.26 PGS-370). Pure and local: nothing here is sent
 * anywhere. Words follow Unicode word segmentation, so Arabic, Chinese and Latin text each count by
 * their own script rules. Code blocks count as characters but not as words or reading time.
 */

export const READING_RATE_LATIN = 200
export const READING_RATE_ARABIC = 180
export const READING_RATE_MIN = 100
export const READING_RATE_MAX = 400
/** Under this many words the reading time reads as under one minute (rule 5). */
export const SHORT_READ_WORDS = 30

export interface PageCounts {
  words: number
  /** Code points with spaces. */
  characters: number
  /** Code points without any whitespace. */
  charactersNoSpaces: number
  /** Non-empty top level lines of text, one per fenced code block. */
  blocks: number
  /** Code points inside code blocks, counted in the character figures but not in the words. */
  codeCharacters: number
  hasCode: boolean
  /** Whole minutes rounded up, or 'under-1' for a short page. */
  readingMinutes: number | 'under-1'
  /** The rate used, in words per minute. */
  rate: number
}

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u

/** Clamp a workspace reading rate to 100 to 400 words per minute (rule 6). */
export function clampRate(rate: number): number {
  if (!Number.isFinite(rate)) return READING_RATE_LATIN
  return Math.min(READING_RATE_MAX, Math.max(READING_RATE_MIN, Math.round(rate)))
}

function codePoints(text: string): number {
  let n = 0
  for (const _ of text) n++
  return n
}

type Segmenter = { segment(input: string): Iterable<{ segment: string; isWordLike?: boolean }> }

function wordSegments(text: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => Segmenter })
    .Segmenter
  if (Seg) {
    const out: string[] = []
    for (const part of new Seg(undefined, { granularity: 'word' }).segment(text))
      if (part.isWordLike) out.push(part.segment)
    return out
  }
  return text.split(/\s+/u).filter((w) => /[\p{L}\p{N}]/u.test(w))
}

/** Split a Markdown body into prose and fenced code. */
export function splitCode(markdown: string): { prose: string; code: string; fences: number } {
  const prose: string[] = []
  const code: string[] = []
  let inside = false
  let fences = 0
  for (const line of markdown.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) {
      if (!inside) fences++
      inside = !inside
      continue
    }
    ;(inside ? code : prose).push(line)
  }
  return { prose: prose.join('\n'), code: code.join('\n'), fences }
}

export function countText(markdown: string, options: { rate?: number } = {}): PageCounts {
  const { prose, code, fences } = splitCode(markdown)
  const plain = copyPlainText(prose)
  const words = wordSegments(plain)
  const arabicWords = words.filter((w) => ARABIC.test(w)).length
  const arabic = words.length > 0 && arabicWords * 2 > words.length
  const rate = clampRate(options.rate ?? (arabic ? READING_RATE_ARABIC : READING_RATE_LATIN))
  const all = `${plain}\n${code}`
  const readingMinutes =
    words.length < SHORT_READ_WORDS ? 'under-1' : Math.ceil(words.length / rate)
  return {
    words: words.length,
    characters: codePoints(all.trim()),
    charactersNoSpaces: codePoints(all.replace(/\s+/gu, '')),
    blocks: prose.split('\n').filter((l) => l.trim() !== '').length + fences,
    codeCharacters: codePoints(code),
    hasCode: fences > 0,
    readingMinutes,
    rate,
  }
}
