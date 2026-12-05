/**
 * A selection captured from a page (TXD-002 rule 9). The extension sends the selected text and the
 * selected HTML; when the HTML holds a table or a code block the card front is built from the
 * structure, because a code block's indentation and a table's columns cannot survive the plain-text
 * path, which collapses every whitespace run into one space.
 *
 * The plain-text path keeps its 1000 character cap (a card front, not a document). A structured
 * front may run to 4000, since three lines of Python are worth more than one line of it. Both caps
 * use the share sheet's cut, which stops before a surrogate pair instead of splitting a character.
 */
import { htmlFragmentToMarkdown } from '../ingest'
import { cutSafely } from './share-refusal'

/** Characters of a plain-text selection that become the card front. */
export const MAX_CARD_FRONT = 1000

/** Characters of a structured (table or code) selection that become the card front. */
export const MAX_STRUCTURE_FRONT = 4000

export interface SelectionFront {
  front: string
  /** True when the front came from the selected HTML, not from the collapsed text. */
  hasStructure: boolean
}

/** True when the fragment holds a table or a code block: the structure worth keeping. */
export function selectionHasStructure(html: string | null | undefined): boolean {
  return typeof html === 'string' && /<(table|pre)[\s>]/i.test(html)
}

/**
 * The card front for a selection. Structured HTML wins when it holds a table or a code block;
 * anything else falls back to the collapsed, capped plain text.
 */
export function selectionFront(
  selection: string | undefined,
  html?: string | null,
): SelectionFront {
  if (selectionHasStructure(html)) {
    const markdown = htmlFragmentToMarkdown(html as string).trim()
    if (markdown) {
      return { front: cutSafely(markdown, MAX_STRUCTURE_FRONT).text, hasStructure: true }
    }
  }
  const plain = cutSafely((selection ?? '').replace(/\s+/g, ' ').trim(), MAX_CARD_FRONT).text
  return { front: plain, hasStructure: false }
}
