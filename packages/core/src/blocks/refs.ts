/**
 * Reference targets (`[[Page#Heading]]`, `[[Page#^BLOCKID]]`) and heading keys.
 *
 * Pure helpers, no storage. The text inside `[[ ]]` is read in two steps: the alias splits at the
 * first `|`, then the target splits at the first `#`. Whatever follows that `#` is a block id when
 * it is `^` plus a block id, and heading text otherwise (later `#` characters stay in the heading).
 * An empty page part means the reference points inside the current page.
 */

const TOKEN_RE = /^[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$/

/** True for 26 Crockford base32 characters in either case. */
export function isBlockIdToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_RE.test(value)
}

/** The stored (uppercase) form of a block id token, or null when it is not one. */
export function normalizeBlockId(value: unknown): string | null {
  return isBlockIdToken(value) ? value.toUpperCase() : null
}

export interface ParsedRefTarget {
  /** Page title or path as written, trimmed. Empty for a same-page reference. */
  page: string
  /** Display text after the first `|`, when present and not empty. */
  alias?: string
  /** Heading text after the first `#`, trimmed. Never set together with `blockId`. */
  heading?: string
  /** Stored (uppercase) block id from `#^ID`. */
  blockId?: string
}

/** Parse the inside of `[[...]]`. Never throws. */
export function parseRefTarget(raw: string): ParsedRefTarget {
  let target = raw
  let alias: string | undefined
  const bar = raw.indexOf('|')
  if (bar >= 0) {
    target = raw.slice(0, bar)
    const a = raw.slice(bar + 1).trim()
    if (a !== '') alias = a
  }
  let page = target
  let fragment = ''
  const hash = target.indexOf('#')
  if (hash >= 0) {
    page = target.slice(0, hash)
    fragment = target.slice(hash + 1).trim()
  }
  const out: ParsedRefTarget = { page: page.trim() }
  if (alias !== undefined) out.alias = alias
  if (fragment !== '') {
    const id = fragment.startsWith('^') ? normalizeBlockId(fragment.slice(1)) : null
    if (id) out.blockId = id
    else out.heading = fragment
  }
  return out
}

const INVISIBLE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g
// Arabic harakat, Quranic marks, superscript alef, and tatweel.
const ARABIC_MARKS =
  /[\u0640\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED]/g

/**
 * Comparison key for heading text. Two headings match when their keys are equal. It is
 * case, spacing, bidi-control and Arabic-diacritic insensitive, and folds alef and alef maqsura forms.
 */
export function headingKey(text: string): string {
  return text
    .normalize('NFKC')
    .replace(INVISIBLE, '')
    .replace(ARABIC_MARKS, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Trailing `^ID` token on a line: returns the text without it and the stored id. */
export function takeBlockIdToken(line: string): { text: string; id: string | null } {
  const m = /(^|[ \t])\^([0-9A-Za-z]{26})[ \t]*$/.exec(line)
  const id = m ? normalizeBlockId(m[2]) : null
  if (!m || !id) return { text: line, id: null }
  return { text: line.slice(0, m.index), id }
}

/** True when a line ends in something the importer would read as a `^ID` token. */
export function endsWithBlockIdToken(line: string): boolean {
  return takeBlockIdToken(line).id !== null
}
