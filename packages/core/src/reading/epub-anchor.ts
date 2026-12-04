/**
 * EPUB annotation anchors (spec 18/25 EPB-002).
 *
 * An anchor is a chapter, a text quote and offsets into that chapter's text. The offsets are what make a mark exact
 * and the quote is what makes it recoverable: when a book is re-imported or its text is corrected the offsets move,
 * and the quote finds the passage again. When neither works the anchor is marked as needing an anchor rather than
 * placed somewhere plausible, because a highlight on the wrong sentence is worse than one that says it is lost. Font
 * size never enters an anchor, which is why changing it five times moves nothing.
 */

export interface EpubAnchor {
  chapterId: string
  /** The exact text that was marked, used to recover the position when offsets fail. */
  quote: string
  start: number
  end: number
}

export type AnchorStatus = 'exact' | 'quote' | 'needsAnchor'

export interface Resolved {
  start: number
  end: number
  status: AnchorStatus
}

export function anchorFor(chapterId: string, text: string, start: number, end: number): EpubAnchor {
  const from = Math.max(0, Math.min(start, text.length))
  const to = Math.max(from, Math.min(end, text.length))
  return { chapterId, quote: text.slice(from, to), start: from, end: to }
}

/**
 * Resolve against the chapter text as it is now. Offsets first because they are exact, the quote second because a
 * re-import can shift every offset by a paragraph, and nothing third.
 */
export function resolveAnchor(anchor: EpubAnchor, chapterText: string): Resolved {
  const exact = chapterText.slice(anchor.start, anchor.end)
  if (anchor.end > anchor.start && exact === anchor.quote) {
    return { start: anchor.start, end: anchor.end, status: 'exact' }
  }
  if (anchor.quote !== '') {
    const at = chapterText.indexOf(anchor.quote)
    if (at >= 0) return { start: at, end: at + anchor.quote.length, status: 'quote' }
  }
  return { start: anchor.start, end: anchor.end, status: 'needsAnchor' }
}

/** The same anchor on two devices is the same numbers, whatever the font and screen. */
export function sameAnchor(a: EpubAnchor, b: EpubAnchor): boolean {
  return (
    a.chapterId === b.chapterId && a.quote === b.quote && a.start === b.start && a.end === b.end
  )
}

/**
 * A font change is a layout change. This exists so the test that changes the size five times says what it is proving
 * rather than leaving it implicit.
 */
export function onFontChange(anchor: EpubAnchor): EpubAnchor {
  return anchor
}

export interface BookHit {
  chapterId: string
  start: number
  end: number
}

/**
 * Find a quote anywhere in a book, for a mark the block-level resolver could not place.
 *
 * Only `detached` and `ambiguous` marks get here. An `ok` mark is where it says it is, and a `moved` one already
 * knows where it went; searching the whole book for either would find a plausible wrong sentence and call it
 * recovered. This reads and returns a place. It never writes: a recovery that rewrote the stored anchor would move
 * a person's highlight without them noticing, which is worse than a mark that says it is lost.
 */
export function recoverInBook(
  quote: string,
  chapters: readonly { id: string; text: string }[],
): BookHit | null {
  const wanted = quote.trim()
  if (wanted === '') return null
  for (const chapter of chapters) {
    const resolved = resolveAnchor(
      { chapterId: chapter.id, quote: wanted, start: 0, end: 0 },
      chapter.text,
    )
    if (resolved.status === 'quote') {
      return { chapterId: chapter.id, start: resolved.start, end: resolved.end }
    }
  }
  return null
}
