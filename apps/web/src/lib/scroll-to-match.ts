/**
 * Opening a search result lands on the match (QRY-005 rule 9). The search page passes `?q=`, and
 * the page that opens looks for those words, marks the first one and moves focus to it. When the
 * page cannot show the match it says so instead of pretending it did.
 *
 * Matching is the engine's rule, not a regex over the page: a word matches at a token start, so
 * `cat` never lights up the inside of `concatenate`.
 */

/** Said on a page that cannot show the match (rule 9). */
export const NO_MATCH_NOTICE = 'Match not shown on this page'

/** The query words a page looks for: quotes removed as the engine removes them, single letters skipped. */
export function highlightTerms(query: string): string[] {
  return query
    .replace(/["*()]/g, ' ')
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 1)
    .slice(0, 6)
}

export interface TextPart {
  text: string
  hit: boolean
}

/** A word character, in the sense the FTS tokenizer uses: letters and digits, Arabic included. */
function isWordChar(char: string | undefined): boolean {
  return char !== undefined && /[\p{L}\p{N}]/u.test(char)
}

/**
 * Split `text` into plain and matched parts. A term matches at a token start and runs to the end of
 * the word (the engine matches prefixes), case-insensitively. The parts concatenate back to `text`.
 */
export function splitOnTerms(text: string, terms: readonly string[]): TextPart[] {
  const words = terms
    .map((term) => term.toLocaleLowerCase())
    .filter((term) => term.length > 1)
    .sort((a, b) => b.length - a.length)
  if (!text || words.length === 0) return text ? [{ text, hit: false }] : []
  const lower = text.toLocaleLowerCase()
  const parts: TextPart[] = []
  let plain = ''
  let index = 0
  while (index < text.length) {
    const atTokenStart = index === 0 || !isWordChar(text[index - 1])
    const word = atTokenStart ? words.find((term) => lower.startsWith(term, index)) : undefined
    if (!word) {
      plain += text[index]!
      index++
      continue
    }
    let end = index + word.length
    while (end < text.length && isWordChar(text[end])) end++
    if (plain) parts.push({ text: plain, hit: false })
    plain = ''
    parts.push({ text: text.slice(index, end), hit: true })
    index = end
  }
  if (plain) parts.push({ text: plain, hit: false })
  return parts
}
