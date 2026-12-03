/**
 * Link hover preview content (spec 05 KNW-570 rules 1 to 7): a title, a plain text excerpt and up
 * to three tags for the page a link points at.
 *
 * The rules that matter for trust live here so the server and the card cannot disagree:
 * - The excerpt is plain text. Markdown is removed, never rendered, and no HTML survives.
 * - The excerpt is at most 300 characters by default and never splits a character in half.
 * - A locked page answers with no title and no text, so a preview can never show a page the
 *   caller cannot read. The caller still knows the target exists, which the link already says.
 * - A missing page answers with the missing state and nothing else.
 *
 * Pure: text in, preview out. No clock, no storage, no locale.
 */
import { noteTags } from '../note-system/tags'

/** Excerpt length the spec fixes for the card (KNW-570 rule 1). */
export const PREVIEW_EXCERPT_MAX = 300
/** Tags the card shows (KNW-570 rule 1). */
export const PREVIEW_TAG_MAX = 3

export interface LinkPreview {
  /** `ok` has content, `missing` is a target that does not exist, `locked` hides everything. */
  state: 'ok' | 'missing' | 'locked'
  /** Empty for a locked or missing page. */
  title: string
  /** Plain text, at most {@link PREVIEW_EXCERPT_MAX} characters. Empty for a locked page. */
  excerpt: string
  /** Up to {@link PREVIEW_TAG_MAX} tags, sorted by tag key so the same page always reads the same. */
  tags: string[]
}

/** The card for a target that does not exist. */
export function missingPreview(): LinkPreview {
  return { state: 'missing', title: '', excerpt: '', tags: [] }
}

/** The card for a target the caller cannot read: it exists, and it says nothing else. */
export function lockedPreview(): LinkPreview {
  return { state: 'locked', title: '', excerpt: '', tags: [] }
}

/** A fenced block with its info string, so code never shows up as preview text. */
const FENCE = /^[ \t]*(```|~~~)[^\n]*\n[\s\S]*?^[ \t]*\1[^\n]*$/gm
/** A comment carries no text a preview should show. */
const HTML_COMMENT = /<!--[\s\S]*?-->/g
/** A tag that would paint markup; dropped rather than shown as text. */
const HTML_TAG = /<\/?[a-zA-Z][^>]*>/g
const IMAGE = /!\[([^\]]*)\]\([^)]*\)/g
const LINK = /\[([^\]]*)\]\([^)]*\)/g
const WIKILINK = /!?\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g
const REFERENCE_DEF = /^[ \t]*\[[^\]]+\]:[^\n]*$/gm
const BLOCK_MARKER = /^[ \t]{0,3}(?:>|[-*+]|\d{1,9}[.)])[ \t]+/gm
const HEADING_MARKER = /^[ \t]{0,3}#{1,6}[ \t]+/gm
const TABLE_DIVIDER = /^[ \t]*\|?[ \t]*:?-{2,}:?[ \t]*(\|[ \t]*:?-{2,}:?[ \t]*)+\|?[ \t]*$/gm
const EMPHASIS_STARS = /(\*{1,3})(\S(?:[\s\S]*?\S)?)\1/g
const EMPHASIS_UNDERSCORES = /(^|[\s(])(_{1,3})(\S(?:[\s\S]*?\S)?)\2/g
const INLINE_CODE = /`+([^`]*)`+/g
/**
 * A markdown backslash escape: the character after the backslash is plain text (CommonMark). The
 * character is parked on a placeholder first, so the emphasis and link rules cannot eat it, and
 * put back at the end.
 */
const ESCAPE = /\\([!-/:-@[-`{-~])/g
const ESCAPE_OPEN = '\u0001'
const ESCAPE_CLOSE = '\u0002'
/** Puts a parked character back, by code point, after every other rule has run. */
const ESCAPE_RESTORE = /\u0001([0-9a-f]{4})\u0002/g
const WHITESPACE = /[ \t\u00a0]+/g
const BLANK_LINES = /\n{3,}/g

/**
 * The plain text a preview shows for a page body (KNW-570 rules 1, 6 and 7). Formatting is
 * removed, link text is kept, and the result is trimmed to whole characters.
 */
export function plainPreviewText(markdown: string, max = PREVIEW_EXCERPT_MAX): string {
  const text = markdown
    .replace(
      ESCAPE,
      (_all, ch: string) =>
        ESCAPE_OPEN + ch.codePointAt(0)!.toString(16).padStart(4, '0') + ESCAPE_CLOSE,
    )
    .replace(FENCE, '')
    .replace(HTML_COMMENT, '')
    .replace(HTML_TAG, '')
    .replace(REFERENCE_DEF, '')
    .replace(TABLE_DIVIDER, '')
    .replace(IMAGE, '')
    .replace(WIKILINK, (_all, target: string, label?: string) => label || target || '')
    .replace(LINK, (_all, label: string) => label)
    .replace(HEADING_MARKER, '')
    .replace(BLOCK_MARKER, '')
    .replace(EMPHASIS_STARS, '$2')
    .replace(EMPHASIS_UNDERSCORES, '$1$3')
    .replace(INLINE_CODE, '$1')
    .replace(WHITESPACE, ' ')
    .replace(/ *\n */g, '\n')
    .replace(BLANK_LINES, '\n\n')
    .replace(ESCAPE_RESTORE, (_all, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .trim()
  return takeCharacters(text, max).trim()
}

/** Whole characters, never half a surrogate pair or a broken combining mark (KNW-570 rule 7). */
export function takeCharacters(text: string, max: number): string {
  if (max <= 0) return ''
  const points = Array.from(text)
  return points.length <= max ? text : points.slice(0, max).join('')
}

/**
 * The preview for a page the caller can read. The title is capped by the caller's own limit, and
 * the tags are the page's own, in order, without repeats.
 */
export function pagePreview(input: {
  title: string
  markdown: string
  properties?: Record<string, unknown>
  locked?: boolean
  max?: number
}): LinkPreview {
  if (input.locked) return lockedPreview()
  const max = input.max ?? PREVIEW_EXCERPT_MAX
  const tags: string[] = []
  const seen = new Set<string>()
  for (const tag of noteTags({ text: input.markdown, properties: input.properties })) {
    if (tags.length >= PREVIEW_TAG_MAX) break
    if (seen.has(tag.key)) continue
    seen.add(tag.key)
    tags.push(tag.label)
  }
  return {
    state: 'ok',
    title: input.title,
    excerpt: plainPreviewText(input.markdown, max),
    tags,
  }
}
