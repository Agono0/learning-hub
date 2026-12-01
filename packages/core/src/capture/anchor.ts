/**
 * Highlights and their anchors (spec 17.01, CLP-008).
 *
 * A highlight stores the exact quote with 32 characters on either side and the block path
 * (rule 1). On a revisit the anchor is found by the exact quote first, then by the prefix and
 * suffix, and otherwise it is marked detached (rule 2); a detached highlight keeps its text and
 * says the page changed instead of pointing at the wrong words (rule 3). Highlights from one page
 * group under one source item (rule 4) and any of them can become a card draft (rule 5).
 *
 * Pure text matching: the extension sends the page text in and gets anchors resolved, so the same
 * logic is testable without a browser.
 */

/** CLP-008 rule 1: how much context either side of the quote is stored. */
export const ANCHOR_CONTEXT_CHARS = 32

export interface HighlightAnchor {
  quote: string
  prefix: string
  suffix: string
  /** The block path in the page, for example main > article > p:nth-of-type(3). */
  blockPath: string
}

export function makeAnchor(input: {
  quote: string
  before: string
  after: string
  blockPath: string
}): HighlightAnchor {
  return {
    quote: input.quote,
    prefix: input.before.slice(-ANCHOR_CONTEXT_CHARS),
    suffix: input.after.slice(0, ANCHOR_CONTEXT_CHARS),
    blockPath: input.blockPath,
  }
}

export type AnchorState = 'resolved' | 'detached'

export interface AnchorResolution {
  state: AnchorState
  /** Where the quote was found, when it was found. */
  index: number | null
  /** CLP-008 rule 3: a detached highlight keeps its text and says the page changed. */
  template: 'highlight.pageChanged' | null
}

/**
 * CLP-008 rule 2: exact quote first, then the quote between its prefix and suffix, then detached.
 * The page text is passed whole, so the index is a character offset the page can use.
 */
export function resolveAnchor(anchor: HighlightAnchor, pageText: string): AnchorResolution {
  const exact = pageText.indexOf(anchor.quote)
  if (exact >= 0) return { state: 'resolved', index: exact, template: null }

  const around = pageText.indexOf(anchor.prefix + anchor.quote + anchor.suffix)
  if (around >= 0)
    return { state: 'resolved', index: around + anchor.prefix.length, template: null }

  return { state: 'detached', index: null, template: 'highlight.pageChanged' }
}

/** CLP-008 rule 3: a detached highlight is never dropped. */
export function keepsTextWhenDetached(anchor: HighlightAnchor): { quote: string; detached: true } {
  return { quote: anchor.quote, detached: true }
}

export interface Highlight {
  id: string
  sourceUrl: string
  anchor: HighlightAnchor
  note: string | null
  color: string | null
}

/** CLP-008 rule 4: highlights from one page group under one source item. */
export function groupBySource(
  highlights: readonly Highlight[],
): Readonly<Record<string, readonly Highlight[]>> {
  const grouped: Record<string, Highlight[]> = {}
  for (const highlight of highlights) {
    const list = grouped[highlight.sourceUrl] ?? []
    list.push(highlight)
    grouped[highlight.sourceUrl] = list
  }
  return grouped
}

/** CLP-008 rule 6: the badge is a count, so it is capped to keep it one glyph wide. */
export const HIGHLIGHT_BADGE_MAX = 9

export function badgeCount(count: number): string {
  return count > HIGHLIGHT_BADGE_MAX ? HIGHLIGHT_BADGE_MAX + '+' : String(Math.max(0, count))
}

/** CLP-008 rule 5: a highlight becomes a card draft through the same builder as a clip. */
export function highlightDraftInput(highlight: Highlight): {
  front: string
  back: string
  sourceUrl: string
  sourceQuote: string
} {
  return {
    front: highlight.anchor.quote,
    back: highlight.note ?? '',
    sourceUrl: highlight.sourceUrl,
    sourceQuote: highlight.anchor.quote,
  }
}
