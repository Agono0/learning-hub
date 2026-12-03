/**
 * Result snippets and labels for search across shared content (spec 09 COL-123). A snippet is a
 * window on the stored text with the match marked by ranges, never rewritten: the text that comes
 * back is a slice of what was stored, so Arabic diacritics and bidi controls survive exactly. A
 * block the reader may not open produces no snippet at all, so a hidden match can never become a
 * "hidden match" row.
 */

/** The longest snippet shown, in characters (COL-123 rule 1). */
export const SNIPPET_MAX_CHARS = 160

/** Where a result came from. A label is a word, not a colour alone (rule 3). */
export type ResultSource = 'library' | 'shared-page' | 'comment' | 'attachment'

const SOURCE_LABELS: Record<ResultSource, string> = {
  library: 'your library',
  'shared-page': 'shared page',
  comment: 'comment',
  attachment: 'attachment',
}

export function sourceLabel(source: ResultSource): string {
  return SOURCE_LABELS[source]
}

export interface SnippetRange {
  /** Offset of the first matched character, in the returned text. */
  start: number
  /** Offset one past the last matched character. */
  end: number
}

export interface Snippet {
  text: string
  ranges: SnippetRange[]
}

/** Arabic diacritics (harakat, tanween, shadda, sukun) and the tatweel, which matching ignores. */
const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/u
/** Alef variants fold together, as the personal search path already does. */
const ALEF = /[\u0622\u0623\u0625\u0671]/u
const YAA = /[\u0649]/u
const TAA_MARBUTA = /[\u0629]/u

/**
 * Fold a string for matching, keeping a map from each folded character back to its index in the
 * original string. Matching is folded; the snippet and its ranges never are.
 */
function foldWithMap(text: string): { folded: string; origin: number[] } {
  let folded = ''
  const origin: number[] = []
  for (let index = 0; index < text.length; index++) {
    const char = text[index]!
    if (ARABIC_MARKS.test(char)) continue
    const mapped = ALEF.test(char)
      ? '\u0627'
      : YAA.test(char)
        ? '\u064A'
        : TAA_MARBUTA.test(char)
          ? '\u0647'
          : char
    const lower = mapped.toLowerCase()
    for (let piece = 0; piece < lower.length; piece++) {
      folded += lower[piece]
      origin.push(index)
    }
  }
  return { folded, origin }
}

function fold(text: string): string {
  return foldWithMap(text).folded
}

/** True when `char` is a combining mark that must stay with the character before it. */
function isCombining(char: string): boolean {
  return /[\u0300-\u036F\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/u.test(char)
}

function isSpace(char: string | undefined): boolean {
  return char === undefined || /\s/u.test(char)
}

/** Move a start offset back to a word boundary, without splitting a base letter from its marks. */
function startAtWord(text: string, index: number): number {
  let start = index
  while (start > 0 && !isSpace(text[start - 1]) && !isCombining(text[start])) start--
  if (start === 0 || isSpace(text[start - 1])) return start
  return start
}

/** Move an end offset forward to the end of the word, without splitting marks off their base. */
function endAtWord(text: string, index: number): number {
  let end = index
  while (end < text.length && !isSpace(text[end])) {
    if (isCombining(text[end])) {
      end++
      continue
    }
    break
  }
  return end
}

export interface SnippetInput {
  /** The stored text. Never modified; the snippet is a slice of it. */
  text: string
  /** What the learner typed. */
  query: string
  /** False when the reader may not open the block: then there is no snippet at all (rule 7). */
  readable?: boolean
  /** Override for tests and for a narrower column. */
  maxChars?: number
}

/**
 * The snippet for one result: at most `maxChars` characters around the first match, cut at word
 * boundaries, with every match inside the window marked by a range. Returns null when the reader
 * may not open the block, or when the query does not occur in the text (a title-only match has an
 * empty snippet: see {@link titleOnlySnippet}).
 */
export function buildSnippet(input: SnippetInput): Snippet | null {
  if (input.readable === false) return null
  const maxChars = Math.max(1, input.maxChars ?? SNIPPET_MAX_CHARS)
  const needle = fold(input.query.trim())
  if (needle.length === 0) return null
  const { folded, origin } = foldWithMap(input.text)
  const hit = folded.indexOf(needle)
  if (hit === -1) return null
  const matchStart = origin[hit]!
  const matchEnd = (origin[hit + needle.length - 1] ?? matchStart) + 1

  // Centre the window on the match, then pull both edges to word boundaries.
  const room = Math.max(0, maxChars - (matchEnd - matchStart))
  let start = Math.max(0, matchStart - Math.floor(room / 2))
  let end = Math.min(input.text.length, start + maxChars)
  if (start > 0) start = startAtWord(input.text, start)
  if (end < input.text.length) end = endAtWord(input.text, end)
  if (end - start > maxChars) end = Math.min(end, start + maxChars)
  const text = input.text.slice(start, end)

  const ranges: SnippetRange[] = []
  let cursor = 0
  for (;;) {
    const at = folded.indexOf(needle, cursor)
    if (at === -1) break
    const from = origin[at]!
    const to = (origin[at + needle.length - 1] ?? from) + 1
    cursor = at + needle.length
    if (from >= start && to <= end) ranges.push({ start: from - start, end: to - start })
  }
  return { text, ranges }
}

/**
 * The engine's snippet markers (QRY-005 rule 6): private-use characters that cannot appear in
 * stored text, passed to SQLite's `snippet()` so the engine marks exactly what it matched. The
 * client turns them into `<mark>` and never re-matches the words itself.
 */
export const MARK_START = '\uE000'
export const MARK_END = '\uE001'

/** Tokens the engine window asks for (QRY-005 rule 7: 12 raised to 24; FTS5's limit is 64). */
export const SNIPPET_TOKEN_WINDOW = 24

export interface MarkedSnippet {
  /** The window, markers removed: a slice of what the engine sent, never rewritten. */
  text: string
  /** Matches inside the window, as offsets into `text`. */
  ranges: SnippetRange[]
  /** Matches the engine marked in its window (QRY-005 rule 8: a row with 3 matches says so). */
  matchCount: number
}

/**
 * Turn an engine-marked snippet into the shape a client renders: plain text, the ranges to mark,
 * and how many matches the window holds. The engine decided what matched (prefix, tokenizer
 * folding and all), so `cat` never marks the inside of `concatenate`. The window is then cut to
 * `maxChars` at word boundaries around the first match, as {@link buildSnippet} does.
 *
 * Returns null when the engine marked nothing: a title-only hit has no snippet to show.
 */
export function parseMarkedSnippet(
  marked: string,
  maxChars = SNIPPET_MAX_CHARS,
): MarkedSnippet | null {
  if (!marked) return null
  const limit = Math.max(1, maxChars)
  let text = ''
  const marks: SnippetRange[] = []
  let open: number | null = null
  for (let index = 0; index < marked.length; index++) {
    const char = marked[index]!
    if (char === MARK_START) {
      open = text.length
      continue
    }
    if (char === MARK_END) {
      if (open !== null && text.length > open) marks.push({ start: open, end: text.length })
      open = null
      continue
    }
    text += char
  }
  if (open !== null && text.length > open) marks.push({ start: open, end: text.length })
  if (marks.length === 0) return null

  const first = marks[0]!
  const room = Math.max(0, limit - (first.end - first.start))
  let start = Math.max(0, first.start - Math.floor(room / 2))
  let end = Math.min(text.length, start + limit)
  if (start > 0) start = startAtWord(text, start)
  if (end < text.length) end = endAtWord(text, end)
  if (end - start > limit) end = Math.min(end, start + limit)
  const ranges = marks
    .filter((range) => range.start >= start && range.end <= end)
    .map((range) => ({ start: range.start - start, end: range.end - start }))
  return { text: text.slice(start, end), ranges, matchCount: marks.length }
}

/** A match on a title shows the title alone: an empty snippet is allowed (rule 9). */
export function titleOnlySnippet(): Snippet {
  return { text: '', ranges: [] }
}

/**
 * The block to open for a result whose block was deleted after indexing (rule 8): the nearest
 * surviving block at or before it, or the first surviving block when it was the first one.
 */
export function nearestSurvivingBlockId(
  blocks: readonly { id: string; deletedAt?: number | null }[],
  deletedBlockId: string,
): string | null {
  const index = blocks.findIndex((block) => block.id === deletedBlockId)
  const alive = (block: { deletedAt?: number | null }) => (block.deletedAt ?? null) === null
  if (index === -1) return blocks.find(alive)?.id ?? null
  for (let at = index; at >= 0; at--) if (alive(blocks[at]!)) return blocks[at]!.id
  return blocks.find(alive)?.id ?? null
}

/**
 * The label line of a result: the source word, plus what a comment or an attachment names. No
 * member's email, device or role ever appears (rule 10); a comment carries its author name only.
 */
export interface ResultLabelInput {
  source: ResultSource
  pageTitle?: string
  authorName?: string
  fileName?: string
}

export function resultLabel(input: ResultLabelInput): string {
  const label = sourceLabel(input.source)
  if (input.source === 'comment') return input.authorName ? `${label} · ${input.authorName}` : label
  if (input.source === 'attachment') return input.fileName ? `${label} · ${input.fileName}` : label
  if (input.source === 'shared-page' && input.pageTitle) return `${label} · ${input.pageTitle}`
  return label
}
